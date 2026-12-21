// What people read: record titles, descriptions and comments (Atlassian Document Format).
import { doc, p, heading, table, bullets, panel, strong, code } from './adf.js';
import { machineLine } from './machines.js';

const MAX_ROWS = 40;

export const fmtTime = (iso) => {
  if (!iso) return 'unknown time';
  const d = new Date(iso);
  return `${d.toISOString().slice(0, 10)} ${d.toISOString().slice(11, 16)} UTC`;
};

export function recordTitle(machine, unit, changes) {
  if (unit === 'safety') return `${machine.name}: safety configuration differs from sign-off`;
  const programs = [...new Set(changes.filter((c) => /\.urp$/i.test(c.file)).map((c) => c.file.replace(/^.*\//, '').replace(/\.urp$/i, '')))];
  if (programs.length === 1) return `${machine.name}: program ${programs[0]} changed`;
  if (programs.length > 1) return `${machine.name}: ${programs.length} programs changed`;
  return `${machine.name}: robot settings changed`;
}

export function verdictLine(unit, changes) {
  const n = changes.filter((c) => c.category !== 'info').length;
  if (unit === 'safety') {
    const top = changes.filter((c) => c.category === 'safety' && c.rule !== 'UR-SAFETY-CHECKSUM').slice(0, 2).map((c) => `${c.label.charAt(0).toLowerCase()}${c.label.slice(1)} ${c.before} → ${c.after}`);
    return `The safety configuration differs from sign-off (${n} difference${n === 1 ? '' : 's'}${top.length ? `, including ${top.join('; ')}` : ''}). Safety sign-off is needed.`;
  }
  const up = changes.filter((c) => c.direction === 'up' && c.rule === 'UR-MOTION-SPEED').length;
  return `The robot differs from sign-off in ${n} place${n === 1 ? '' : 's'}${up ? `, ${up} of them faster than signed off` : ''}. The cell owner decides whether to accept or restore.`;
}

const row = (c) => [[strong(c.label)], c.before, c.after];

export function recordDescription({ machine, unit, changes, snapshot }) {
  const main = changes.filter((c) => c.category !== 'info');
  const info = changes.filter((c) => c.category === 'info');
  const whys = [...new Map(main.map((c) => [c.rule, `${c.area}: ${c.why}`])).values()];
  const files = [...new Set(changes.map((c) => c.file))];
  return doc(
    panel(unit === 'safety' ? 'warning' : 'info', p(verdictLine(unit, changes))),
    p(strong('Machine: '), machineLine(machine)),
    p(strong('Found in: '), `the backup received ${fmtTime(snapshot.receivedAt)}`, snapshot.source === 'sample' ? ' (sample data)' : ''),
    heading(3, unit === 'safety' ? 'Safety differences' : 'Differences'),
    table(['Setting', 'Signed off', 'Found'], main.slice(0, MAX_ROWS).map(row)),
    main.length > MAX_ROWS ? p(`And ${main.length - MAX_ROWS} more in the Machine change panel.`) : null,
    info.length ? p(`Also changed (information only): ${info.slice(0, 8).map((c) => `${c.label}: ${c.before} → ${c.after}`).join('; ')}${info.length > 8 ? '; …' : ''}`) : null,
    heading(3, 'Why it matters'),
    bullets(whys),
    heading(3, 'What happens next'),
    unit === 'safety'
      ? p('Approve to make the found configuration the signed-off configuration. Decline to require a restore: the robot must be put back, and the next backup verifies it.')
      : p('Accept into baseline with a reason, request a restore, or send it for safety sign-off. A restore is verified by the next backup.'),
    p('Files: ', files.map((f, i) => [i ? ', ' : '', code(f)]).flat(), '. Rule sources are listed in the Machine change panel.'),
  );
}

export function changesSinceComment(added, removed) {
  return doc(
    p(strong('The latest backup changed this record.')),
    added.length ? p('New differences:') : null,
    added.length ? bullets(added.slice(0, 20).map((c) => `${c.label}: ${c.before} → ${c.after}`)) : null,
    removed.length ? p('No longer different:') : null,
    removed.length ? bullets(removed.slice(0, 20).map((c) => c.label)) : null,
  );
}

export const restoreVerifiedComment = (machine, snapshot, checksum) => doc(
  panel('success', p(strong('Restore verified. '), `The backup received ${fmtTime(snapshot.receivedAt)} matches the signed-off configuration of ${machine.name}${checksum ? ` (safety checksum ${checksum})` : ''}.`)),
);

export const revertedComment = (machine, snapshot) => doc(
  p(strong('Reverted before a decision. '), `The backup received ${fmtTime(snapshot.receivedAt)} matches the signed-off configuration of ${machine.name} again, so this record is closed.`),
);

export const matchesWhileWaitingComment = (snapshot) => doc(
  p(`The backup received ${fmtTime(snapshot.receivedAt)} matches the signed-off configuration again. The approver can decline this request to close it; the robot is already back.`),
);

export const acceptedComment = (by, reason) => doc(
  p(strong('Accepted into the signed-off configuration'), by ? ` by ${by}` : '', '. Later backups are compared with this configuration.'),
  reason ? p(strong('Reason: '), reason) : null,
);

export const restoreRequiredComment = (machine, files) => doc(
  p(strong('Restore required. '), `Put ${machine.name} back to its signed-off configuration. The next backup verifies the restore and closes this record.`),
  files.length ? p('Signed-off files to load on the robot (attached to this record): ', files.map((f, i) => [i ? ', ' : '', code(f)]).flat(), '.') : null,
);

export const noApproverComment = () => doc(
  p('No safety approver is configured, so this record waits in Under review. A Jira admin can add approvers in Machine Change Log settings.'),
);
