// Resolvers for the Machines page, the Machine change panel and the settings page.
import ResolverModule from '@forge/resolver';
import { route, webTrigger, getAppContext } from '@forge/api';
import { getConfig, readyConfig, NotSetUpError, saveConfig, getToken, getMachine, saveMachine, listEvents, listMachines, putUploadChunk, takeUpload, getSnapshot, getToursSeen, markTourSeen } from './store.js';
import { jira, setIssueProperty, transition, canBrowseProject, hasProjectPermission } from './jira.js';
import { robotNames } from './machines.js';
import { runSetup, setupStatus, rotateToken, SetupError } from './setup.js';
import { overview, machineDetail, recordDetail } from './views.js';
import { receiveBackup, IntakeError, queueDecision } from './ingest.js';
import { backupsPerDay } from './activity.js';
import { addSampleCell, sendNextSample, resetSample, nextStepInfo, STEPS } from './sample.js';

// @forge/resolver is CommonJS: with "type": "module" the default import is its exports object.
const Resolver = ResolverModule.default ?? ResolverModule;
const resolver = new Resolver();

const fail = (message) => ({ error: message });


async function isAdmin() {
  try {
    const r = await jira('GET', route`/rest/api/3/mypermissions?permissions=ADMINISTER`, undefined, { asUser: true });
    return Boolean(r?.permissions?.ADMINISTER?.havePermission);
  } catch { return false; }
}

// Admins of the service project can name robots; so can Jira admins.
async function canEdit() {
  const cfg = await getConfig();
  return (cfg?.projectKey && (await hasProjectPermission(cfg.projectKey, 'ADMINISTER_PROJECTS'))) || isAdmin();
}

async function canRead() {
  const cfg = await getConfig();
  if (!cfg?.projectKey) return isAdmin();
  return (await canBrowseProject(cfg.projectKey)) || isAdmin();
}

const guarded = (check, fn) => async (req) => {
  try {
    if (!(await check())) return fail('You do not have permission to see this.');
    return await fn(req);
  } catch (e) {
    console.error(`Resolver error: ${e.stack || e.message}`);
    if (e instanceof SetupError || e instanceof IntakeError || e instanceof NotSetUpError) return fail(e.message);
    return fail(e.detail || e.message || 'Something went wrong.');
  }
};

const OUTCOME_TEXT = {
  matches: 'The machine matches its signed-off configuration.',
  'differs-safety': 'The safety configuration differs from sign-off. A record that needs safety sign-off is being opened.',
  'differs-program': 'The machine differs from sign-off. A record for review is being opened.',
  'differs-both': 'The safety configuration and programs differ from sign-off. Records are being opened.',
  'first-backup': 'First backup of this machine: it becomes the signed-off configuration.',
};
const INTAKE_ERRORS = {
  'bad-request': 'The file could not be read. Upload a zip or tar.gz of the robot programs folder, or a .urp or .installation file.',
  'no-robot-files': 'No Universal Robots program or installation files were found in the upload.',
  'unknown-machine': 'No matching machine. Choose a machine, or upload files that contain the robot serial number (.urp programs do).',
  'no-serial': 'These files do not say which robot they come from (only .urp programs carry the serial number). Choose the machine and upload again.',
  'wrong-robot': 'These files were saved on a different robot than the machine you chose. Nothing was recorded.',
  'too-large': 'The upload is larger than 3 MB.',
  'not-set-up': 'Robot Log is not set up yet.',
};

// ---------- read ----------
const READ = {
  overview: async () => overview(),
  machine: async ({ payload }) => {
    const d = await machineDetail(payload.id);
    return d ? { ...d, canEdit: !d.machine.sample && (await canEdit()) } : fail('Machine not found.');
  },
  record: async ({ payload, context }) => {
    const key = payload?.issueKey || context?.extension?.issue?.key;
    return (await recordDetail(key)) || fail('This issue has no machine change data.');
  },
};
for (const [name, fn] of Object.entries(READ)) resolver.define(name, guarded(canRead, fn));
resolver.define('backup-status', guarded(canRead, async ({ payload }) => {
  const m = await getMachine(payload.machineId);
  return { processed: Boolean(m?.processed?.includes(payload.snapshotId)), state: m?.state || null, openRecords: m?.openRecords || {} };
}));

// ---------- first-run tour, remembered for each person ----------
const TOURS = ['machines', 'record', 'settings'];
resolver.define('tour-status', guarded(canRead, async ({ payload, context }) => ({ seen: Boolean((await getToursSeen(context.accountId))[payload.screen]) })));
resolver.define('tour-seen', guarded(canRead, async ({ payload, context }) => {
  if (!TOURS.includes(payload.screen)) return fail('Unknown tour.');
  await markTourSeen(context.accountId, payload.screen);
  return { ok: true };
}));

