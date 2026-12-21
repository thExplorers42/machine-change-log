// Development test harness: lets scripts/e2e.sh run the admin-page operations (set up, sample cell, views)
// without a browser, so the golden journey can be tested end to end on a real site.
// It is inert unless the MCL_HARNESS_KEY environment variable is set (only ever in the development
// environment: forge variables set --encrypt -e development MCL_HARNESS_KEY ...) and the caller sends
// that key. Results go to the function log (forge logs), never into the HTTP response.
import { timingSafeEqual, randomUUID } from 'node:crypto';
import { runSetup, setupStatus } from './setup.js';
import { readyConfig, saveConfig, setToken, listEvents, deleteEverything } from './store.js';
import { addSampleCell, sendNextSample, resetSample } from './sample.js';
import { overview, machineDetail, recordDetail } from './views.js';
import { READ_ACTIONS } from './actions.js';
import { READ_RESOLVERS } from './resolvers.js';

const header = (req, name) => {
  const k = Object.keys(req.headers || {}).find((h) => h.toLowerCase() === name);
  return k ? String(req.headers[k][0] ?? '') : '';
};

function sameSecret(a, b) {
  const x = Buffer.from(String(a)); const y = Buffer.from(String(b));
  return x.length === y.length && timingSafeEqual(x, y);
}

const OPS = {
  setup: (b) => runSetup({ projectKey: b.projectKey || 'MCL', projectName: b.projectName, accountId: b.accountId }),
  'setup-status': () => setupStatus(),
  // The test script chooses the intake token so it never has to be read back.
  'set-token': async (b) => {
    if (String(b.token || '').length < 32) throw new Error('token too short');
    await setToken(String(b.token));
    return { ok: true };
  },
  settings: async (b) => {
    const cfg = await readyConfig();
    if (Array.isArray(b.approvers)) cfg.approvers = b.approvers.slice(0, 10);
    if (b.overdueDays) cfg.overdueDays = Math.min(30, Math.max(1, Number(b.overdueDays)));
    await saveConfig(cfg);
    return { approvers: cfg.approvers, overdueDays: cfg.overdueDays };
  },
  'add-sample': (b) => addSampleCell(b.accountId),
  'next-sample': (b) => sendNextSample(b.accountId),
  'reset-sample': () => resetSample(),
  // Forgets setup, machines, records and the token (Jira projects and work items are left alone).
  'wipe-storage': async (b) => {
    if (b.confirm !== 'wipe') throw new Error('send confirm: "wipe"');
    return { deleted: await deleteEverything() };
  },
  overview: () => overview(),
  machine: (b) => machineDetail(b.id),
  record: (b) => recordDetail(b.key),
  events: async (b) => (await listEvents(b.machineId)).slice(0, b.limit || 20),
  // What a screen's resolver returns, for rendering the screens locally (scripts/render-ui.mjs capture).
  resolver: (b) => {
    const fn = READ_RESOLVERS[b.name];
    if (!fn) throw new Error(`unknown resolver ${b.name}`);
    return fn({ payload: b.payload || {}, context: { extension: { issue: b.issueKey ? { key: b.issueKey } : undefined } } });
  },
  action: (b) => {
    const fn = READ_ACTIONS[b.name];
    if (!fn) throw new Error(`unknown action ${b.name}`);
    return fn(b.payload || {});
  },
};

export async function harness(req) {
  const key = process.env.MCL_HARNESS_KEY;
  if (!key || key.length < 32 || !sameSecret(header(req, 'x-mcl-harness'), key)) return { outputKey: 'off' };
  let body;
  try { body = JSON.parse(String(req.body || '{}')); } catch { return { outputKey: 'bad-request' }; }
  const run = String(body.run || randomUUID().slice(0, 8));
  const op = OPS[body.op];
  if (!op) return { outputKey: 'bad-request' };
  try {
    const result = await op(body);
    // Long results are logged in numbered parts (log lines have a size limit); scripts/harness.sh joins them.
    const text = JSON.stringify(result ?? null);
    const size = 6000;
    const parts = Math.max(1, Math.ceil(text.length / size));
    for (let i = 0; i < parts; i += 1) console.log(`HARNESS ${run} ${body.op} OK ${i + 1}/${parts} ${text.slice(i * size, (i + 1) * size)}`);
    return { outputKey: 'ok' };
  } catch (e) {
    console.error(`HARNESS ${run} ${body.op} FAILED ${e?.stack || e}`);
    return { outputKey: 'failed' };
  }
}
