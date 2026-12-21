// Entry points referenced by manifest.yml.
import { timingSafeEqual } from 'node:crypto';
import { getConfig, getToken, listMachines, saveMachine, logEvent } from './store.js';
import { receiveBackup, processEvent, queueStatusChange, IntakeError } from './ingest.js';
import { computeState } from './machines.js';

import { handler as resolverHandler } from './resolvers.js';
import * as actions from './actions.js';

export const uiResolver = resolverHandler;
export { harness } from './harness.js';
export async function actListMachines(payload, context) { return actions.actListMachines(payload, context); }
export async function actMachineStatus(payload, context) { return actions.actMachineStatus(payload, context); }
export async function actChangeRecord(payload, context) { return actions.actChangeRecord(payload, context); }
export async function actSafetyHistory(payload, context) { return actions.actSafetyHistory(payload, context); }
export async function actSearchChanges(payload, context) { return actions.actSearchChanges(payload, context); }
export async function actAddReviewNote(payload, context) { return actions.actAddReviewNote(payload, context); }

const header = (req, name) => {
  const k = Object.keys(req.headers || {}).find((h) => h.toLowerCase() === name);
  return k ? String(req.headers[k][0] ?? '') : '';
};
const query = (req, name) => String(req.queryParameters?.[name]?.[0] ?? '');
const out = (outputKey) => ({ outputKey });

function sameSecret(a, b) {
  const x = Buffer.from(String(a)); const y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}

function decodeBody(req) {
  const type = header(req, 'content-type').toLowerCase();
  const body = String(req.body || '');
  if (type.includes('application/json')) {
    const j = JSON.parse(body);
    return { name: j.name || 'backup', b64: String(j.base64 || j.data || ''), machine: j.machine || '' };
  }
  return { name: query(req, 'name') || header(req, 'x-file-name') || 'backup', b64: body, machine: '' };
}

// Web trigger: the plant's backup script sends one backup per call (base64 body). Responses are fixed texts.
export async function intake(req) {
  try {
    if (req.method !== 'POST') return out('method');
    const cfg = await getConfig();
    if (!cfg?.ready) return out('not-set-up');
    const auth = header(req, 'authorization').replace(/^Bearer\s+/i, '');
    const token = header(req, 'x-mcl-token') || auth || query(req, 'token');
    const secret = await getToken();
    if (!secret || !token || !sameSecret(token, secret)) return out('unauthorized');
    let upload;
    try { upload = decodeBody(req); } catch { return out('bad-request'); }
    const b64 = upload.b64.replace(/^data:[^,]*,/, '').replace(/\s+/g, '');
    if (!b64 || !/^[A-Za-z0-9+/_-]+=*$/.test(b64)) return out('bad-request');
    if (b64.length > 4.2 * 1024 * 1024) return out('too-large');
    const bytes = new Uint8Array(Buffer.from(b64, 'base64'));
    const result = await receiveBackup({ bytes, name: upload.name, machineHint: query(req, 'machine') || upload.machine || undefined, source: 'script' });
    console.log(`Backup received for ${result.machineId}: ${result.outcome}`);
    return out(result.outcome);
  } catch (e) {
    if (e instanceof IntakeError) { console.warn(`Backup refused: ${e.outputKey} ${e.message}`); return out(e.outputKey); }
    console.error(`Backup intake failed: ${e.stack || e.message}`);
    return out('error');
  }
}

export async function processQueue(event) {
  try {
    await processEvent(event);
  } catch (e) {
    console.error(`Processing failed: ${e.stack || e.message}`);
    throw e;
  }
}

export async function statusChanged(event) {
  try {
    await queueStatusChange(event);
  } catch (e) {
    console.error(`Status change handling failed: ${e.stack || e.message}`);
  }
}

// Daily: flag machines whose backups stopped arriving.
export async function daily() {
  const cfg = await getConfig();
  if (!cfg?.ready) return;
  for (const m of await listMachines()) {
    const { state, overdue } = computeState(m, cfg.overdueDays);
    if (overdue && !m.overdue) await logEvent(m.id, 'backup-overdue', { summary: `No backup for more than ${cfg.overdueDays} days.` });
    if (overdue !== m.overdue || state !== m.state) { m.overdue = overdue; m.state = state; await saveMachine(m); }
  }
}