// ---------- decisions on a record (performed as the user, so Jira permissions and history apply) ----------
resolver.define('decide', guarded(canRead, async ({ payload, context }) => {
  const cfg = await readyConfig();
  const { issueKey, decision } = payload;
  const reason = String(payload.reason || '').trim().slice(0, 2000);
  const accountId = context.accountId;
  if (decision === 'accept' && reason.length < 5) return fail('Write a short reason (at least 5 characters).');
  await setIssueProperty(issueKey, 'mcl-decision', { decision, reason, accountId, at: new Date().toISOString() });
  const id = { accept: cfg.transitions.accept, restore: cfg.transitions.requestRestore, signoff: cfg.transitions.sendForSignoff }[decision];
  if (!id) return fail('Unknown decision.');
  if (decision === 'signoff') {
    if (!cfg.approvers?.length) return fail('No safety approver is configured. A Jira admin can add one in Robot Log settings.');
    await jira('PUT', route`/rest/api/3/issue/${issueKey}?overrideScreenSecurity=true`, { fields: { [cfg.fields.approvers]: cfg.approvers.map((a) => ({ accountId: a })) } });
  }
  try {
    await transition(issueKey, id, { asUser: true });
  } catch (e) {
    return fail(e.detail || e.message);
  }
  // Jira does not report this change back to the app, so the decision is applied the way one made in Jira is.
  const to = { accept: cfg.statuses.accepted, restore: cfg.statuses.restoreRequired, signoff: cfg.statuses.waitingApproval }[decision];
  await queueDecision({ issueKey, to, actor: accountId });
  return { ok: true };
}));

// ---------- upload from the Machines page (chunked: the bridge limits each call) ----------
resolver.define('upload-chunk', guarded(canRead, async ({ payload }) => {
  if (!/^[a-z0-9]{8,40}$/.test(payload.uploadId) || payload.index > 40 || typeof payload.data !== 'string') return fail('Bad upload.');
  await putUploadChunk(payload.uploadId, payload.index, payload.data);
  return { ok: true };
}));
resolver.define('upload-finish', guarded(canRead, async ({ payload, context }) => {
  const b64 = await takeUpload(payload.uploadId, payload.total);
  const bytes = new Uint8Array(Buffer.from(b64.replace(/^data:[^,]*,/, ''), 'base64'));
  try {
    const r = await receiveBackup({ bytes, name: payload.name || 'upload', machineHint: payload.machineId || undefined, source: 'upload', by: context.accountId });
    return { ...r, message: OUTCOME_TEXT[r.outcome] };
  } catch (e) {
    if (e instanceof IntakeError) return fail(INTAKE_ERRORS[e.outputKey] || e.message);
    throw e;
  }
}));

// ---------- machine settings ----------
// Example robots keep their names: the guide and the example backups refer to them.
resolver.define('update-machine', guarded(canEdit, async ({ payload }) => {
  const all = await listMachines();
  const m = all.find((x) => x.id === payload?.id);
  if (!m || m.sample) return fail('This robot cannot be edited.');
  const names = robotNames(payload, m.id, all);
  if (names.error) return names;
  await saveMachine(Object.assign(m, names));
  return { ok: true };
}));

// ---------- admin ----------
// The Machines page (jira:projectPage) of the service project, for a direct link from the settings page.
function machinesPath(projectKey) {
  try {
    const ctx = getAppContext();
    return `/jira/servicedesk/projects/${projectKey}/apps/${ctx.appAri.appId}/${ctx.environmentAri.environmentId}`;
  } catch { return null; }
}
const setupStatusView = async () => {
  const { ready, projectGone, cfg, hasToken } = await setupStatus();
  let url = null;
  if (ready) { try { url = await webTrigger.getUrl('backup-intake'); } catch (e) { console.warn(e.message); } }
  return {
    ready, projectGone, hasToken, projectKey: cfg.projectKey || null, approvers: cfg.approvers || [], overdueDays: cfg.overdueDays || 2,
    url, nextSample: ready ? nextStepInfo(cfg) : null, setupAt: cfg.setupAt || null, machinesPath: ready ? machinesPath(cfg.projectKey) : null,
    sampleMachines: ready ? (await listMachines()).filter((m) => m.sample).length : 0, sampleSteps: STEPS.length,
  };
};
resolver.define('setup-status', guarded(isAdmin, setupStatusView));
resolver.define('run-setup', guarded(isAdmin, async ({ payload, context }) => runSetup({ projectKey: payload?.projectKey, projectName: payload?.projectName, accountId: context.accountId })));
resolver.define('reveal-token', guarded(isAdmin, async () => ({ token: await getToken() })));
resolver.define('rotate-token', guarded(isAdmin, async () => ({ token: await rotateToken() })));
resolver.define('save-settings', guarded(isAdmin, async ({ payload }) => {
  const cfg = await readyConfig();
  if (Array.isArray(payload.approvers)) cfg.approvers = payload.approvers.filter((a) => /^[\w:-]{10,128}$/.test(a)).slice(0, 10);
  if (payload.overdueDays) cfg.overdueDays = Math.min(30, Math.max(1, Number(payload.overdueDays) || 2));
  await saveConfig(cfg);
  return { ok: true };
}));
resolver.define('add-sample', guarded(isAdmin, async ({ context }) => ({ results: await addSampleCell(context.accountId) })));
resolver.define('next-sample', guarded(isAdmin, async ({ context }) => sendNextSample(context.accountId)));
resolver.define('reset-sample', guarded(isAdmin, async () => resetSample()));
const activityView = async () => {
  const names = Object.fromEntries((await listMachines()).map((m) => [m.id, m.name]));
  const all = await listEvents();
  return { backupDays: backupsPerDay(all), events: all.slice(0, 50).map((e) => ({ ...e, machineName: names[e.machineId] || e.machineId })) };
};
resolver.define('activity', guarded(isAdmin, activityView));
resolver.define('snapshot', guarded(canRead, async ({ payload }) => (await getSnapshot(payload.id)) || fail('Not found.')));

export const handler = resolver.getDefinitions();

// Read-only resolver implementations without the permission check, for the development test harness.
export const READ_RESOLVERS = { ...READ, 'setup-status': setupStatusView, activity: activityView };
