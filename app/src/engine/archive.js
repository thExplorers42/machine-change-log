// Turns an upload (zip, tar, tar.gz, a single gzip or plain file) into a list of files.
import { gunzipSync as zlibGunzip } from 'node:zlib';
import { unzipSync, strFromU8 } from 'fflate';

export const LIMITS = { maxUploadBytes: 3 * 1024 * 1024, maxUnpackedBytes: 40 * 1024 * 1024, maxFiles: 3000 };

// Gzip is read with Node's zlib, capped at the unpacked limit. fflate's gunzip trusts the size stored in the last
// 4 bytes: tar on macOS pads its output with zeros when it writes to a pipe (tar -czf - … | base64 | curl), that
// size then reads as 0, and fflate silently returns nothing.
export function gunzip(bytes) {
  try {
    return new Uint8Array(zlibGunzip(bytes, { maxOutputLength: LIMITS.maxUnpackedBytes }));
  } catch (e) {
    if (e?.code === 'ERR_BUFFER_TOO_LARGE' || e instanceof RangeError) throw new Error('The archive unpacks to more than 40 MB.');
    throw e;
  }
}

export const isGzip = (b) => b.length > 2 && b[0] === 0x1f && b[1] === 0x8b;
export const isZip = (b) => b.length > 3 && b[0] === 0x50 && b[1] === 0x4b && (b[2] === 3 || b[2] === 5);
const isTar = (b) => b.length > 262 && strFromU8(b.subarray(257, 262)) === 'ustar';

const cstr = (b, start, len) => {
  const s = b.subarray(start, start + len);
  const end = s.indexOf(0);
  return strFromU8(end >= 0 ? s.subarray(0, end) : s);
};

function untar(buf) {
  const files = [];
  let off = 0;
  let longName = null;
  let paxPath = null;
  while (off + 512 <= buf.length) {
    const h = buf.subarray(off, off + 512);
    if (h.every((x) => x === 0)) break;
    const size = parseInt(cstr(h, 124, 12).trim() || '0', 8) || 0;
    const type = String.fromCharCode(h[156] || 48);
    const prefix = cstr(h, 345, 155);
    let name = cstr(h, 0, 100);
    if (prefix) name = `${prefix}/${name}`;
    off += 512;
    const data = buf.subarray(off, off + size);
    off += Math.ceil(size / 512) * 512;
    if (type === 'L') { longName = cstr(data, 0, data.length); continue; }
    if (type === 'x') {
      const m = /\d+ path=([^\n]*)\n/.exec(strFromU8(data));
      paxPath = m ? m[1] : null;
      continue;
    }
    if (type === 'g') continue;
    const path = paxPath || longName || name;
    paxPath = null; longName = null;
    if (type === '0' || type === '\0' || type === '7') files.push({ path, bytes: data });
  }
  return files;
}

const junk = (p) => /(^|\/)(__MACOSX|\.DS_Store|\._[^/]*)(\/|$)/.test(p) || p.endsWith('/');

export function unpackUpload(bytes, fileName = 'upload') {
  if (!bytes || bytes.length === 0) throw new Error('The upload is empty.');
  if (bytes.length > LIMITS.maxUploadBytes) throw new Error(`The upload is larger than ${LIMITS.maxUploadBytes / 1024 / 1024} MB.`);
  let files;
  if (isZip(bytes)) {
    let total = 0;
    const out = unzipSync(bytes, {
      filter: (f) => {
        total += f.originalSize;
        if (total > LIMITS.maxUnpackedBytes) throw new Error('The archive unpacks to more than 40 MB.');
        return !junk(f.name);
      },
    });
    files = Object.entries(out).map(([path, b]) => ({ path, bytes: b }));
  } else if (isGzip(bytes)) {
    const inner = gunzip(bytes);
    files = isTar(inner) ? untar(inner) : [{ path: fileName, bytes }];
  } else if (isTar(bytes)) {
    files = untar(bytes);
  } else {
    files = [{ path: fileName, bytes }];
  }
  files = files.filter((f) => !junk(f.path));
  if (files.length > LIMITS.maxFiles) throw new Error(`The archive has more than ${LIMITS.maxFiles} files.`);
  if (files.length === 0) throw new Error('The archive has no files.');
  return stripCommonDir(files);
}

function stripCommonDir(files) {
  const parts = files.map((f) => f.path.replace(/^\.\//, '').split('/'));
  let common = 0;
  if (files.length > 1) {
    for (;;) {
      const seg = parts[0][common];
      if (parts.every((p) => p.length > common + 1 && p[common] === seg)) common += 1;
      else break;
    }
  } else {
    common = parts[0].length - 1;
  }
  return files.map((f, i) => ({ path: parts[i].slice(common).join('/'), bytes: f.bytes }));
}

// UR program and installation files are gzip-compressed XML; plain XML is accepted too.
export function fileText(bytes) {
  const raw = isGzip(bytes) ? gunzip(bytes) : bytes;
  return strFromU8(raw);
}
