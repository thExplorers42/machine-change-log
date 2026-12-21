// Compares two snapshots of a machine and returns classified changes.
import { RULES, CATEGORY } from './rules.js';
import { num, numList, list, fmtUnit, fmtNumber, deg, words, JOINTS, sameNumbers } from './units.js';

const ORDER = ['UR-SAFETY-IO', 'UR-SAFETY-LIMITS', 'UR-SAFETY-JOINTS', 'UR-SAFETY-PLANES', 'UR-SAFETY-TOOL', 'UR-PAYLOAD', 'UR-TCP',
  'UR-SAFE-HOME', 'UR-SAFETY-OTHER', 'UR-SOFTWARE', 'UR-SAFETY-CHECKSUM', 'UR-MOTION-SPEED', 'UR-WAYPOINT-MOVED',
  'UR-MOTION-STRUCTURE', 'UR-PROGRAM-LOGIC', 'UR-PROGRAM-FILE', 'UR-FEATURES', 'UR-STARTUP', 'UR-INSTALLATION-FILE',
  'UR-RENAME', 'UR-NAMES-COMMENTS', 'UR-FORMAT', 'FILE-CHANGED'];

function change(ruleId, file, fields) {
  const r = RULES[ruleId];
  const c = { rule: ruleId, category: r.category, area: r.title, file, ...fields };
  c.id = `${file}|${fields.key || fields.label}`;
  if (!c.why) c.why = r.why;
  return c;
}

const sortChanges = (changes) =>
  changes.sort((a, b) => ORDER.indexOf(a.rule) - ORDER.indexOf(b.rule) || (b.direction === 'up') - (a.direction === 'up'));

// ---------- installation ----------

const LIMITS = {
  maxTcpSpeed: ['tool speed limit', 'm/s'], maxForce: ['tool force limit', 'N'], maxElbowSpeed: ['elbow speed limit', 'm/s'],
  maxElbowForce: ['elbow force limit', 'N'], maxStoppingDistance: ['stopping distance limit', 'm'],
  maxStoppingTime: ['stopping time limit', 's'], maxPower: ['power limit', 'W'], maxMomentum: ['momentum limit', 'kgm/s'],
};
const IO_LABELS = {
  emergencyStop: 'Emergency stop input', reducedMode: 'Reduced mode', safeguardStopReset: 'Safeguard stop reset input',
  safeguardStop: 'Safeguard stop input', threePositionEnabling: '3-position enabling device input', operationalMode: 'Operational mode input',
  automaticModeSafeguardStop: 'Automatic mode safeguard stop input', automaticModeSafeguardStopReset: 'Automatic mode safeguard stop reset input',
  freedriveOnRobot: 'Freedrive input', systemEmergencyStop: 'System emergency stop output', robotMoving: 'Robot moving output',
  robotNotStopping: 'Robot not stopping output', notReducedMode: 'Not reduced mode output', safeHome: 'Safe home output',
};
const OTHER_LABELS = {
  useTP3PE: '3-position enabling device on teach pendant', allowManualHighSpeed: 'Manual high speed allowed',
  safeHomePosition: 'Safe home position (safety function)', teach_pendant: 'Teach pendant attached', euromap67: 'Euromap 67 interface',
  withPositionLimits: 'Joint position limits enabled', verified: 'Safety setup verified', toolSpheres: 'Tool position spheres',
  toolSphereNames: 'Tool sphere names', toolDirectionInclination: 'Tool direction inclination', toolDirectionAzimuth: 'Tool direction azimuth',
  tcpOrientationVector: 'Tool orientation vector', maximumTcpOrientationDeviation: 'Tool orientation deviation limit', mode: 'Mode',
};

function ioValue(v, isOutput) {
  const n = num(v);
  if (n === 255) return 'Not assigned';
  if (n !== null && n >= 0 && n < 255) return `${isOutput ? 'Configurable output' : 'Configurable input'} ${n}`;
  return String(v);
}

const MODE = (v) => words(String(v).toLowerCase());
const yesNo = (v) => (['1', 'true'].includes(String(v).toLowerCase()) ? 'Yes' : ['0', 'false'].includes(String(v).toLowerCase()) ? 'No' : String(v));

