// Pure helpers over the event log, shared by the resolvers and the drawn history.

// Differences a backup event found. Events logged before 2.4 carry the counts only in their summary.
export function backupDrift(e) {
  if (e.type === 'signed-off') return { safety: 0, behaviour: 0 };
  if (e.drift) return { safety: e.drift.safety || 0, behaviour: e.drift.behaviour || 0 };
  const n = (re) => Number((String(e.summary || '').match(re) || [])[1] || 0);
  return { safety: n(/(\d+) safety difference/), behaviour: n(/(\d+) (?:behaviour|program) difference/) };
}

export const isBackup = (e) => e.type === 'backup' || e.type === 'signed-off';

// Backups received on each of the last `days` days (UTC), oldest first: how many matched sign-off, how many differed.
export function backupsPerDay(events, days = 14, now = Date.now()) {
  const out = [];
  for (let i = days - 1; i >= 0; i -= 1) out.push({ day: new Date(now - i * 86400000).toISOString().slice(0, 10), matches: 0, differs: 0 });
  const byDay = new Map(out.map((d) => [d.day, d]));
  for (const e of events) {
    const d = isBackup(e) ? byDay.get(e.at.slice(0, 10)) : null;
    if (!d) continue;
    const { safety, behaviour } = backupDrift(e);
    d[safety + behaviour ? 'differs' : 'matches'] += 1;
  }
  return out;
}
