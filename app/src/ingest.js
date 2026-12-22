// Backups in, records out. Intake compares synchronously (to answer the caller); the queue consumer, serialised
// per machine, keeps the change records in step with the latest backup and with decisions made in Jira.
import { Queue } from '@forge/events';
import { route } from '@forge/api';
import { unpackUpload, LIMITS } from './engine/archive.js';
import { buildSnapshot, fileKind } from './engine/snapshot.js';
import { compareSnapshots } from './engine/compare.js';
import {
  getConfig, getMachine, saveMachine, saveCompared, putBlob, putModel, getBlob, saveSnapshot, getSnapshot, snapshotId, loadModels,
  getRecord, saveRecord, logEvent,
} from './store.js';
import { jira, setIssueProperty, showIssuePanel, getIssueProperty, addComment, transition, attachFiles, getApprovals } from './jira.js';
import { findMachine, slug, computeState, snapshotChecksum } from './machines.js';
import {
  recordTitle, recordDescription, changesSinceComment, restoreVerifiedComment, revertedComment, matchesWhileWaitingComment,
  acceptedComment, restoreRequiredComment, noApproverComment,
} from './content.js';

const queue = new Queue({ key: 'backups' });
const RANK = { info: 0, behaviour: 1, safety: 2 };
const STATUS_KEYS = ['underReview', 'waitingApproval', 'restoreRequired', 'accepted', 'restored'];
const STATUS_SLUG = { underReview: 'under-review', waitingApproval: 'waiting-approval', restoreRequired: 'restore-required', accepted: 'accepted', restored: 'restored' };

export class IntakeError extends Error {
  constructor(outputKey, message) { super(message || outputKey); this.outputKey = outputKey; }
}

const enqueue = (body, machineId) => queue.push({ body, concurrency: { key: `machine:${machineId}`, limit: 1 } });

// Groups changes per file; a file's category is the highest category of its changes.
function units(changes) {
  const fileCat = {};
  for (const c of changes) fileCat[c.file] = Math.max(fileCat[c.file] ?? 0, RANK[c.category]);
  const of = (rank) => changes.filter((c) => fileCat[c.file] === rank);
  const infoFiles = Object.keys(fileCat).filter((f) => fileCat[f] === 0);
  return { safety: of(2), behaviour: of(1), info: of(0), infoFiles };
}

export async function receiveBackup({ bytes, name = 'backup', machineHint, source = 'script', receivedAt, by }) {
  const config = await getConfig();
  if (!config?.ready) throw new IntakeError('not-set-up');
  if (bytes.length > LIMITS.maxUploadBytes) throw new IntakeError('too-large');
  let snap;
  try {
    snap = buildSnapshot(unpackUpload(bytes, name));
  } catch (e) {
    throw new IntakeError(/larger than/.test(e.message) ? 'too-large' : 'bad-request', e.message);
  }
  const robotFiles = Object.values(snap.files).filter((f) => f.kind !== 'other');
  if (!robotFiles.length) throw new IntakeError('no-robot-files', snap.problems.map((p) => `${p.file}: ${p.message}`).join(' ') || undefined);

  let machine = machineHint ? await findMachine(machineHint) : null;
  if (machineHint && !machine) throw new IntakeError('unknown-machine');
  if (!machine && snap.serial) machine = await findMachine(snap.serial);
  if (machine?.serial && snap.serials.length && !snap.serials.includes(machine.serial)) throw new IntakeError('wrong-robot');
  if (!machine) {
    if (!snap.serial) throw new IntakeError('no-serial');
    machine = await saveMachine({
      id: slug(`ur-${snap.serial}`), name: `UR robot ${snap.serial}`, model: 'Universal Robots', serial: snap.serial, cell: '',
      createdAt: new Date().toISOString(), baseline: null, latest: null, openRecords: {}, state: 'no-backup',
    });
    await logEvent(machine.id, 'machine-added', { summary: `Registered from its first backup (serial ${snap.serial}).` });
  }
  if (!machine.serial && snap.serial) machine.serial = snap.serial;

  await Promise.all(Object.entries(snap.raw).map(([h, b]) => putBlob(h, b)));
  await Promise.all(Object.entries(snap.models).map(([h, m]) => putModel(h, m)));
  const at = receivedAt || new Date().toISOString();
  const models = (h) => snap.models[h];
  const snapshot = {
    id: snapshotId(machine.id, at), machineId: machine.id, receivedAt: at, source, by: by ? (await displayName(by)) || null : null, byAccountId: by || null,
    files: snap.files, serial: snap.serial, serials: snap.serials, software: snap.software,
    checksum: snapshotChecksum(snap, models), skipped: snap.skipped, problems: snap.problems,
  };
  await saveSnapshot(snapshot);
  await saveMachine(machine);

  let outcome = 'first-backup';
  let counts = { safety: 0, behaviour: 0, info: 0 };
  if (machine.baseline) {
    const baseModels = await loadModels(machine.baseline);
    const changes = compareSnapshots(machine.baseline, snapshot, (h) => snap.models[h] || baseModels(h));
    const u = units(changes);
    counts = { safety: u.safety.length, behaviour: u.behaviour.length, info: u.info.length };
    outcome = u.safety.length && u.behaviour.length ? 'differs-both' : u.safety.length ? 'differs-safety' : u.behaviour.length ? 'differs-program' : 'matches';
  }
  await enqueue({ type: 'backup', snapshotId: snapshot.id, machineId: machine.id }, machine.id);
  return { outcome, machineId: machine.id, machineName: machine.name, snapshotId: snapshot.id, counts, problems: snap.problems, skipped: snap.skipped };
}