function safetyKeyChanges(section, key, before, after, file) {
  const base = { file, key: `[${section}] ${key}`, beforeRaw: before, afterRaw: after };
  const limitMode = /Normal/.test(section) ? 'Normal mode' : /Reduced/.test(section) ? 'Reduced mode' : '';
  const dir = (a, b) => (num(b) > num(a) ? 'up' : num(b) < num(a) ? 'down' : undefined);

  if (/^SafetyLimits (Normal|Reduced) Values$/.test(section) && LIMITS[key]) {
    const [label, unit] = LIMITS[key];
    const direction = dir(before, after);
    return [change('UR-SAFETY-LIMITS', file, { ...base, label: `${limitMode}: ${label}`, before: fmtUnit(before, unit), after: fmtUnit(after, unit), direction,
      why: `${RULES['UR-SAFETY-LIMITS'].why} ${direction === 'up' ? 'The new limit is less restrictive.' : direction === 'down' ? 'The new limit is more restrictive.' : ''}`.trim() })];
  }
  if (/^SafetyLimits (Normal|Reduced) Joints$/.test(section)) {
    const a = numList(before); const b = numList(after);
    const unit = /Speed/.test(key) ? 'deg/s' : /Revolutions/.test(key) ? '' : 'deg';
    const what = key === 'maxJointSpeed' ? 'joint speed limit' : key === 'minJointPosition' ? 'joint position lower limit'
      : key === 'maxJointPosition' ? 'joint position upper limit' : words(key).toLowerCase();
    const out = [];
    for (let i = 0; i < Math.max(a.length, b.length); i += 1) {
      if (a[i] !== undefined && b[i] !== undefined && Math.abs(a[i] - b[i]) < 1e-9) continue;
      const f = (x) => (x === undefined ? 'missing' : unit ? fmtUnit(x, unit) : `${x} turns`);
      out.push(change('UR-SAFETY-JOINTS', file, { ...base, key: `${base.key}[${i}]`, label: `${limitMode}: ${JOINTS[i] || `Joint ${i + 1}`} ${what}`,
        before: f(a[i]), after: f(b[i]), direction: dir(a[i], b[i]) }));
    }
    return out;
  }
  if (/^SafetyLimits BoundaryPlane\d+$/.test(section)) {
    const n = Number(section.replace(/\D/g, ''));
    const label = `Safety plane ${n + 1}: ${key === 'mode' ? 'mode' : key === 'elbowRestricted' ? 'restricts elbow' : words(key).toLowerCase()}`;
    const fmt = (v) => (key === 'mode' ? MODE(v) : key === 'elbowRestricted' ? yesNo(v) : ['displacement', 'distanceToOrigin'].includes(key) ? fmtUnit(v, 'mm') : v);
    return [change('UR-SAFETY-PLANES', file, { ...base, label, before: fmt(before), after: fmt(after) })];
  }
  if (section === 'SafetyLimits ToolOrientation' || section === 'WorkpieceConfiguration') {
    const fmt = (v) => (/Deviation|Inclination|Azimuth/.test(key) ? fmtUnit(v, 'deg') : key === 'mode' ? MODE(v) : v);
    return [change('UR-SAFETY-TOOL', file, { ...base, label: OTHER_LABELS[key] || words(key), before: fmt(before), after: fmt(after) })];
  }
  if (/^SafetyIOConfiguration (Inputs|Outputs)$/.test(section)) {
    const isOutput = section.endsWith('Outputs');
    const ossd = /^configOut(\d)and(\d)_OSSD$/.exec(key);
    if (ossd) {
      return [change('UR-SAFETY-IO', file, { ...base, label: `OSSD pulses on configurable outputs ${ossd[1]} and ${ossd[2]}`, before: yesNo(before), after: yesNo(after) })];
    }
    const m = /^(.*?)(Input|Output)?([AB])$/.exec(key);
    const stem = m ? m[1] : key;
    let label = IO_LABELS[stem] || words(stem);
    if (stem === 'reducedMode') label = isOutput ? 'Reduced mode output' : 'Reduced mode input';
    const channel = m ? ` (channel ${m[3]})` : '';
    const lost = num(after) === 255 && num(before) !== 255;
    const gained = num(before) === 255 && num(after) !== 255;
    let why;
    if (!isOutput && lost) why = 'This safety input is no longer assigned. A safety device wired to it no longer acts on the robot.';
    else if (!isOutput && gained) why = 'This safety input is now assigned. The device wired to it must be connected and its function tested before production.';
    else if (!isOutput) why = 'This safety function now listens to a different input. Check the wiring matches.';
    return [change('UR-SAFETY-IO', file, { ...base, label: `${label}${channel}`, before: ioValue(before, isOutput), after: ioValue(after, isOutput),
      direction: lost ? 'up' : gained ? 'down' : undefined, why })];
  }
  const label = OTHER_LABELS[key] || `${section}: ${words(key)}`;
  const fmt = (v) => (key === 'safeHomePosition' ? numList(v).map((x) => (x === -1 ? 'not set' : fmtUnit(x, 'deg'))).join(', ') : ['0', '1'].includes(String(v)) ? yesNo(v) : v);
  return [change('UR-SAFETY-OTHER', file, { ...base, label, before: fmt(before), after: fmt(after) })];
}

