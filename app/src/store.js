// App storage (Forge KVS). Small records are stored directly; models, files and change lists are chunked.
import { kvs, WhereConditions } from '@forge/kvs';

const CHUNK = 180_000;

export const getConfig = async () => (await kvs.get('config')) || null;
export const saveConfig = (config) => kvs.set('config', config);
export class NotSetUpError extends Error {}
// For actions that only make sense once setup has run.
export const readyConfig = async () => {
  const cfg = await getConfig();
  if (!cfg?.ready) throw new NotSetUpError('Robot Log is not set up yet. A Jira admin can set it up in Settings > Marketplace apps > Robot Log.');
  return cfg;
};

export async function queryPrefix(prefix, max = 2000) {
  const out = [];
  let cursor;
  do {
    let q = kvs.query().where('key', WhereConditions.beginsWith(prefix)).limit(100);
    if (cursor) q = q.cursor(cursor);
    const page = await q.getMany();
    for (const r of page.results) out.push({ key: r.key, value: r.value });
    cursor = page.nextCursor;
  } while (cursor && out.length < max);
  return out;
}

// ---- machines ----
export const getMachine = (id) => kvs.get(`machine:${id}`);
export async function saveMachine(m) {
  m.updatedAt = new Date().toISOString();
  await kvs.set(`machine:${m.id}`, m);
  return m;
}
// A comparison holds its copy of the machine for seconds; someone may rename the robot meanwhile. Keep their name.
export async function saveCompared(m) {
  const now = await getMachine(m.id);
  if (now) { m.name = now.name; m.cell = now.cell; }
  return saveMachine(m);
}
export const deleteMachine = (id) => kvs.delete(`machine:${id}`);
export async function listMachines() {
  return (await queryPrefix('machine:')).map((r) => r.value).sort((a, b) => a.name.localeCompare(b.name));
}

// ---- chunked values ----
async function putLarge(key, str) {
  const chunks = Math.max(1, Math.ceil(str.length / CHUNK));
  for (let i = 0; i < chunks; i += 1) await kvs.set(`${key}#${i}`, str.slice(i * CHUNK, (i + 1) * CHUNK));
  await kvs.set(key, { chunks, length: str.length });
}
async function getLarge(key) {
  const head = await kvs.get(key);
  if (!head || !head.chunks) return null;
  const parts = await Promise.all(Array.from({ length: head.chunks }, (_, i) => kvs.get(`${key}#${i}`)));
  return parts.join('');
}
async function deleteLarge(key) {
  const head = await kvs.get(key);
  if (head?.chunks) for (let i = 0; i < head.chunks; i += 1) await kvs.delete(`${key}#${i}`);
  await kvs.delete(key);
}

// Parsed file models and raw files are content-addressed by SHA-256: identical files are stored once.
export async function putModel(hash, model) {
  if (await kvs.get(`model:${hash}`)) return;
  await putLarge(`model:${hash}`, JSON.stringify(model));
}
export async function getModel(hash) {
  const s = await getLarge(`model:${hash}`);
  return s ? JSON.parse(s) : null;
}
export async function putBlob(hash, bytes) {
  if (await kvs.get(`blob:${hash}`)) return;
  await putLarge(`blob:${hash}`, Buffer.from(bytes).toString('base64'));
}
export async function getBlob(hash) {
  const s = await getLarge(`blob:${hash}`);
  return s ? Buffer.from(s, 'base64') : null;
}

// Loads every model a set of snapshots refers to, for the comparison engine.
export async function loadModels(...snapshots) {
  const hashes = new Set();
  for (const s of snapshots) for (const f of Object.values(s?.files || {})) if (f.kind !== 'other') hashes.add(f.hash);
  const models = {};
  await Promise.all([...hashes].map(async (h) => { models[h] = await getModel(h); }));
  return (h) => models[h];
}

// ---- snapshots (one per received backup) ----
export const snapshotId = (machineId, at) => `${machineId}:${String(Date.parse(at)).padStart(14, '0')}`;
export const getSnapshot = (id) => kvs.get(`snapshot:${id}`);
export const saveSnapshot = (s) => kvs.set(`snapshot:${s.id}`, s);

// ---- change records ----
export async function getRecord(issueKey) {
  const s = await getLarge(`record:${issueKey}`);
  return s ? JSON.parse(s) : null;
}
export async function saveRecord(r) {
  r.updatedAt = new Date().toISOString();
  await putLarge(`record:${r.issueKey}`, JSON.stringify(r));
  return r;
}

// ---- trace log ----
export async function logEvent(machineId, type, fields = {}) {
  const at = fields.at || new Date().toISOString();
  const key = `event:${machineId}:${String(Date.parse(at)).padStart(14, '0')}:${Math.random().toString(36).slice(2, 7)}`;
  const event = { machineId, type, at, ...fields };
  await kvs.set(key, event);
  return event;
}
export async function listEvents(machineId) {
  const rows = await queryPrefix(machineId ? `event:${machineId}:` : 'event:', 5000);
  return rows.map((r) => r.value).sort((a, b) => b.at.localeCompare(a.at));
}

// ---- first-run tour: which screens' tours a person has seen or skipped, by account id ----
export const getToursSeen = async (accountId) => (await kvs.get(`tour:${accountId}`)) || {};
export async function markTourSeen(accountId, screen) {
  await kvs.set(`tour:${accountId}`, { ...(await getToursSeen(accountId)), [screen]: new Date().toISOString() });
}

// ---- secrets ----
export const getToken = () => kvs.getSecret('intake-token');
export const setToken = (t) => kvs.setSecret('intake-token', t);

// ---- temporary uploads from the Machines page (chunked, expire after a day) ----
export const putUploadChunk = (id, i, data) => kvs.set(`upload:${id}#${i}`, data, { ttl: { unit: 'DAYS', value: 1 } });
export async function takeUpload(id, total) {
  const parts = await Promise.all(Array.from({ length: total }, (_, i) => kvs.get(`upload:${id}#${i}`)));
  if (parts.some((p) => typeof p !== 'string')) throw new Error('The upload is incomplete. Try again.');
  await Promise.all(Array.from({ length: total }, (_, i) => kvs.delete(`upload:${id}#${i}`)));
  return parts.join('');
}

// Machines, records and their history: forgotten when the project they belonged to was deleted and setup runs again.
// Settings, the token, and the content-addressed file models and blobs stay.
export async function forgetMachinesAndRecords() {
  let n = 0;
  for (const prefix of ['machine:', 'record:', 'event:', 'snapshot:']) n += await deleteByPrefix(prefix);
  return n;
}

// ---- reset (sample data and everything the app stored, except config and token) ----
export async function deleteByPrefix(prefix) {
  const rows = await queryPrefix(prefix, 20000);
  for (const r of rows) await kvs.delete(r.key);
  return rows.length;
}
// Everything the app stored, including setup and the intake token: only the development test harness calls
// this, to start the demo site over without uninstalling (which would also reset the site's MCP switch).
export async function deleteEverything() {
  let n = 0;
  for (let pass = 0; pass < 5; pass += 1) {
    const keys = [];
    let cursor;
    do {
      let q = kvs.query().limit(100);
      if (cursor) q = q.cursor(cursor);
      const page = await q.getMany();
      for (const r of page.results) keys.push(r.key);
      cursor = page.nextCursor;
    } while (cursor);
    if (!keys.length) break;
    for (const k of keys) await kvs.delete(k);
    n += keys.length;
  }
  await kvs.deleteSecret('intake-token');
  return n;
}
export { deleteLarge };
