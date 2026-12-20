// Parses a Universal Robots .installation file (gzip XML) into a comparable model.
import { parseXml, child, childrenOf } from '../xml.js';

export function parseIni(text) {
  const out = {};
  let section = null;
  for (const raw of String(text || '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#') || line.startsWith(';')) continue;
    const s = /^\[(.+)\]$/.exec(line);
    if (s) { section = s[1].trim(); out[section] = out[section] || {}; continue; }
    const eq = line.indexOf('=');
    if (eq > 0 && section) out[section][line.slice(0, eq).trim()] = line.slice(eq + 1).trim();
  }
  return out;
}

const version = (el) => {
  if (!el) return null;
  const { major, minor, bugfix } = el.attrs;
  const v = [major, minor, bugfix].filter((x) => x !== undefined && x !== '').join('.');
  return v || null;
};

const DEFAULT_VIEWS = new Set(['CameraView', 'BaseView', 'ToolView']);

function featureModel(featuresEl) {
  const out = {};
  for (const f of featuresEl ? featuresEl.children : []) {
    if (DEFAULT_VIEWS.has(f.tag)) continue;
    const inner = f.children.find((c) => c.attrs && (c.attrs.name || c.attrs.pose));
    const name = f.attrs.name || inner?.attrs?.name || f.tag;
    const poseEl = findPose(f);
    out[name] = { type: f.tag, pose: poseEl || '' , variable: f.attrs.isVariable || inner?.attrs?.isVariable || 'false' };
  }
  return out;
}

function findPose(el) {
  if (el.attrs && el.attrs.pose) return el.attrs.pose;
  for (const c of el.children) {
    const p = findPose(c);
    if (p) return p;
  }
  return null;
}

export function parseInstallation(text, fileName = '') {
  const root = parseXml(text);
  if (root.tag !== 'Installation') throw new Error(`${fileName || 'File'} is not a Universal Robots installation file.`);
  const safety = parseIni(child(root, 'SafetySettings')?.text);
  const tcpEl = child(root, 'TCPSettings');
  const payloadEl = child(root, 'PayloadSettings');

  // Payload: PolyScope 5.10+ keeps it in PayloadSettings; earlier versions in TCPSettings attributes.
  let payload = null;
  const payloads = childrenOf(payloadEl, 'Payload');
  if (payloads.length) {
    const p = payloads.find((x) => x.attrs.defaultPayload === 'true') || payloads[0];
    payload = { name: p.attrs.name || 'Payload', mass: p.attrs.mass, cog: p.attrs.centerOfGravity || '', inertia: p.attrs.inertiaParameters || '' };
  } else if (tcpEl && tcpEl.attrs.toolPayload !== undefined) {
    payload = { name: 'Payload', mass: tcpEl.attrs.toolPayload, cog: tcpEl.attrs.centerOfGravity || '', inertia: '' };
  }

  const tcps = {};
  for (const t of childrenOf(child(tcpEl, 'availablePoses'), 'tcp')) tcps[t.attrs.name] = t.attrs.offset || '';
  const safeHome = child(root, 'SafeHomeSettings');
  const startup = child(root, 'DefaultProgramSettings');
  const ios = {};
  for (const io of child(root, 'IOs')?.children || []) if (io.attrs.value !== undefined) ios[io.tag] = io.attrs.value;

  return {
    kind: 'installation',
    name: root.attrs.fileName || fileName.replace(/\.installation$/, ''),
    version: version(child(root, 'Version')),
    lastSavedIn: version(child(root, 'LastSavedInVersion')),
    checksum: safety['Safety Checksum']?.crc || null,
    safety,
    payload,
    tcp: { active: tcpEl?.attrs.activePose || '', poses: tcps },
    safeHome: safeHome ? { enabled: safeHome.attrs.enabled || '', position: safeHome.attrs.position || '' } : null,
    startup: startup ? { program: startup.attrs.fileName || '', autoLoad: startup.attrs.autoLoad || '', autoPlay: startup.attrs.autoPlay || '' } : null,
    features: featureModel(child(root, 'Features')),
    ioNames: ios,
  };
}