const close = (a, b, tol = 1e-6) => {
  const x = numList(a); const y = numList(b);
  if (x.length !== y.length || x.length === 0) return String(a).trim() === String(b).trim();
  return sameNumbers(x, y, tol);
};
const mmPose = (v) => {
  const p = numList(v);
  if (p.length < 3) return v || 'none';
  return `x ${fmtNumber(p[0] * 1000, 1)}, y ${fmtNumber(p[1] * 1000, 1)}, z ${fmtNumber(p[2] * 1000, 1)} mm${p.length >= 6 && p.slice(3).some((r) => Math.abs(r) > 1e-9) ? ` (rotation ${p.slice(3).map((r) => fmtNumber(r, 3)).join(', ')})` : ''}`;
};
const mmPoint = (v) => {
  const p = numList(v);
  return p.length >= 3 ? `x ${fmtNumber(p[0] * 1000, 1)}, y ${fmtNumber(p[1] * 1000, 1)}, z ${fmtNumber(p[2] * 1000, 1)} mm` : v || 'none';
};

export function compareInstallations(a, b, file) {
  const out = [];
  const checksumChanged = (a.checksum || '') !== (b.checksum || '');
  // Only a known, identical checksum proves the safety configuration is unchanged.
  const sameChecksum = Boolean(a.checksum) && a.checksum === b.checksum;
  if (checksumChanged) {
    out.push(change('UR-SAFETY-CHECKSUM', file, { key: '[Safety Checksum] crc', label: 'Safety checksum', before: a.checksum || 'none', after: b.checksum || 'none' }));
  }
  const sections = new Set([...Object.keys(a.safety), ...Object.keys(b.safety)]);
  for (const section of sections) {
    if (section === 'Safety Checksum') continue;
    const sa = a.safety[section] || {}; const sb = b.safety[section] || {};
    for (const key of new Set([...Object.keys(sa), ...Object.keys(sb)])) {
      // A safety I/O key missing from one file means the function is not assigned (255) in that software version.
      const ioSection = section.startsWith('SafetyIOConfiguration');
      const va = sa[key] ?? (ioSection && sb[key] !== undefined ? '255' : undefined);
      const vb = sb[key] ?? (ioSection && sa[key] !== undefined ? '255' : undefined);
      if (va === vb) continue;
      if (va === undefined || vb === undefined || sameChecksum) {
        out.push(change('UR-FORMAT', file, { key: `[${section}] ${key}`, label: `${section}: ${OTHER_LABELS[key] || words(key)}`, before: va ?? 'not in file', after: vb ?? 'not in file',
          why: !sameChecksum ? 'This setting appears in only one of the two files because they were saved by different software versions.' : RULES['UR-FORMAT'].why }));
        continue;
      }
      if (close(va, vb, 1e-9)) continue;
      out.push(...safetyKeyChanges(section, key, va, vb, file));
    }
  }
  // Payload and TCP
  const pa = a.payload || {}; const pb = b.payload || {};
  if (!close(pa.mass ?? '', pb.mass ?? '')) {
    const direction = num(pb.mass) > num(pa.mass) ? 'up' : 'down';
    out.push(change('UR-PAYLOAD', file, { key: 'payload.mass', label: 'Payload mass', before: pa.mass ? fmtUnit(pa.mass, 'kg') : 'not set', after: pb.mass ? fmtUnit(pb.mass, 'kg') : 'not set', direction }));
  }
  if (!close(pa.cog ?? '', pb.cog ?? '')) {
    out.push(change('UR-PAYLOAD', file, { key: 'payload.cog', label: 'Payload centre of gravity', before: mmPoint(pa.cog), after: mmPoint(pb.cog) }));
  }
  if ((a.tcp?.active || '') !== (b.tcp?.active || '')) {
    out.push(change('UR-TCP', file, { key: 'tcp.active', label: 'Active tool centre point', before: a.tcp?.active || 'none', after: b.tcp?.active || 'none' }));
  }
  const ta = a.tcp?.poses || {}; const tb = b.tcp?.poses || {};
  for (const name of new Set([...Object.keys(ta), ...Object.keys(tb)])) {
    if (ta[name] !== undefined && tb[name] !== undefined && close(ta[name], tb[name])) continue;
    out.push(change('UR-TCP', file, { key: `tcp.${name}`, label: `Tool centre point "${name}"${name === b.tcp?.active ? ' (active)' : ''}`,
      before: ta[name] === undefined ? 'not defined' : mmPose(ta[name]), after: tb[name] === undefined ? 'removed' : mmPose(tb[name]) }));
  }
  const ha = a.safeHome || {}; const hb = b.safeHome || {};
  if ((ha.enabled || '') !== (hb.enabled || '') || !close(ha.position || '', hb.position || '')) {
    const f = (h) => (h.enabled === 'true' ? numList(h.position).map((x) => fmtUnit(x, 'deg')).join(', ') : 'disabled');
    out.push(change('UR-SAFE-HOME', file, { key: 'safeHome', label: 'Safe home', before: f(ha), after: f(hb) }));
  }
  if ((a.lastSavedIn || '') !== (b.lastSavedIn || '')) {
    out.push(change('UR-SOFTWARE', file, { key: 'lastSavedIn', label: 'Robot software that saved the installation', before: a.lastSavedIn ? `PolyScope ${a.lastSavedIn}` : 'unknown', after: b.lastSavedIn ? `PolyScope ${b.lastSavedIn}` : 'unknown' }));
  }
  const sa = a.startup || {}; const sb = b.startup || {};
  for (const [k, label] of [['program', 'Program loaded at start-up'], ['autoLoad', 'Load program at start-up'], ['autoPlay', 'Start program at start-up']]) {
    if ((sa[k] || '') !== (sb[k] || '')) out.push(change('UR-STARTUP', file, { key: `startup.${k}`, label, before: sa[k] || 'not set', after: sb[k] || 'not set' }));
  }
  const fa = a.features || {}; const fb = b.features || {};
  for (const name of new Set([...Object.keys(fa), ...Object.keys(fb)])) {
    const x = fa[name]; const y = fb[name];
    if (x && y && close(x.pose, y.pose) && x.type === y.type) continue;
    out.push(change('UR-FEATURES', file, { key: `feature.${name}`, label: `Feature "${name}"`, before: x ? mmPose(x.pose) : 'not defined', after: y ? mmPose(y.pose) : 'removed' }));
  }
  const ia = a.ioNames || {}; const ib = b.ioNames || {};
  const ioNorm = (v) => (list(v).every((x) => x === '' || x === 'NONE') ? '' : String(v));
  for (const k of new Set([...Object.keys(ia), ...Object.keys(ib)])) {
    if (ioNorm(ia[k] || '') === ioNorm(ib[k] || '')) continue;
    out.push(change('UR-NAMES-COMMENTS', file, { key: `io.${k}`, label: words(k), before: ia[k] || 'none', after: ib[k] || 'none' }));
  }
  return sortChanges(out);
}

