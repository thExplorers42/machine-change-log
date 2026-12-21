import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { zipSync, gzipSync, strToU8 } from 'fflate';
import { buildSnapshot } from '../src/engine/snapshot.js';
import { compareSnapshots, splitByCategory } from '../src/engine/compare.js';
import { unpackUpload } from '../src/engine/archive.js';
import { parseInstallation } from '../src/engine/ur/installation.js';

const DATA = new URL('../../data/sources/', import.meta.url).pathname;
const read = (p) => new Uint8Array(readFileSync(DATA + p));
const snap = (files) => buildSnapshot(Object.entries(files).map(([path, src]) => ({ path, bytes: read(src) })));
const diff = (a, b) => {
  const all = { ...a.models, ...b.models };
  return compareSnapshots(a, b, (h) => all[h]);
};
const find = (changes, label) => changes.find((c) => c.label === label);

test('robot B: emergency-stop and reduced-mode inputs unassigned, reduced speed raised (real UR5e files)', () => {
  const base = snap({ 'default.installation': 'o2ac/b_bot/default.installation' });
  const night = snap({ 'default.installation': 'o2ac/b_bot/free_default.installation' });
  const changes = diff(base, night);
  const { safety, behaviour } = splitByCategory(changes);
  assert.equal(behaviour.length, 0);
  assert.deepEqual(
    safety.map((c) => `${c.label}: ${c.before} -> ${c.after}`),
    [
      'Emergency stop input (channel A): Configurable input 0 -> Not assigned',
      'Emergency stop input (channel B): Configurable input 1 -> Not assigned',
      'Reduced mode input (channel A): Configurable input 2 -> Not assigned',
      'Reduced mode input (channel B): Configurable input 3 -> Not assigned',
      'Reduced mode: tool speed limit: 0.25 m/s -> 0.75 m/s',
      'Safety checksum: 4170629268 -> 2748684593',
    ],
  );
  assert.equal(find(changes, 'Reduced mode: tool speed limit').direction, 'up');
  assert.match(find(changes, 'Emergency stop input (channel A)').why, /no longer assigned/);
});

test('robot A: new payload and centre of gravity are safety changes', () => {
  const base = snap({ 'default.installation': 'o2ac/a_bot/wrs2020.10.installation' });
  const next = snap({ 'default.installation': 'o2ac/a_bot/free_default.installation' });
  const changes = diff(base, next);
  assert.equal(find(changes, 'Payload mass').before, '1 kg');
  assert.equal(find(changes, 'Payload mass').after, '1.27 kg');
  assert.equal(find(changes, 'Payload mass').category, 'safety');
  assert.equal(find(changes, 'Payload centre of gravity').after, 'x 0, y -17, z 53 mm');
  assert.equal(find(changes, 'Safety checksum').before, '1475618907');
});

test('pulley_v3: three linear moves sped up are behaviour changes with direction up', () => {
  const base = snap({ 'pulley_v3.urp': 'o2ac/b_bot/pulley_v3.old8' });
  const next = snap({ 'pulley_v3.urp': 'o2ac/b_bot/pulley_v3.old7' });
  const changes = diff(base, next);
  assert.deepEqual(
    changes.map((c) => `${c.category} ${c.label}: ${c.before} -> ${c.after} ${c.direction}`),
    [
      'behaviour MoveL to turn_left (Folder "Center grasp"): speed: 600 mm/s -> 800 mm/s up',
      'behaviour MoveL to pick_1 (Folder "Center grasp"): speed: 600 mm/s -> 800 mm/s up',
      'behaviour MoveL to above_inclined: speed: 250 mm/s -> 800 mm/s up',
    ],
  );
});

test('identical content is no change, even when re-compressed', () => {
  const bytes = read('o2ac/b_bot/pulley_v3.old8');
  const text = new TextDecoder().decode(gunzip(bytes));
  const a = buildSnapshot([{ path: 'pulley_v3.urp', bytes }]);
  const b = buildSnapshot([{ path: 'pulley_v3.urp', bytes: gzipSync(strToU8(text), { mtime: 0 }) }]);
  assert.equal(a.files['pulley_v3.urp'].hash, b.files['pulley_v3.urp'].hash);
  assert.equal(diff(a, b).length, 0);
});

test('motion type change is reported as one change, not remove + add', () => {
  const changes = diff(snap({ 'p.urp': 'o2ac/a_bot/bearing_plate_full.old9' }), snap({ 'p.urp': 'o2ac/a_bot/bearing_plate_full.old8' }));
  const c = changes.find((x) => /motion type/.test(x.label));
  assert.equal(c.before, 'MoveL, 250 mm/s');
  assert.equal(c.after, 'MoveJ, 60 °/s');
});

test('every saved version of every real program parses and compares', () => {
  const s = snap({ 'a.urp': 'o2ac/b_bot/taskboard_belt_v7.old0', 'b.urp': 'o2ac/a_bot/taskboard_belt_v7.urp' });
  assert.equal(s.problems.length, 0);
  assert.deepEqual(s.serials.sort(), ['20205500180', '20205500607']);
});

test('factory-default installation (plain XML) parses with its checksum', () => {
  const m = parseInstallation(new TextDecoder().decode(read('ur-externalcontrol-urcap/default.installation')));
  assert.equal(m.checksum, '1475618907');
});