// ---------------- queue consumer ----------------

export async function processEvent(event) {
  const body = event?.body || {};
  if (body.type === 'backup') return reconcile(body.machineId, body.snapshotId);
  if (body.type === 'status') return handleStatus(body);
  return null;
}

async function recordStatus(issueKey, cfg) {
  try {
    const issue = await jira('GET', route`/rest/api/3/issue/${issueKey}?fields=status`);
    const id = String(issue.fields.status.id);
    const key = STATUS_KEYS.find((k) => String(cfg.statuses[k]) === id);
    return { key, slug: STATUS_SLUG[key] || 'other', done: issue.fields.status.statusCategory?.key === 'done' };
  } catch (e) {
    if (e.status === 404) return { key: null, slug: 'deleted', done: true };
    throw e;
  }
}

// Differences between the signed-off configuration and the latest backup, counted per unit.
async function driftNow(machine) {
  if (!machine.baseline || !machine.latest?.files) return { safety: 0, behaviour: 0, info: 0 };
  const models = await loadModels(machine.baseline, machine.latest);
  const u = units(compareSnapshots(machine.baseline, machine.latest, models));
  return { safety: u.safety.filter((c) => c.category !== 'info').length, behaviour: u.behaviour.filter((c) => c.category !== 'info').length, info: u.info.length };
}

function snapshotSummary(s) {
  return { snapshotId: s.id, receivedAt: s.receivedAt, files: s.files, checksum: s.checksum, software: s.software, source: s.source };
}

// Priority comes from the rule category, never from a judgement about the change: safety records High, program
// records Medium. Matched by name among the project's priorities; if a site has neither name, Jira's default stays.
const PRIORITY_NAMES = { safety: ['high', 'highest'], behaviour: ['medium'] };
let priorityCache = null;
async function priorityFor(cfg, unit) {
  if (!priorityCache || priorityCache.projectId !== cfg.projectId) {
    let byName = {};
    try {
      const res = await jira('GET', route`/rest/api/3/priority/search?projectId=${String(cfg.projectId)}&maxResults=100`);
      byName = Object.fromEntries((res.values || []).map((p) => [String(p.name).toLowerCase(), String(p.id)]));
    } catch (e) {
      console.warn(`Could not read the project's priorities: ${e.message}`);
    }
    priorityCache = { projectId: cfg.projectId, byName };
  }
  for (const name of PRIORITY_NAMES[unit] || []) if (priorityCache.byName[name]) return priorityCache.byName[name];
  return null;
}

