#!/usr/bin/env node
// Renders the three UI Kit screens (Machines page, Machine change panel, settings page) in Node, without a
// browser, from real resolver output captured on the demo site (E2E_CAPTURE=.dev/ui/captures scripts/e2e.sh).
// It catches runtime errors, prints each screen as an outline, and saves the component tree to
// .dev/ui/<screen>-<case>.json for tools/ui-preview/shoot.mjs to draw with Atlaskit components.
// Adapted from the robotaxi-reports renderer in this workspace.
//
//   node scripts/render-ui.mjs                      # render every case
//   node scripts/render-ui.mjs panel:safety-waiting --print
//   node scripts/render-ui.mjs machines:night --click "Robot B" --print
import fs from 'node:fs';
import path from 'node:path';
import { backupsPerDay } from '../app/src/activity.js';
import { RULES } from '../app/src/engine/rules.js';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const APP = path.join(ROOT, 'app');
const OUT = path.join(ROOT, '.dev/ui');
const CAP = path.join(OUT, 'captures');
const ESBUILD = path.join(ROOT, 'tools/ui-preview/node_modules/.bin/esbuild');
fs.mkdirSync(OUT, { recursive: true });

const cap = (name) => {
  const file = path.join(CAP, `${name}.json`);
  if (!fs.existsSync(file)) return { error: `no capture ${name} (run E2E_CAPTURE=.dev/ui/captures scripts/e2e.sh)` };
  let text = fs.readFileSync(file, 'utf8');
  // Real people's names from the demo site are replaced (MCL_MASK_NAMES="Name One,Name Two"), so screenshots can be shared.
  for (const n of (process.env.MCL_MASK_NAMES || '').split(',').map((x) => x.trim()).filter(Boolean)) text = text.split(n).join('Alex Morgan');
  // The captures are from before the texts changed: the same events, in today's words.
  text = text.replaceAll('MCL2', 'MCL').replaceAll('Sample data: this backup is', 'This backup is').replace(/(\d+) other difference/g, '$1 program difference');
  const data = JSON.parse(text);
  // Never draw the real backup address: screenshots may be shared.
  if (data && typeof data === 'object' && 'url' in data && data.url) data.url = 'https://4f1c9a2e-example.webtrigger.atlassian.app/public/backup-intake';
  // The record panel looks rule texts up when it loads (views.recordDetail), so draw today's texts.
  if (Array.isArray(data?.rules)) data.rules = data.rules.map((r) => ({ ...r, ...RULES[r.id] }));
  return data;
};

const activity = (name) => { const a = cap(name); return a.error ? a : { ...a, backupDays: backupsPerDay(a.events, 14, Date.parse(a.events[0]?.at || new Date().toISOString())) }; };
fs.writeFileSync(path.join(OUT, 'frame-events.json'), JSON.stringify({ 'machines-night': cap('machine-b-night').events, 'machines-final': cap('machine-a-final').events }));
const NOT_SET_UP = { ready: false, hasToken: false, projectKey: null, approvers: [], overdueDays: 2, url: null, nextSample: null, sampleStarted: false, setupAt: null };
const FIXTURES = {
  'machines:not-set-up': { overview: { ready: false, projectKey: null, machines: [], counts: {}, overdue: 0 } },
  'machines:empty': { overview: { ...cap('overview-empty'), machines: [] } },
  'machines:matching': { overview: cap('overview-matching'), machine: cap('machine-b-matching') },
  'machines:night': { overview: cap('overview-night'), machine: cap('machine-b-night') },
  'machines:tour': { overview: cap('overview-matching'), 'tour-status': { seen: false } },
  'machines:final': { overview: cap('overview-final'), machine: cap('machine-a-final') },
  'panel:safety-waiting': { record: cap('record-s1-waiting') },
  'panel:program-review': { record: cap('record-b1-review') },
  'panel:restore-required': { record: cap('record-s1-restore') },
  'panel:restored': { record: cap('record-s1-restored') },
  'panel:program-accepted': { record: cap('record-b1-accepted') },
  'panel:gripper-waiting': { record: cap('record-s2-waiting') },
  'panel:gripper-accepted': { record: cap('record-s2-accepted') },
  'panel:no-data': { record: { error: 'This issue has no machine change data.' } },
  'admin:not-set-up': { 'setup-status': NOT_SET_UP, activity: { events: [] } },
  'admin:set-up': { 'setup-status': cap('setup-empty'), activity: activity('activity-empty') },
  'admin:sample-started': { 'setup-status': cap('setup-night'), activity: activity('activity-night') },
  'admin:final': { 'setup-status': cap('setup-final'), activity: activity('activity-final') },
};
const ISSUE_FOR = { 'panel:safety-waiting': 'MCL-1', 'panel:program-review': 'MCL-2' };

function bundle(screen) {
  const outfile = path.join(OUT, `${screen}.cjs`);
  execFileSync(ESBUILD, [path.join(APP, `src/frontend/${screen}.jsx`), '--bundle', '--platform=node', '--format=cjs',
    `--outfile=${outfile}`, '--log-level=warning', '--jsx=transform', '--define:process.env.NODE_ENV="production"'], { cwd: APP, stdio: ['ignore', 'inherit', 'inherit'] });
  return outfile;
}