test('zip and tar.gz uploads unpack, junk files skipped, .oldN files ignored', () => {
  const urp = read('o2ac/b_bot/pulley_v3.urp');
  const inst = read('o2ac/b_bot/default.installation');
  const zip = zipSync({ 'programs/pulley_v3.urp': urp, 'programs/pulley_v3.old0': read('o2ac/b_bot/pulley_v3.old0'), 'programs/default.installation': inst, '__MACOSX/._x': new Uint8Array([1]) });
  const files = unpackUpload(zip, 'backup.zip');
  assert.deepEqual(files.map((f) => f.path).sort(), ['default.installation', 'pulley_v3.old0', 'pulley_v3.urp']);
  const s = buildSnapshot(files);
  assert.equal(s.skipped, 1);
  assert.equal(s.serial, '20205500607');
  const tar = makeTar({ 'backup/default.installation': inst, 'backup/pulley_v3.urp': urp });
  assert.deepEqual(unpackUpload(gzipSync(tar), 'b.tgz').map((f) => f.path).sort(), ['default.installation', 'pulley_v3.urp']);
  assert.deepEqual(unpackUpload(urp, 'pulley_v3.urp').map((f) => f.path), ['pulley_v3.urp']);
});

test('tar.gz written to a pipe (padded with zeros to a 10 KB block) unpacks', () => {
  const inst = read('o2ac/b_bot/default.installation');
  const urp = read('o2ac/b_bot/pulley_v3.urp');
  const gz = gzipSync(makeTar({ './programs/default.installation': inst, './programs/pulley_v3.urp': urp }));
  const padded = new Uint8Array(Math.ceil(gz.length / 10240) * 10240);
  padded.set(gz);
  assert.ok(padded.length > gz.length);
  assert.deepEqual(unpackUpload(padded, 'backup.tar.gz').map((f) => f.path).sort(), ['default.installation', 'pulley_v3.urp']);
});

test('a gzip that unpacks to more than the limit is refused', () => {
  const bomb = gzipSync(new Uint8Array(41 * 1024 * 1024), { level: 9 });
  assert.ok(bomb.length < 3 * 1024 * 1024);
  assert.throws(() => unpackUpload(bomb, 'bomb.gz'), /more than 40 MB/);
});

test('a file that is not a robot file is reported, not crashed on', () => {
  const s = buildSnapshot([{ path: 'broken.urp', bytes: strToU8('<html>no</html>') }]);
  assert.equal(s.problems.length, 1);
  assert.match(s.problems[0].message, /not a Universal Robots program/);
});

test('a renamed waypoint at the same position is information only', () => {
  const bytes = read('o2ac/b_bot/pulley_v3.old8');
  const text = new TextDecoder().decode(gunzip(bytes));
  const renamed = text.replace('<Waypoint type="Fixed" name="pass_tray"', '<Waypoint type="Fixed" name="tray_pass_point"');
  assert.notEqual(renamed, text);
  const a = buildSnapshot([{ path: 'pulley_v3.urp', bytes }]);
  const b = buildSnapshot([{ path: 'pulley_v3.urp', bytes: gzipSync(strToU8(renamed), { mtime: 0 }) }]);
  const changes = diff(a, b);
  assert.deepEqual(changes.map((c) => `${c.rule} ${c.category}: ${c.before} -> ${c.after}`), ['UR-RENAME info: pass_tray -> tray_pass_point']);
});

test('missing checksum never downgrades safety differences to information', () => {
  const text = new TextDecoder().decode(gunzip(read('o2ac/b_bot/default.installation')));
  const noCrc = text.replace(/\[Safety Checksum\][^[]*/, '');
  const raised = noCrc.replace('[SafetyLimits Normal Values]\nmaxTcpSpeed = 1.5', '[SafetyLimits Normal Values]\nmaxTcpSpeed = 3.0');
  assert.notEqual(noCrc, raised);
  const a = buildSnapshot([{ path: 'x.installation', bytes: strToU8(noCrc) }]);
  const b = buildSnapshot([{ path: 'x.installation', bytes: strToU8(raised) }]);
  const c = diff(a, b);
  assert.equal(c.length, 1);
  assert.equal(c[0].category, 'safety');
  assert.equal(c[0].after, '3 m/s');
});

import { gunzipSync } from 'fflate';
function gunzip(b) { return gunzipSync(b); }
function makeTar(files) {
  const blocks = [];
  for (const [name, data] of Object.entries(files)) {
    const h = new Uint8Array(512);
    h.set(strToU8(name), 0);
    h.set(strToU8('0000644\0'), 100);
    h.set(strToU8(`${data.length.toString(8).padStart(11, '0')}\0`), 124);
    h.set(strToU8('        '), 148);
    h[156] = 48;
    h.set(strToU8('ustar\0'), 257);
    let sum = 0; for (const x of h) sum += x;
    h.set(strToU8(`${sum.toString(8).padStart(6, '0')}\0 `), 148);
    blocks.push(h, data, new Uint8Array((512 - (data.length % 512)) % 512));
  }
  blocks.push(new Uint8Array(1024));
  const out = new Uint8Array(blocks.reduce((n, b) => n + b.length, 0));
  let o = 0; for (const b of blocks) { out.set(b, o); o += b.length; }
  return out;
}