async function createRecord(cfg, machine, unit, changes, snapshot) {
  const fields = {
    project: { id: String(cfg.projectId) },
    issuetype: { id: String(cfg.issueTypeId) },
    summary: recordTitle(machine, unit, changes).slice(0, 250),
    description: recordDescription({ machine, unit, changes, snapshot }),
    labels: ['machine-change', `mcl-${unit}`],
    [cfg.fields.requestType]: String(cfg.requestTypeId),
  };
  if (unit === 'safety' && cfg.approvers?.length) fields[cfg.fields.approvers] = cfg.approvers.map((accountId) => ({ accountId }));
  if (unit === 'behaviour' && machine.ownerAccountId) fields.assignee = { accountId: machine.ownerAccountId };
  const t0 = Date.now();
  const priority = await priorityFor(cfg, unit);
  let created;
  try {
    created = await jira('POST', route`/rest/api/3/issue`, { fields: priority ? { ...fields, priority: { id: priority } } : fields });
  } catch (e) {
    // A site whose create screen has no Priority field refuses it; the record matters more than its priority.
    if (!priority || e.status !== 400 || !/priority/i.test(e.message)) throw e;
    console.warn(`Created without a priority: ${e.message}`);
    created = await jira('POST', route`/rest/api/3/issue`, { fields });
  }
  const issueKey = created.key;
  await setIssueProperty(issueKey, 'mcl-record', { machineId: machine.id, unit, version: 1 });
  try { await showIssuePanel(issueKey, 'change-panel'); } catch (e) { console.warn(`Could not show the panel on ${issueKey}: ${e.message}`); }
  const files = {};
  for (const c of changes) files[c.file] = { baseline: machine.baseline.files[c.file]?.hash || null, found: snapshot.files[c.file]?.hash || null };
  await saveRecord({ issueKey, machineId: machine.id, unit, files, changes, openedAt: new Date().toISOString(), snapshotId: snapshot.id, status: 'under-review' });
  // Evidence: the versions found in the backup.
  const evidence = [];
  for (const [path, f] of Object.entries(files)) {
    if (!f.found) continue;
    const bytes = await getBlob(f.found);
    if (bytes) evidence.push({ name: `found-${path.replace(/\//g, '_')}`, bytes });
  }
  try { await attachFiles(issueKey, evidence); } catch (e) { console.warn(`Attaching evidence to ${issueKey} failed: ${e.message}`); }
  let status = 'under-review';
  if (unit === 'safety') {
    if (cfg.approvers?.length) {
      await transition(issueKey, cfg.transitions.sendForSignoff);
      status = 'waiting-approval';
    } else {
      await addComment(issueKey, noApproverComment());
    }
  }
  const rec = await getRecord(issueKey);
  rec.status = status;
  await saveRecord(rec);
  console.log(`Opened ${issueKey} (${unit}) in ${secs(Date.now() - t0)} s`);
  return { key: issueKey, status };
}

async function updateRecord(cfg, recordRef, changes, snapshot, machine) {
  const rec = await getRecord(recordRef.key);
  if (!rec) return recordRef;
  const before = new Map(rec.changes.map((c) => [c.id, c]));
  const after = new Map(changes.map((c) => [c.id, c]));
  const sameValues = (a, b) => a && b && a.before === b.before && a.after === b.after;
  const added = changes.filter((c) => !sameValues(before.get(c.id), c));
  const removed = rec.changes.filter((c) => !after.has(c.id));
  if (!added.length && !removed.length) return recordRef;
  rec.changes = changes;
  for (const c of changes) rec.files[c.file] = { baseline: machine.baseline.files[c.file]?.hash || null, found: snapshot.files[c.file]?.hash || null };
  rec.snapshotId = snapshot.id;
  await saveRecord(rec);
  await addComment(recordRef.key, changesSinceComment(added, removed));
  try {
    await jira('PUT', route`/rest/api/3/issue/${recordRef.key}`, { fields: { description: recordDescription({ machine, unit: rec.unit, changes, snapshot }) } });
  } catch (e) { console.warn(`Description update failed for ${recordRef.key}: ${e.message}`); }
  return recordRef;
}