const SKIP_PROPS = new Set(['children', 'xcss', 'testId', 'key', 'id', 'labelFor', 'name']);
function outline(node, depth = 0, lines = []) {
  if (!node) return lines;
  const pad = '  '.repeat(depth);
  if (node.type === 'String') { lines.push(`${pad}"${node.props?.text}"`); return lines; }
  const props = Object.entries(node.props || {})
    .filter(([k, v]) => !SKIP_PROPS.has(k) && typeof v !== 'function' && v !== undefined && v !== null && v !== false)
    .map(([k, v]) => `${k}=${typeof v === 'object' ? JSON.stringify(v).slice(0, 80) : JSON.stringify(v)}`);
  const handlers = Object.entries(node.props || {}).filter(([, v]) => typeof v === 'function').map(([k]) => k);
  const label = node.type === 'Root' ? null : `${pad}<${node.type}${props.length ? ` ${props.join(' ')}` : ''}${handlers.length ? ` {${handlers.join(',')}}` : ''}>`;
  if (label) lines.push(label);
  for (const c of node.children || []) outline(c, label ? depth + 1 : depth, lines);
  return lines;
}
function findAll(node, pred, acc = []) {
  if (!node) return acc;
  if (pred(node)) acc.push(node);
  for (const c of node.children || []) findAll(c, pred, acc);
  return acc;
}
const textOf = (n) => findAll(n, (x) => x.type === 'String').map((x) => x.props.text).join('');

async function render(screen, caseName, fixture, clicks = []) {
  const docs = []; const raw = []; const errors = []; const invoked = [];
  globalThis.self = globalThis;
  globalThis.__bridge = {
    callBridge: async (cmd, data) => {
      if (cmd === 'reconcile') { raw.push(data.forgeDoc); docs.push(JSON.parse(JSON.stringify(data.forgeDoc))); return undefined; }
      if (cmd === 'onError') { errors.push(String(data?.error?.message || data?.error)); return undefined; }
      if (cmd === 'invoke') {
        invoked.push(data.functionKey);
        if (!(data.functionKey in fixture)) return { error: `no fixture for ${data.functionKey}` };
        return JSON.parse(JSON.stringify(fixture[data.functionKey]));
      }
      if (cmd === 'getContext') {
        return { extension: { issue: { key: ISSUE_FOR[`${screen}:${caseName}`] || 'MCL-1' }, project: { key: 'MCL' } }, moduleKey: screen, timezone: 'UTC', locale: 'en-US', accountId: 'user' };
      }
      return undefined;
    },
  };
  const file = path.join(OUT, `${screen}.cjs`);
  const require = createRequire(import.meta.url);
  delete require.cache[file];
  const origError = console.error;
  console.error = (...a) => errors.push(a.map(String).join(' ').slice(0, 400));
  const settle = async () => { for (let i = 0; i < 30; i += 1) await new Promise((r) => setTimeout(r, 10)); };
  try {
    require(file);
    await settle();
    for (const label of clicks) {
      const target = findAll(raw[raw.length - 1], (n) => ['Button', 'LoadingButton', 'Tab', 'Pressable', 'Link'].includes(n.type) && textOf(n) === label)[0];
      if (!target) { errors.push(`no button labelled "${label}"`); break; }
      const handler = target.props?.onClick;
      if (typeof handler !== 'function') { errors.push(`"${label}" has no onClick`); break; }
      await handler();
      await settle();
    }
  } catch (e) {
    errors.push(String(e?.stack || e).slice(0, 600));
  } finally {
    console.error = origError;
  }
  const doc = docs[docs.length - 1];
  const lines = outline(doc);
  const buttons = findAll(doc, (n) => ['Button', 'LoadingButton'].includes(n.type)).map((b) => textOf(b));
  const suffix = clicks.length ? `+${clicks.map((c) => c.toLowerCase().replace(/[^a-z0-9]+/g, '-')).join('+')}` : '';
  fs.writeFileSync(path.join(OUT, `${screen}-${caseName}${suffix}.txt`), lines.join('\n'));
  fs.writeFileSync(path.join(OUT, `${screen}-${caseName}${suffix}.json`), JSON.stringify(doc || null));
  return { lines, errors, invoked, buttons, renders: docs.length };
}

const cmd = process.argv[2];
const clicks = process.argv.flatMap((a, i) => (process.argv[i - 1] === '--click' ? [a] : []));
const wanted = cmd && !cmd.startsWith('--') ? [cmd] : Object.keys(FIXTURES);
for (const s of new Set(wanted.map((w) => w.split(':')[0]))) bundle(s);
let failed = 0;
for (const w of wanted) {
  const [screen, caseName] = w.split(':');
  const r = await render(screen, caseName, FIXTURES[w], clicks);
  const ok = !r.errors.length && r.lines.length > 0;
  if (!ok) failed += 1;
  console.log(`${ok ? '✔' : '✘'} ${w}: ${r.renders} render(s), ${r.lines.length} lines, invoked ${[...new Set(r.invoked)].join(', ') || 'nothing'}; buttons: ${r.buttons.join(' | ')}`);
  for (const e of r.errors) console.log(`    error: ${e}`);
  if (process.argv.includes('--print')) console.log(r.lines.join('\n'));
}
process.exitCode = failed ? 1 : 0;
