// Rovo actions (also exposed as MCP tools). Every action checks that the calling user can see the service project.
import { getConfig, listEvents } from './store.js';
import { canBrowseProject, addComment } from './jira.js';
import { overview, machineDetail, recordDetail } from './views.js';
import { findMachine } from './machines.js';
import { doc, p, fromMarkdown } from './adf.js';
import { stateFilter, eventTypeFilter } from './state-filter.js';

const DENIED = { error: 'You do not have access to the Robot Log service project on this site.' };
const NOT_SET_UP = { error: 'Robot Log is not set up on this site yet.' };

async function access() {
  const cfg = await getConfig();
  if (!cfg?.ready) return NOT_SET_UP;
  if (!(await canBrowseProject(cfg.projectKey))) return DENIED;
  return null;
}

const issueKeyFrom = (payload) => {
  const typed = String(payload?.issueKey || '').trim().toUpperCase();
  if (/^[A-Z][A-Z0-9]+-\d+$/.test(typed)) return typed;
  return payload?.context?.jira?.issueKey || null;
};

const brief = (c) => ({ category: c.category, setting: c.label, signedOff: c.before, found: c.after, file: c.file, whyItMatters: c.why, rule: c.rule });

async function listMachines(payload) {
  const o = await overview();
  const { filter, note } = stateFilter(payload?.state);
  const machines = filter ? o.machines.filter(filter) : o.machines;
  return {
    projectKey: o.projectKey,
    ...(note ? { note } : {}),
    machines: machines.map((m) => ({
      name: m.name, id: m.id, model: m.model, serial: m.serial, cell: m.cell, state: m.stateLabel, backupOverdue: m.overdue,
      lastBackupAt: m.lastBackupAt, signedOffAt: m.signedOffAt, signedOffBy: m.signedOffBy, signedOffSafetyChecksum: m.checksum,
      latestSafetyChecksum: m.latestChecksum, softwareVersion: m.software, openRecords: m.openRecords,
    })),
  };
}

async function machineStatus(payload) {
  const d = await machineDetail(payload?.machine);
  if (!d) return { error: `No machine called "${payload?.machine}". Use list-machines to see the names.` };
  const main = d.drift.filter((c) => c.category !== 'info');
  return {
    machine: d.machine.name, state: d.machine.stateLabel, lastBackupAt: d.machine.lastBackupAt,
    signedOffAt: d.machine.signedOffAt, signedOffBy: d.machine.signedOffBy,
    signedOffSafetyChecksum: d.machine.checksum, latestSafetyChecksum: d.machine.latestChecksum,
    differencesFromSignOff: main.slice(0, 40).map(brief), moreDifferences: Math.max(0, main.length - 40),
    informationOnlyDifferences: d.drift.length - main.length, openRecords: d.machine.openRecords,
  };
}

async function changeRecord(payload) {
  const key = issueKeyFrom(payload);
  if (!key) return { error: 'Give the record key, for example MCL-12.' };
  const r = await recordDetail(key);
  if (!r) return { error: `${key} is not a Robot Log record.` };
  return {
    key: r.issueKey, title: r.summary, status: r.status.name, type: r.unit === 'safety' ? 'safety change (needs safety sign-off)' : 'change for owner review',
    machine: r.machine && { name: r.machine.name, model: r.machine.model, serial: r.machine.serial, cell: r.machine.cell },
    openedAt: r.openedAt, differences: r.changes.slice(0, 60).map(brief), moreDifferences: Math.max(0, r.changes.length - 60),
    approvals: r.approvals, ruleSources: r.rules.map((x) => ({ rule: x.id, source: x.source })),
  };
}

async function safetyHistoryOf(payload) {
  const d = await machineDetail(payload?.machine);
  if (!d) return { error: `No machine called "${payload?.machine}".` };
  return { machine: d.machine.name, currentSignedOffChecksum: d.machine.checksum, versions: d.safetyHistory };
}

async function searchChanges(payload) {
  let machineId = null;
  if (payload?.machine) {
    const m = await findMachine(payload.machine);
    if (!m) return { error: `No machine called "${payload.machine}".` };
    machineId = m.id;
  }
  const days = Math.min(3650, Math.max(1, Number(payload?.days) || 30));
  const since = new Date(Date.now() - days * 86400000).toISOString();
  const { filter, note } = eventTypeFilter(payload?.type);
  const names = new Map((await overview()).machines.map((m) => [m.id, m.name]));
  const events = (await listEvents(machineId)).filter((e) => e.at >= since && (!filter || filter(e)));
  return {
    since, count: events.length, ...(note ? { note } : {}),
    events: events.slice(0, 80).map((e) => ({ at: e.at, machine: names.get(e.machineId) || e.machineId, type: e.type, summary: e.summary, record: e.issueKey || null, by: e.by || null, reason: e.reason || null, safetyChecksum: e.checksum || null })),
  };
}

async function addReviewNote(payload) {
  const key = issueKeyFrom(payload);
  const note = String(payload?.note || '').trim();
  if (!key || !note) return { error: 'Give the record key and the note text.' };
  const r = await recordDetail(key);
  if (!r) return { error: `${key} is not a Robot Log record.` };
  await addComment(key, doc(p('Review note (drafted with Rovo, posted by the user):'), ...fromMarkdown(note)), { internal: true, asUser: true });
  return { ok: true, message: `Internal review note added to ${key}.` };
}

// Each action first checks that the calling user can see the service project.
// One log line per call, so `forge logs` shows which Rovo or MCP action ran (no inputs or personal data).
const guarded = (name, impl) => async (payload) => {
  const ctx = payload?.context || {};
  const where = ctx.jira?.issueKey ? ` on ${ctx.jira.issueKey}` : '';
  const via = ctx.agentId ? 'Rovo agent' : 'no Rovo agent in context';
  console.log(`Action ${name} called${where}, ${via}, module ${ctx.moduleKey || 'none'} (context keys: ${Object.keys(ctx).join(',') || 'none'})`);
  return (await access()) || impl(payload);
};
export const actListMachines = guarded('list-machines', listMachines);
export const actMachineStatus = guarded('get-machine-status', machineStatus);
export const actChangeRecord = guarded('get-change-record', changeRecord);
export const actSafetyHistory = guarded('get-safety-history', safetyHistoryOf);
export const actSearchChanges = guarded('search-changes', searchChanges);
export const actAddReviewNote = guarded('add-review-note', addReviewNote);

// Read-only implementations, used by the development test harness (which has no user context).
export const READ_ACTIONS = { 'list-machines': listMachines, 'get-machine-status': machineStatus, 'get-change-record': changeRecord, 'get-safety-history': safetyHistoryOf, 'search-changes': searchChanges };