// ---------- programs ----------

const strongKey = (n) => `${n.depth}|${n.type}|${n.name}|${n.type === 'Move' ? n.attrs.motionType : ''}|${n.attrs.suppressed || ''}`;
const weakKey = (n) => `${n.depth}|${n.type}`;

// Longest common subsequence on keys, after trimming the common prefix and suffix.
function lcsPairs(A, B, key) {
  const pairs = [];
  let start = 0;
  while (start < A.length && start < B.length && key(A[start]) === key(B[start])) { pairs.push([start, start]); start += 1; }
  let endA = A.length - 1; let endB = B.length - 1;
  const tail = [];
  while (endA >= start && endB >= start && key(A[endA]) === key(B[endB])) { tail.push([endA, endB]); endA -= 1; endB -= 1; }
  const n = endA - start + 1; const m = endB - start + 1;
  if (n > 0 && m > 0) {
    if (n * m > 30_000_000) throw new Error('The program is too large to compare.');
    const ka = A.slice(start, endA + 1).map(key); const kb = B.slice(start, endB + 1).map(key);
    const dp = new Uint32Array((n + 1) * (m + 1));
    for (let i = n - 1; i >= 0; i -= 1) {
      for (let j = m - 1; j >= 0; j -= 1) {
        dp[i * (m + 1) + j] = ka[i] === kb[j] ? dp[(i + 1) * (m + 1) + j + 1] + 1 : Math.max(dp[(i + 1) * (m + 1) + j], dp[i * (m + 1) + j + 1]);
      }
    }
    let i = 0; let j = 0;
    while (i < n && j < m) {
      if (ka[i] === kb[j]) { pairs.push([start + i, start + j]); i += 1; j += 1; }
      else if (dp[(i + 1) * (m + 1) + j] >= dp[i * (m + 1) + j + 1]) i += 1;
      else j += 1;
    }
  }
  return pairs.concat(tail.reverse());
}

