// Dev tool: writes the sample cell's backups as zip files, for testing the backup address with curl.
// Usage: node tools/sample-zip.mjs <out-dir>
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { ROBOT_A_SIGNED, ROBOT_B_SIGNED, STEPS, zip } from '../src/sample-story.js';

const out = process.argv[2] || '.';
mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'robot-a-signed-off.zip'), zip(ROBOT_A_SIGNED));
writeFileSync(join(out, 'robot-b-signed-off.zip'), zip(ROBOT_B_SIGNED));
STEPS.forEach((s, i) => writeFileSync(join(out, `step-${i + 1}-${s.machine}.zip`), zip(s.files)));
console.log(`Wrote ${2 + STEPS.length} zip files to ${out}`);