export async function reconcile(machineId, snapId) {
  const cfg = await getConfig();
  const machine = await getMachine(machineId);
  const snapshot = await getSnapshot(snapId);
  if (!cfg?.ready || !machine || !snapshot) return;
  machine.processed = machine.processed || [];
  if (machine.processed.includes(snapId)) return;
  const started = Date.now();
  console.log(`Comparing backup ${snapId} of ${machineId}, ${secs(started - Date.parse(snapshot.receivedAt))} s after it arrived`);
  if (machine.latest && machine.latest.receivedAt > snapshot.receivedAt) {
    await logEvent(machineId, 'backup', { at: snapshot.receivedAt, summary: 'An older backup arrived late; it was stored but not compared.', snapshotId: snapId });
    machine.processed = [...machine.processed, snapId].slice(-30);
    await saveCompared(machine);
    return;
  }
  machine.openRecords = machine.openRecords || {};
  machine.lastBackupAt = snapshot.receivedAt;

  if (!machine.baseline) {
    machine.baseline = {
      files: snapshot.files, signedOffAt: snapshot.receivedAt, signedOffBy: snapshot.by || null, method: snapshot.source === 'sample' ? 'sample' : 'first-backup',
      checksum: snapshot.checksum, software: snapshot.software, snapshotId: snapshot.id,
    };
    machine.latest = snapshotSummary(snapshot);
    machine.drift = { safety: 0, behaviour: 0, info: 0 };
    Object.assign(machine, computeState(machine, cfg.overdueDays));
    machine.processed = [...machine.processed, snapId].slice(-30);
    await saveCompared(machine);
    await logEvent(machineId, 'signed-off', {
      at: snapshot.receivedAt, by: snapshot.by || null, checksum: snapshot.checksum, software: snapshot.software, snapshotId: snapId,
      summary: 'First backup: it became the signed-off configuration.',
      files: Object.keys(snapshot.files).length,
    });
    return;
  }

  const models = await loadModels(machine.baseline, snapshot);
  const changes = compareSnapshots(machine.baseline, snapshot, models);
  const u = units(changes);

  // Information-only differences (names, formats, other files) are accepted into the baseline automatically.
  if (u.infoFiles.length) {
    for (const path of u.infoFiles) {
      if (snapshot.files[path]) machine.baseline.files[path] = snapshot.files[path];
      else delete machine.baseline.files[path];
    }
    await logEvent(machineId, 'auto-accepted', {
      at: snapshot.receivedAt, snapshotId: snapId,
      summary: `Accepted automatically (information only): ${u.info.slice(0, 5).map((c) => `${c.label}: ${c.before} → ${c.after}`).join('; ')}${u.info.length > 5 ? '; …' : ''}`,
    });
  }

  for (const unit of ['safety', 'behaviour']) {
    const unitChanges = u[unit];
    let ref = machine.openRecords[unit] || null;
    if (ref) {
      const st = await recordStatus(ref.key, cfg);
      if (st.done) ref = null; else ref.status = st.slug;
    }
    if (unitChanges.length) {
      if (!ref) {
        ref = await createRecord(cfg, machine, unit, unitChanges, snapshot);
        await logEvent(machineId, 'record-opened', {
          at: snapshot.receivedAt, issueKey: ref.key, unit, snapshotId: snapId, checksum: snapshot.checksum,
          summary: recordTitle(machine, unit, unitChanges), count: unitChanges.filter((c) => c.category !== 'info').length,
        });
      } else {
        await updateRecord(cfg, ref, unitChanges, snapshot, machine);
      }
      machine.openRecords[unit] = ref;
    } else if (ref) {
      if (ref.status === 'restore-required') {
        await addComment(ref.key, restoreVerifiedComment(machine, snapshot, unit === 'safety' ? snapshot.checksum : null));
        await transition(ref.key, cfg.transitions.restoreVerified);
        await logEvent(machineId, 'restored', { at: snapshot.receivedAt, issueKey: ref.key, unit, checksum: snapshot.checksum, snapshotId: snapId, summary: 'Restore verified by a backup.' });
        machine.openRecords[unit] = null;
      } else if (ref.status === 'under-review') {
        await addComment(ref.key, revertedComment(machine, snapshot));
        await transition(ref.key, cfg.transitions.reverted);
        await logEvent(machineId, 'restored', { at: snapshot.receivedAt, issueKey: ref.key, unit, snapshotId: snapId, summary: 'Put back before a decision; record closed.' });
        machine.openRecords[unit] = null;
      } else if (ref.status === 'waiting-approval' && !ref.revertNoted) {
        await addComment(ref.key, matchesWhileWaitingComment(snapshot));
        ref.revertNoted = true;
        machine.openRecords[unit] = ref;
      }
    } else {
      machine.openRecords[unit] = null;
    }
  }

  machine.latest = snapshotSummary(snapshot);
  machine.drift = { safety: u.safety.filter((c) => c.category !== 'info').length, behaviour: u.behaviour.filter((c) => c.category !== 'info').length, info: u.info.length };
  Object.assign(machine, computeState(machine, cfg.overdueDays));
  machine.processed = [...machine.processed, snapId].slice(-30);
  await saveCompared(machine);
  const parts = [];
  if (machine.drift.safety) parts.push(`${machine.drift.safety} safety difference${machine.drift.safety === 1 ? '' : 's'}`);
  if (machine.drift.behaviour) parts.push(`${machine.drift.behaviour} program difference${machine.drift.behaviour === 1 ? '' : 's'}`);
  await logEvent(machineId, 'backup', {
    at: snapshot.receivedAt, snapshotId: snapId, source: snapshot.source, checksum: snapshot.checksum, software: snapshot.software,
    drift: { safety: machine.drift.safety, behaviour: machine.drift.behaviour },
    summary: parts.length ? `Backup differs from sign-off: ${parts.join(', ')}.` : 'Backup matches the signed-off configuration.',
  });
  console.log(`Backup ${snapId} of ${machineId} done in ${secs(Date.now() - started)} s, ${secs(Date.now() - Date.parse(snapshot.receivedAt))} s after it arrived`);
}

