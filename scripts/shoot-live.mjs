#!/usr/bin/env node
// Screenshots of the live app on the demo site, taken through the agent browser's signed-in profile.
// Needs BLOCKERS.md row 0 done (the playwright MCP browser signed in to the demo site), and that browser
// closed first: a browser profile can only be open once.
//
//   node scripts/shoot-live.mjs [PROJECT_KEY] [ISSUE_KEY ...]      e.g.  node scripts/shoot-live.mjs MCL2 MCL2-1 MCL2-2
//
// Writes tools/ui-preview/shots/live-*.png (git-ignored). Real people's names (MCL_MASK_NAMES="Name One,Name Two"),
// the site address and backup addresses are replaced in the page before each screenshot, so the files can be shared.
// Env: MCL_BROWSER_PROFILE (default: the newest ~/Library/Caches/ms-playwright-mcp/mcp-chrome-* folder).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';

const HERE = path.dirname(new URL(import.meta.url).pathname);
const ROOT = path.resolve(HERE, '..');
const SHOTS = path.join(ROOT, 'tools/ui-preview/shots');
const APP_ID = '9c4d3b00-b07c-45c7-ae09-b188f42527d3';
const ENV_ID = '4e70527d-81d1-419b-a799-dbc0e84b7b53'; // development environment
const require = createRequire(path.join(ROOT, 'tools/ui-preview/package.json'));
const { chromium } = require('playwright-core');

// The site comes from the private .env; it is never printed.
const env = Object.fromEntries(fs.readFileSync(path.resolve(ROOT, '../../codegeist-context/.env'), 'utf8')
  .split('\n').map((l) => l.match(/^\s*(?:export\s+)?([A-Z_][A-Z0-9_]*)\s*=\s*["']?([^"'\n]*)["']?\s*$/)).filter(Boolean).map((m) => [m[1], m[2]]));
const site = String(env.FORGE_TEST_SITE || '').replace(/^https?:\/\//, '').replace(/\/.*$/, '');
if (!site) { console.error('FORGE_TEST_SITE is missing from codegeist-context/.env'); process.exit(1); }

const profileRoot = path.join(os.homedir(), 'Library/Caches/ms-playwright-mcp');
const profile = process.env.MCL_BROWSER_PROFILE || (fs.existsSync(profileRoot) ? fs.readdirSync(profileRoot)
  .filter((d) => d.startsWith('mcp-chrome')).map((d) => path.join(profileRoot, d))
  .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs)[0] : null);
if (!profile) { console.error('No agent browser profile found. Set MCL_BROWSER_PROFILE.'); process.exit(1); }

const [key = 'MCL2', ...issues] = process.argv.slice(2);
const names = (process.env.MCL_MASK_NAMES || '').split(',').map((s) => s.trim()).filter(Boolean);
fs.mkdirSync(SHOTS, { recursive: true });

// Runs inside every frame (the app's screens are iframes): replaces names, the site and backup addresses.
function mask({ names, site }) {
  const swaps = [
    ...names.map((n) => [n, 'Alex Morgan']),
    [site, 'your-site.atlassian.net'],
  ];
  const fix = (s) => {
    let out = s.replace(/https:\/\/[\w-]+\.webtrigger\.atlassian\.app\/[^\s"']+/g, 'https://4f1c9a2e-example.webtrigger.atlassian.app/public/backup-intake');
    for (const [from, to] of swaps) out = out.split(from).join(to);
    return out;
  };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) { const v = fix(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; }
  for (const el of document.querySelectorAll('input, textarea')) { const v = fix(el.value || ''); if (v !== el.value) el.value = v; }
  for (const el of document.querySelectorAll('[title],[aria-label]')) {
    for (const a of ['title', 'aria-label']) { const v = el.getAttribute(a); if (v && fix(v) !== v) el.setAttribute(a, fix(v)); }
  }
}

class NotSignedIn extends Error {}

// Waits for the app's own frame (Forge serves app screens from *.atlassian-dev.net), or for a sign-in page.
async function appFrame(page, ms = 45000) {
  for (const end = Date.now() + ms; Date.now() < end; await page.waitForTimeout(1000)) {
    if (/id\.atlassian\.com|\/login/.test(page.url())) return 'login';
    if (page.frames().some((f) => /atlassian-dev\.net/.test(f.url()))) return 'ok';
  }
  return 'timeout';
}

async function settle(page) {
  const state = await appFrame(page);
  if (state === 'login') throw new NotSignedIn('The agent browser is not signed in to the demo site (BLOCKERS.md row 0).');
  if (state === 'timeout') throw new Error('the app did not appear within 45 s. Is the browser signed in with access to the demo site? (BLOCKERS.md row 0)');
  await page.waitForTimeout(5000); // let the app load its data
  for (const f of page.frames()) await f.evaluate(mask, { names, site }).catch(() => {});
}

// If the agent browser is open, its profile is locked: work from a copy (APFS clone, so it is quick) and leave it alone.
const launch = (dir) => chromium.launchPersistentContext(dir, { channel: 'chrome', headless: true, viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2 });
let copy = null;
let context;
try {
  context = await launch(profile);
} catch (e) {
  if (!/ProcessSingleton|SingletonLock/.test(String(e.message))) throw e;
  copy = fs.mkdtempSync(path.join(os.tmpdir(), 'mcl-profile-'));
  execFileSync('cp', ['-cR', `${profile}/.`, copy]);
  for (const f of fs.readdirSync(copy)) if (f.startsWith('Singleton')) fs.rmSync(path.join(copy, f), { force: true });
  context = await launch(copy);
}
let failed = 0;
try {
  const page = context.pages()[0] || await context.newPage();
  const shoot = async (name, go) => {
    try {
      await go();
      await settle(page);
      const file = path.join(SHOTS, `live-${name}.png`);
      await page.screenshot({ path: file, fullPage: true });
      console.log(`✔ ${path.relative(ROOT, file)}`);
    } catch (e) {
      if (e instanceof NotSignedIn) throw e;
      failed += 1;
      console.log(`✘ ${name}: ${String(e.message).split('\n')[0].split(site).join('<site>')}`); }
  };
  await shoot('settings', () => page.goto(`https://${site}/jira/settings/apps/${APP_ID}/${ENV_ID}`));
  await shoot('machines', async () => {
    await page.goto(`https://${site}/jira/servicedesk/projects/${key}`);
    await page.getByRole('link', { name: 'Machines' }).first().click({ timeout: 20000 });
  });
  for (const issue of issues) await shoot(`record-${issue}`, () => page.goto(`https://${site}/browse/${issue}`));
} catch (e) {
  if (!(e instanceof NotSignedIn)) throw e;
  console.error(e.message);
  failed = -1;
} finally {
  await context.close();
  if (copy) fs.rmSync(copy, { recursive: true, force: true });
}
process.exitCode = failed < 0 ? 2 : failed ? 1 : 0;