function alignNodes(A, B) {
  const strong = lcsPairs(A, B, strongKey);
  const pairs = [];
  let lastA = -1; let lastB = -1;
  const fillGap = (endA, endB) => {
    const usedB = new Set();
    for (let i = lastA + 1; i < endA; i += 1) {
      for (let j = lastB + 1; j < endB; j += 1) {
        if (!usedB.has(j) && weakKey(A[i]) === weakKey(B[j])) { pairs.push([i, j]); usedB.add(j); break; }
      }
    }
  };
  for (const [i, j] of strong) { fillGap(i, j); pairs.push([i, j]); lastA = i; lastB = j; }
  fillGap(A.length, B.length);
  return pairs;
}

const where = (n) => (n.path.length ? ` (${n.path.join(' › ')})` : '');

function moveSpeedUnit(motionType, which) {
  const joint = motionType === 'MoveJ';
  if (which === 'speed') return joint ? 'deg/s' : 'mm/s';
  return joint ? 'deg/s2' : 'mm/s2';
}

function compareNodePair(x, y, file, out) {
  const ctx = where(y);
  const key = (k) => `${y.path.join('/')}/${y.label}#${k}`;
  const add = (ruleId, fields) => out.push(change(ruleId, file, { ...fields, key: key(fields.keySuffix || fields.label), node: y.label, path: y.path }));
  if ((x.attrs.suppressed || '') !== (y.attrs.suppressed || '')) {
    add('UR-PROGRAM-LOGIC', { keySuffix: 'suppressed', label: `${y.label}${ctx}: suppressed`, before: x.attrs.suppressed ? 'Suppressed (does not run)' : 'Runs', after: y.attrs.suppressed ? 'Suppressed (does not run)' : 'Runs' });
  }
  if (x.type === 'Move') {
    const mtA = x.attrs.motionType; const mtB = y.attrs.motionType;
    if (mtA !== mtB) {
      add('UR-MOTION-STRUCTURE', { keySuffix: 'motionType', label: `${y.label}${ctx}: motion type`,
        before: `${mtA}, ${fmtUnit(x.attrs.speed, moveSpeedUnit(mtA, 'speed'))}`, after: `${mtB}, ${fmtUnit(y.attrs.speed, moveSpeedUnit(mtB, 'speed'))}` });
    } else {
      for (const which of ['speed', 'acceleration']) {
        if (close(x.attrs[which], y.attrs[which])) continue;
        const unit = moveSpeedUnit(mtB, which);
        const direction = num(y.attrs[which]) > num(x.attrs[which]) ? 'up' : 'down';
        add('UR-MOTION-SPEED', { keySuffix: which, label: `${y.label}${ctx}: ${which}`, before: fmtUnit(x.attrs[which], unit), after: fmtUnit(y.attrs[which], unit), direction,
          why: direction === 'up' ? 'Faster than signed off. Higher speed means longer stopping distances and more energy in a collision.' : 'Slower than signed off. Cycle time changes.' });
      }
    }
    if (!close(x.attrs.blendRadius, y.attrs.blendRadius)) {
      add('UR-MOTION-STRUCTURE', { keySuffix: 'blend', label: `${y.label}${ctx}: blend radius`, before: fmtUnit(x.attrs.blendRadius || 0, 'mm'), after: fmtUnit(y.attrs.blendRadius || 0, 'mm') });
    }
    for (const [k, label] of [['feature', 'feature'], ['tcp', 'tool centre point']]) {
      if ((x.attrs[k] || '') !== (y.attrs[k] || '')) add('UR-MOTION-STRUCTURE', { keySuffix: k, label: `${y.label}${ctx}: ${label}`, before: x.attrs[k] || 'none', after: y.attrs[k] || 'none' });
    }
    return;
  }
  if (x.type === 'Waypoint') {
    const ja = numList(x.attrs.joints); const jb = numList(y.attrs.joints);
    const moved = !sameNumbers(ja, jb, 1e-5) || !close(x.attrs.tcpOffset, y.attrs.tcpOffset, 1e-6) || !close(x.attrs.baseToFeature, y.attrs.baseToFeature, 1e-6);
    const renamed = x.name !== y.name;
    if (moved) {
      let detail = 'position changed';
      if (ja.length === jb.length && ja.length === 6) {
        let worst = 0; let wi = 0;
        ja.forEach((v, i) => { const d = Math.abs(deg(jb[i] - v)); if (d > worst) { worst = d; wi = i; } });
        detail = worst > 0 ? `largest joint change ${fmtNumber(worst, 1)}° (${JOINTS[wi]})` : 'reference frame changed';
      }
      add('UR-WAYPOINT-MOVED', { keySuffix: 'position', label: `Waypoint ${y.name}${renamed ? ` (was ${x.name})` : ''}${ctx}`, before: 'signed-off position', after: detail });
    } else if (renamed) {
      add('UR-RENAME', { keySuffix: 'name', label: `Waypoint renamed${ctx}`, before: x.name, after: y.name });
    }
    if (x.attrs.kind !== y.attrs.kind) add('UR-MOTION-STRUCTURE', { keySuffix: 'kind', label: `Waypoint ${y.name}${ctx}: type`, before: x.attrs.kind, after: y.attrs.kind });
    for (const [k, unit] of [['cartesianSpeed', 'mm/s'], ['cartesianAcceleration', 'mm/s2'], ['jointSpeed', 'deg/s'], ['jointAcceleration', 'deg/s2']]) {
      if (close(x.attrs[k] ?? '', y.attrs[k] ?? '')) continue;
      const direction = num(y.attrs[k]) > num(x.attrs[k]) ? 'up' : 'down';
      add('UR-MOTION-SPEED', { keySuffix: k, label: `Waypoint ${y.name}${ctx}: ${words(k).toLowerCase()}`, before: x.attrs[k] ? fmtUnit(x.attrs[k], unit) : 'uses move setting', after: y.attrs[k] ? fmtUnit(y.attrs[k], unit) : 'uses move setting', direction });
    }
    if (!close(x.attrs.blendRadius ?? '', y.attrs.blendRadius ?? '')) {
      add('UR-MOTION-STRUCTURE', { keySuffix: 'blend', label: `Waypoint ${y.name}${ctx}: blend radius`, before: x.attrs.blendRadius ? fmtUnit(x.attrs.blendRadius, 'mm') : 'none', after: y.attrs.blendRadius ? fmtUnit(y.attrs.blendRadius, 'mm') : 'none' });
    }
    return;
  }
  if (x.name !== y.name && ['Folder', 'SubProgram'].includes(x.type)) {
    add('UR-RENAME', { keySuffix: 'name', label: `${x.type === 'Folder' ? 'Folder' : 'Subprogram'} renamed${ctx}`, before: x.name, after: y.name });
  }
  for (const k of new Set([...Object.keys(x.attrs), ...Object.keys(y.attrs)])) {
    if (k === 'suppressed') continue;
    const va = x.attrs[k] ?? ''; const vb = y.attrs[k] ?? '';
    if (va === vb || close(va, vb)) continue;
    const cosmetic = x.type === 'Comment' || (x.type === 'Popup' && k === 'message');
    add(cosmetic ? 'UR-NAMES-COMMENTS' : 'UR-PROGRAM-LOGIC', { keySuffix: k, label: `${y.label}${ctx}: ${words(k).toLowerCase()}`, before: pretty(va) || 'none', after: pretty(vb) || 'none' });
  }
}