const secs = (ms) => (ms / 1000).toFixed(1);

// ---------------- decisions made in Jira ----------------

export async function queueStatusChange(event) {
  const issueKey = event?.issue?.key;
  const item = (event?.changelog?.items || []).find((i) => i.field === 'status');
  if (!issueKey || !item) return;
  // The trigger includes the record's machine id in the payload; fall back to reading the property.
  const machineId = event?.payloadIncludeProperties?.["issue.properties['mcl-record'].machineId"]
    || (await getIssueProperty(issueKey, 'mcl-record'))?.machineId;
  if (!machineId) return;
  await enqueue({ type: 'status', issueKey, machineId, to: String(item.to), actor: event.atlassianId || null }, machineId);
}

// Decisions made in the Machine change panel. The panel makes the transition for the user, and Jira does not send an
// app the changes it made itself, even for a user (the trigger has ignoreSelf), so the panel queues the decision here,
// on the same per-machine queue as decisions made in Jira.
export async function queueDecision({ issueKey, to, actor }) {
  const machineId = (await getIssueProperty(issueKey, 'mcl-record'))?.machineId;
  if (!machineId || !to) return;
  await enqueue({ type: 'status', issueKey, machineId, to: String(to), actor: actor || null }, machineId);
}

async function displayName(accountId) {
  if (!accountId) return null;
  try { return (await jira('GET', route`/rest/api/3/user?accountId=${accountId}`)).displayName; } catch { return null; }
}

