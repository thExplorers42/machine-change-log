// Builds a comparable snapshot from the files of one backup.
import { createHash } from 'node:crypto';
import { fileText } from './archive.js';
import { parseInstallation } from './ur/installation.js';
import { parseProgram } from './ur/program.js';

export const PREVIOUS_VERSION = /\.old\d+$/i;

export function fileKind(path) {
  const p = path.toLowerCase();
  if (PREVIOUS_VERSION.test(p)) return 'previous-version';
  if (p.endsWith('.installation')) return 'installation';
  if (p.endsWith('.urp')) return 'program';
  return 'other';
}

export const sha256 = (data) => createHash('sha256').update(data).digest('hex');

/**
 * entries: [{ path, bytes }]. Returns { files: {path: {hash, kind, size}}, models: {hash: model}, raw: {hash: bytes},
 * serial, serials, software, problems, skipped }.
 * Programs and installations are hashed on their XML text, so re-compressing the same content does not count as a change.
 */
export function buildSnapshot(entries) {
  const files = {};
  const models = {};
  const raw = {};
  const problems = [];
  let skipped = 0;
  const serialCount = new Map();
  const versions = [];
  for (const e of entries) {
    const kind = fileKind(e.path);
    if (kind === 'previous-version') { skipped += 1; continue; }
    let model = null;
    let text = null;
    if (kind === 'installation' || kind === 'program') {
      try {
        text = fileText(e.bytes);
        model = kind === 'installation' ? parseInstallation(text, e.path) : parseProgram(text, e.path);
      } catch (err) {
        problems.push({ file: e.path, message: err.message });
        continue;
      }
    }
    const hash = sha256(text ?? e.bytes);
    files[e.path] = { hash, kind, size: e.bytes.length };
    if (model) models[hash] = model;
    raw[hash] = e.bytes;
    if (model?.serial) serialCount.set(model.serial, (serialCount.get(model.serial) || 0) + 1);
    if (model?.lastSavedIn) versions.push(model.lastSavedIn);
  }
  const serials = [...serialCount.entries()].sort((x, y) => y[1] - x[1]).map(([s]) => s);
  const software = versions.sort(compareVersions).at(-1) || null;
  return { files, models, raw, serial: serials[0] || null, serials, software, problems, skipped };
}

export function compareVersions(a, b) {
  const pa = String(a).split('.').map(Number); const pb = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i += 1) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d) return d;
  }
  return 0;
}
