// Dev tool: compares every consecutive saved version of the real O2AC programs and installation pairs.
import { readFileSync, readdirSync } from 'node:fs';
import { join, basename } from 'node:path';
import { buildSnapshot } from '../src/engine/snapshot.js';
import { compareSnapshots } from '../src/engine/compare.js';

const ROOT = new URL('../../data/sources/o2ac/', import.meta.url).pathname;
const snap = (name, path) => buildSnapshot([{ path: name, bytes: readFileSync(path) }]);
const tally = {};
let pairs = 0;
const show = process.argv[2];
for (const robot of ['a_bot', 'b_bot']) {
  const dir = join(ROOT, robot);
  const files = readdirSync(dir);
  const fams = [...new Set(files.filter((f) => /\.(urp|old\d+)$/.test(f)).map((f) => f.replace(/\.(urp|old\d+)$/, '')))];
  for (const fam of fams) {
    const versions = files.filter((f) => f.startsWith(`${fam}.old`)).sort((x, y) => Number(y.split('.old')[1]) - Number(x.split('.old')[1]));
    if (files.includes(`${fam}.urp`)) versions.push(`${fam}.urp`);
    for (let i = 1; i < versions.length; i += 1) {
      const a = snap(`${fam}.urp`, join(dir, versions[i - 1]));
      const b = snap(`${fam}.urp`, join(dir, versions[i]));
      const all = { ...a.models, ...b.models };
      const ch = compareSnapshots(a, b, (h) => all[h]);
      pairs += 1;
      for (const c of ch) tally[c.rule] = (tally[c.rule] || 0) + 1;
      if (show && `${robot}/${fam}`.includes(show)) {
        console.log(`\n== ${robot}/${versions[i - 1]} -> ${versions[i]}: ${ch.length} changes`);
        for (const c of ch.slice(0, 14)) console.log(`  [${c.category}] ${c.label}: ${c.before} -> ${c.after}`);
      }
    }
  }
}
console.log(`\n${pairs} version pairs compared`, tally);
const inst = [['b_bot/default.installation', 'b_bot/free_default.installation'], ['a_bot/wrs2020.10.installation', 'a_bot/free_default.installation'],
  ['b_bot/wrs2020.10.installation', 'b_bot/default.installation']];
for (const [x, y] of inst) {
  const a = snap('default.installation', join(ROOT, x)); const b = snap('default.installation', join(ROOT, y));
  const all = { ...a.models, ...b.models };
  const ch = compareSnapshots(a, b, (h) => all[h]);
  console.log(`\n== ${x} -> ${y}: ${ch.length} changes`);
  for (const c of ch) console.log(`  [${c.category}] ${c.label}: ${c.before} -> ${c.after}`);
}