// Long floats from URCap data models ("72.54901960784314") are shown rounded.
function pretty(v) {
  const s = String(v ?? '');
  if (/^-?\d+\.\d{4,}$/.test(s.trim())) return fmtNumber(Number(s), 3);
  return s.length > 160 ? `${s.slice(0, 157)}...` : s;
}

function nodeSummary(n) {
  if (n.type === 'Move') return `${n.attrs.motionType}, ${fmtUnit(n.attrs.speed, moveSpeedUnit(n.attrs.motionType, 'speed'))}`;
  if (n.type === 'Waypoint') return '';
  const keys = Object.entries(n.attrs).filter(([k, v]) => v && !['urcap', 'suppressed'].includes(k)).slice(0, 3)
    .map(([k, v]) => `${words(k).toLowerCase()} ${pretty(v).slice(0, 60)}`);
  return `${keys.join(', ')}${n.attrs.suppressed ? `${keys.length ? ' ' : ''}(suppressed)` : ''}`;
}

export function comparePrograms(a, b, file) {
  const out = [];
  if ((a.installation || '') !== (b.installation || '')) {
    out.push(change('UR-PROGRAM-LOGIC', file, { key: 'program.installation', label: 'Installation used by the program', before: a.installation || 'none', after: b.installation || 'none' }));
  }
  const A = a.nodes; const B = b.nodes;
  const pairs = alignNodes(A, B);
  const pairedA = new Set(pairs.map((p) => p[0])); const pairedB = new Set(pairs.map((p) => p[1]));
  for (const [i, j] of pairs) compareNodePair(A[i], B[j], file, out);
  const structural = (nodes, paired, verb) => {
    for (let i = 0; i < nodes.length; i += 1) {
      if (paired.has(i)) continue;
      const n = nodes[i];
      let k = i + 1; let inner = 0;
      while (k < nodes.length && nodes[k].depth > n.depth && !paired.has(k)) { k += 1; inner += 1; }
      const isMotion = n.type === 'Move' || n.type === 'Waypoint';
      const ruleId = isMotion ? 'UR-MOTION-STRUCTURE' : n.type === 'Comment' ? 'UR-NAMES-COMMENTS' : 'UR-PROGRAM-LOGIC';
      const summary = nodeSummary(n);
      const inside = inner ? ` and ${inner} step${inner === 1 ? '' : 's'} inside` : '';
      out.push(change(ruleId, file, { key: `${verb}:${n.path.join('/')}/${n.label}`, label: `${n.label}${where(n)}${inside}`,
        before: verb === 'added' ? 'not in signed-off program' : summary || 'present', after: verb === 'added' ? `added${summary ? `: ${summary}` : ''}` : 'removed', node: n.label, path: n.path }));
      i = k - 1;
    }
  };
  structural(A, pairedA, 'removed');
  structural(B, pairedB, 'added');
  const seen = new Set();
  return sortChanges(out.filter((c) => {
    const k = `${c.node}|${(c.path || []).join('/')}|${c.before}|${c.after}`;
    if (c.node && seen.has(k)) return false;
    seen.add(k);
    return true;
  }));
}

