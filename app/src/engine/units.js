// Formatting helpers: robot files store SI units and radians; people read mm/s, degrees and plain words.
export const JOINTS = ['Base', 'Shoulder', 'Elbow', 'Wrist 1', 'Wrist 2', 'Wrist 3'];

export const num = (v) => {
  const n = Number(String(v).trim());
  return Number.isFinite(n) ? n : null;
};

export const list = (v) =>
  String(v ?? '')
    .replace(/[[\]]/g, '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);

export const numList = (v) => list(v).map(num);

const trim = (n, digits) => {
  const s = n.toFixed(digits);
  return s.includes('.') ? s.replace(/\.?0+$/, '') : s;
};

export function fmtNumber(n, digits = 3) {
  if (n === null || n === undefined || Number.isNaN(n)) return String(n);
  return trim(n, digits);
}

export const deg = (rad) => (rad * 180) / Math.PI;

export function fmtUnit(value, unit) {
  const n = num(value);
  if (n === null) return String(value);
  switch (unit) {
    case 'm/s': return `${fmtNumber(n, 3)} m/s`;
    case 'mm/s': return `${fmtNumber(n * 1000, 0)} mm/s`;
    case 'mm/s2': return `${fmtNumber(n * 1000, 0)} mm/s²`;
    case 'deg/s': return `${fmtNumber(deg(n), 0)} °/s`;
    case 'deg/s2': return `${fmtNumber(deg(n), 0)} °/s²`;
    case 'deg': return `${fmtNumber(deg(n), 1)}°`;
    case 'mm': return `${fmtNumber(n * 1000, 1)} mm`;
    case 'm': return `${fmtNumber(n, 3)} m`;
    case 'N': return `${fmtNumber(n, 1)} N`;
    case 'W': return `${fmtNumber(n, 1)} W`;
    case 's': return `${fmtNumber(n, 3)} s`;
    case 'kg': return `${fmtNumber(n, 3)} kg`;
    case 'kgm/s': return `${fmtNumber(n, 2)} kg·m/s`;
    default: return fmtNumber(n, 4);
  }
}

// "maxTcpSpeed" -> "max tcp speed" (fallback label for keys without a curated label)
export function words(key) {
  return String(key)
    .replace(/_/g, ' ')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .toLowerCase()
    .replace(/^./, (c) => c.toUpperCase());
}

export const sameNumbers = (a, b, tol = 1e-6) =>
  a.length === b.length && a.every((x, i) => x !== null && b[i] !== null && Math.abs(x - b[i]) <= tol);

export const pose = (v) => numList(v).map((n) => fmtNumber(n * 1000, 1));
