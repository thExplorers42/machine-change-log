// Renders every screen with fixture data and no Forge host, to catch runtime errors in the UI code before a deploy.
// Prints each screen's text. Usage: node tools/render-check.mjs
import { build } from 'esbuild';
import { mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';

const root = new URL('..', import.meta.url).pathname;
const dir = mkdtempSync(`${tmpdir()}/mcl-render-`);
const at = (h) => `2026-12-21T${h}:00:00.000Z`;
const M = (o) => ({ id: 'robot-b', name: 'Robot B', model: 'UR5e', serial: '20205500607', cell: 'Cell 2', state: 'needs-signoff', stateLabel: 'Needs safety sign-off', drift: { safety: 6, behaviour: 3, info: 0 }, checksum: '1', signedOffAt: at(10), lastBackupAt: at(11), openRecords: [{ key: 'MCL-1', unit: 'safety', status: 'waiting-approval' }, { key: 'MCL-2', unit: 'behaviour', status: 'under-review' }], ...o });
const changes = [
  { id: 'a', category: 'safety', label: 'Emergency stop input (channel A)', before: 'Configurable input 0', after: 'Not assigned', file: 'default.installation', rule: 'r' },
  { id: 'b', category: 'safety', label: 'Reduced mode: tool speed limit', before: '0.25 m/s', after: '0.75 m/s', file: 'default.installation', direction: 'up', rule: 'r' },
  { id: 'c', category: 'behaviour', label: 'MoveL to pick_1: speed', before: '600 mm/s', after: '800 mm/s', file: 'pulley_v3.urp', direction: 'up', rule: 'r' }];
const rec = (key, unit) => ({ issueKey: 'MCL-1', unit, status: { key }, changes, rules: [{ id: 'r', title: 'T', why: 'W', source: 'S', category: 'safety' }], approvals: [], decision: null, machine: M(), openedAt: at(11) });
const st = (o) => ({ ready: true, projectKey: 'MCL', approvers: [], overdueDays: 2, url: 'https://x', nextSample: { index: 1, total: 3, title: 'T', detail: 'D' }, sampleMachines: 2, machinesPath: '/m', ...o });
const activity = { events: [{ type: 'backup', at: at(11), machineName: 'Robot B', summary: 'x' }], backupDays: [{ day: '2026-12-21', matches: 1, differs: 1 }] };
const CASES = [
  ['machines', 'machines', { overview: { ready: true, machines: [M(), M({ id: 'a', name: 'Robot A', state: 'matches', stateLabel: 'Matches sign-off', drift: { safety: 0, behaviour: 0 }, openRecords: [] })] }, machine: { machine: M(), events: activity.events, safetyHistory: [], drift: changes } }, 'Robot B'],
  ['machines: a real robot, with Edit', 'machines', { overview: { ready: true, machines: [M()] }, machine: { machine: M(), canEdit: true, events: activity.events, safetyHistory: [], drift: changes } }, 'Robot B'],
  ['machines: none', 'machines', { overview: { ready: true, machines: [] } }],
  ['machines: not set up', 'machines', { overview: { ready: false, machines: [] } }],
  ...['underReview', 'waitingApproval', 'restoreRequired', 'accepted', 'restored'].flatMap((s) => ['safety', 'behaviour'].map((u) => [`panel: ${s}, ${u}`, 'panel', { record: rec(s, u) }])),
  ['settings', 'admin', { 'setup-status': st(), activity }],
  ['settings: no backups', 'admin', { 'setup-status': st({ sampleMachines: 0 }), activity: { events: [], backupDays: [] } }],
  ['settings: set up', 'admin', { 'setup-status': st({ ready: false }) }],
];
writeFileSync(`${dir}/bridge.cjs`, `
const D = JSON.parse(process.env.CASE);
exports.invoke = async (n) => (n === 'tour-status' ? { seen: false } : D[n] || { ok: true });
exports.events = { on: async () => ({ unsubscribe() {} }), emit: async () => {} };
exports.view = { refresh: async () => {}, getContext: async () => ({ extension: { issue: { key: 'MCL-1' } } }) };
exports.rovo = { open() {} }; exports.router = {}; exports.i18n = {}; exports.permissions = {}; exports.showFlag = () => {};
`);
let bad = 0;
for (const s of ['machines', 'panel', 'admin']) await build({ entryPoints: [`${root}src/frontend/${s}.jsx`], outfile: `${dir}/${s}.cjs`, bundle: true, platform: 'node', format: 'cjs', alias: { '@forge/bridge': `${dir}/bridge.cjs` }, logLevel: 'error' });
writeFileSync(`${dir}/run.cjs`, `
let doc; const errors = [];
global.window = global; global.self = global; console.error = (...a) => errors.push(a.map(String).join(' ').slice(0, 400));
process.on('unhandledRejection', (e) => errors.push(String(e && e.stack || e)));
global.__bridge = { callBridge: async (c, p) => { if (c === 'reconcile') doc = p.forgeDoc; if (c === 'getContext') return { extension: { issue: { key: 'MCL-1' } } }; return {}; } };
const text = (n) => (n.type === 'String' ? n.props.text : [n.props && [n.props.title, n.props.header, n.props.description, ...(n.props.items || []).map((i) => i.label)].filter((x) => typeof x === 'string').join(' '), ...(n.children || []).map(text)].filter(Boolean).join(' '));
const find = (n, t) => { if (n.props && n.props.onClick && text(n).trim() === t) return n; for (const c of n.children || []) { const r = find(c, t); if (r) return r; } return null; };
require(process.argv[2]);
setTimeout(async () => {
  if (process.argv[3]) { const b = find(doc, process.argv[3]); console.log('  list:', text(doc)); await b.props.onClick({}); await new Promise((r) => setTimeout(r, 200)); }
  console.log(' ', doc ? text(doc) : 'NOTHING RENDERED'); for (const e of errors) console.log('  ERROR', e);
  process.exit(errors.length || !doc ? 1 : 0);
}, 300);
`);
for (const [name, screen, data, click] of CASES) {
  console.log(`== ${name}`);
  try { process.stdout.write(execFileSync('node', [`${dir}/run.cjs`, `${dir}/${screen}.cjs`, ...(click ? [click] : [])], { env: { ...process.env, CASE: JSON.stringify(data) } })); } catch (e) { bad += 1; process.stdout.write(`${e.stdout || ''}${String(e.stderr || '').slice(0, 800)}\n`); }
}
rmSync(dir, { recursive: true, force: true });
console.log(bad ? `${bad} screens failed` : 'every screen rendered');
process.exit(bad ? 1 : 0);