// ---------- snapshots ----------

export function compareSnapshots(base, next, models) {
  const out = [];
  const names = new Set([...Object.keys(base.files || {}), ...Object.keys(next.files || {})]);
  for (const name of [...names].sort()) {
    const fa = base.files[name]; const fb = next.files[name];
    if (fa && fb && fa.hash === fb.hash) continue;
    const kind = (fb || fa).kind;
    if (!fa || !fb) {
      const ruleId = kind === 'program' ? 'UR-PROGRAM-FILE' : kind === 'installation' ? 'UR-INSTALLATION-FILE' : 'FILE-CHANGED';
      out.push(change(ruleId, name, { key: `file:${name}`, label: `${kind === 'program' ? 'Program' : kind === 'installation' ? 'Installation' : 'File'} ${name}`,
        before: fa ? 'present' : 'not in signed-off backup', after: fb ? 'added' : 'missing from this backup' }));
      continue;
    }
    const ma = models(fa.hash); const mb = models(fb.hash);
    if (kind === 'installation' && ma && mb) out.push(...compareInstallations(ma, mb, name));
    else if (kind === 'program' && ma && mb) out.push(...comparePrograms(ma, mb, name));
    else out.push(change('FILE-CHANGED', name, { key: `file:${name}`, label: `File ${name}`, before: `${fa.size} bytes`, after: `${fb.size} bytes` }));
  }
  return sortChanges(out);
}

export function splitByCategory(changes) {
  return {
    safety: changes.filter((c) => c.category === CATEGORY.SAFETY),
    behaviour: changes.filter((c) => c.category === CATEGORY.BEHAVIOUR),
    info: changes.filter((c) => c.category === CATEGORY.INFO),
  };
}