async function handleStatus({ issueKey, machineId, to, actor }) {
  const cfg = await getConfig();
  const machine = await getMachine(machineId);
  const rec = await getRecord(issueKey);
  if (!cfg?.ready || !machine || !rec) return;
  const statusKey = STATUS_KEYS.find((k) => String(cfg.statuses[k]) === String(to));
  // The same status change can arrive twice (queued by the panel and reported by Jira, or delivered twice by the
  // queue): it is handled once. A later change back to the same status, minutes on, is handled again.
  if (rec.handled?.to === String(to) && Date.now() - Date.parse(rec.handled.at) < 10 * 60000) return;
  rec.handled = { to: String(to), at: new Date().toISOString() };
  rec.status = STATUS_SLUG[statusKey] || 'other';
  await saveRecord(rec);
  const ref = machine.openRecords?.[rec.unit];
  const isOpenRef = ref?.key === issueKey;
  const decision = await getIssueProperty(issueKey, 'mcl-decision');
  const actorName = await displayName(actor);

  if (statusKey === 'accepted') {
    const approvals = await getApprovals(issueKey);
    const approvedBy = approvals.flatMap((a) => (a.approvers || []).filter((x) => x.approverDecision === 'approved').map((x) => x.approver?.displayName)).filter(Boolean);
    // The accepted versions are the ones in the backup the record last described.
    const recSnap = rec.snapshotId ? await getSnapshot(rec.snapshotId) : null;
    for (const [path, f] of Object.entries(rec.files)) {
      if (f.found) {
        const known = [recSnap?.files?.[path], machine.latest?.files?.[path]].find((x) => x && x.hash === f.found);
        machine.baseline.files[path] = known || { kind: fileKind(path), ...(machine.baseline.files[path] || {}), hash: f.found };
      } else delete machine.baseline.files[path];
    }
    machine.baseline.signedOffAt = new Date().toISOString();
    machine.baseline.signedOffBy = actorName || approvedBy[0] || null;
    if (rec.unit === 'safety') {
      machine.baseline.checksum = recSnap?.checksum ?? machine.latest?.checksum ?? machine.baseline.checksum;
      machine.baseline.software = recSnap?.software || machine.latest?.software || machine.baseline.software;
    }
    const by = approvedBy.length ? approvedBy.join(', ') : actorName;
    const reason = decision?.reason || null;
    await addComment(issueKey, acceptedComment(by, reason));
    await logEvent(machineId, 'accepted', {
      issueKey, unit: rec.unit, by, reason, checksum: rec.unit === 'safety' ? machine.baseline.checksum : undefined,
      software: machine.baseline.software, via: approvedBy.length ? 'approval' : 'decision',
      summary: `${rec.unit === 'safety' ? 'Safety configuration' : 'Change'} accepted into the signed-off configuration${by ? ` by ${by}` : ''}.`,
    });
    if (isOpenRef) machine.openRecords[rec.unit] = null;
    machine.drift = await driftNow(machine);
  } else if (statusKey === 'restoreRequired') {
    const kit = [];
    for (const [path, f] of Object.entries(rec.files)) {
      if (!f.baseline) continue;
      const bytes = await getBlob(f.baseline);
      if (bytes) kit.push({ name: path.replace(/^.*\//, ''), bytes });
    }
    if (!rec.kitAttached) {
      try { await attachFiles(issueKey, kit); rec.kitAttached = true; await saveRecord(rec); } catch (e) { console.warn(`Restore kit for ${issueKey} failed: ${e.message}`); }
    }
    await addComment(issueKey, restoreRequiredComment(machine, kit.map((k) => k.name)));
    const approvals = await getApprovals(issueKey);
    const declinedBy = approvals.flatMap((a) => (a.approvers || []).filter((x) => x.approverDecision === 'declined').map((x) => x.approver?.displayName)).filter(Boolean);
    const by = declinedBy.length ? declinedBy.join(', ') : actorName;
    await logEvent(machineId, 'restore-required', {
      issueKey, unit: rec.unit, by, reason: decision?.reason || null, via: declinedBy.length ? 'approval' : 'decision',
      summary: `Restore required${by ? ` (decided by ${by})` : ''}.`,
    });
    if (isOpenRef) machine.openRecords[rec.unit] = { ...ref, status: 'restore-required' };
  } else if (statusKey === 'waitingApproval') {
    await logEvent(machineId, 'sent-for-signoff', { issueKey, unit: rec.unit, by: actorName, summary: 'Sent for safety sign-off.' });
    if (isOpenRef) machine.openRecords[rec.unit] = { ...ref, status: 'waiting-approval' };
  } else if (statusKey === 'restored') {
    await logEvent(machineId, 'restored', { issueKey, unit: rec.unit, by: actorName, summary: `Marked restored by ${actorName || 'someone'} without a verifying backup. The next backup checks it.` });
    if (isOpenRef) machine.openRecords[rec.unit] = null;
  } else if (isOpenRef && statusKey) {
    machine.openRecords[rec.unit] = { ...ref, status: STATUS_SLUG[statusKey] };
  }
  Object.assign(machine, computeState(machine, cfg.overdueDays));
  await saveCompared(machine);
}
