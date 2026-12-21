// Read models shared by the UI resolvers and the Rovo actions.
import { route } from '@forge/api';
import { getConfig, listMachines, getMachine, listEvents, getRecord, loadModels, getSnapshot } from './store.js';
import { compareSnapshots } from './engine/compare.js';
import { RULES } from './engine/rules.js';
import { computeState, STATE_LABEL, findMachine } from './machines.js';
import { jira, getApprovals, getIssueProperty } from './jira.js';

export function machineSummary(m, cfg) {
  const { state, overdue } = computeState(m, cfg?.overdueDays);
  return {
    id: m.id, name: m.name, model: m.model, serial: m.serial, cell: m.cell, sample: Boolean(m.sample),
    state, stateLabel: STATE_LABEL[state], overdue,
    signedOffAt: m.baseline?.signedOffAt || null, signedOffBy: m.baseline?.signedOffBy || null, signedOffMethod: m.baseline?.method || null,
    checksum: m.baseline?.checksum || null, latestChecksum: m.latest?.checksum || null,
    software: m.latest?.software || m.baseline?.software || null,
    lastBackupAt: m.lastBackupAt || null, drift: m.drift || { safety: 0, behaviour: 0, info: 0 },
    openRecords: Object.entries(m.openRecords || {}).filter(([, r]) => r).map(([unit, r]) => ({ unit, key: r.key, status: r.status })),
  };
}

export async function overview() {
  const cfg = await getConfig();
  const machines = (await listMachines()).map((m) => machineSummary(m, cfg));
  const counts = machines.reduce((acc, m) => ({ ...acc, [m.state]: (acc[m.state] || 0) + 1 }), {});
  return { ready: Boolean(cfg?.ready), projectKey: cfg?.projectKey || null, machines, counts, overdue: machines.filter((m) => m.overdue).length };
}

export async function machineDrift(machine) {
  if (!machine?.baseline || !machine.latest) return [];
  const latest = await getSnapshot(machine.latest.snapshotId);
  if (!latest) return [];
  const models = await loadModels(machine.baseline, latest);
  return compareSnapshots(machine.baseline, latest, models);
}

export function safetyHistory(events) {
  return events
    .filter((e) => e.type === 'signed-off' || (e.type === 'accepted' && e.unit === 'safety'))
    .map((e) => ({ at: e.at, checksum: e.checksum || null, software: e.software || null, by: e.by || null, reason: e.reason || null, via: e.via || e.type, issueKey: e.issueKey || null, summary: e.summary }));
}

export async function machineDetail(idOrName) {
  const m = (await getMachine(idOrName)) || (await findMachine(idOrName));
  if (!m) return null;
  const cfg = await getConfig();
  const events = await listEvents(m.id);
  const drift = await machineDrift(m);
  return { machine: machineSummary(m, cfg), events: events.slice(0, 200), safetyHistory: safetyHistory(events), drift, files: Object.keys(m.baseline?.files || {}).sort() };
}

export async function recordDetail(issueKey) {
  const rec = await getRecord(issueKey);
  if (!rec) return null;
  const cfg = await getConfig();
  const m = await getMachine(rec.machineId);
  const issue = await jira('GET', route`/rest/api/3/issue/${issueKey}?fields=status,summary,created`);
  const statusId = String(issue.fields.status.id);
  const statusKey = Object.keys(cfg.statuses).find((k) => String(cfg.statuses[k]) === statusId) || null;
  const approvals = await getApprovals(issueKey);
  const decision = await getIssueProperty(issueKey, 'mcl-decision');
  const rules = [...new Set(rec.changes.map((c) => c.rule))].map((id) => ({ id, ...RULES[id] }));
  return {
    issueKey, summary: issue.fields.summary, created: issue.fields.created, unit: rec.unit,
    status: { id: statusId, key: statusKey, name: issue.fields.status.name, category: issue.fields.status.statusCategory?.key },
    machine: m ? machineSummary(m, cfg) : null,
    changes: rec.changes, rules, files: rec.files, openedAt: rec.openedAt,
    decision: decision?.reason ? { decision: decision.decision || null, reason: decision.reason } : null,
    approvals: approvals.map((a) => ({ name: a.name, finalDecision: a.finalDecision, approvers: (a.approvers || []).map((x) => ({ name: x.approver?.displayName, decision: x.approverDecision })) })),
  };
}

export { getConfig };
