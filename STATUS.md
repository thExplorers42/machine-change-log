# STATUS.md

**Phase:** DONE (2026-12-21 ~17:00 UTC). USAGE-E2E.md written and linked from the README, from steps checked on the
production install; the steps not re-checked there are marked in it (stopped early on the user's request, 17:05 UTC
deadline). The demo site is in its starting state (both robots match sign-off, no MCL records, overdue threshold
2 days); no browser lock held. Earlier phase: done, final review addressed (DONE.md, ~11:15 UTC).

**Production is what the demo site runs now.** Development was uninstalled; production **2.3.0** (Runs on
Atlassian eligible, no variables) is installed and Up-to-date, set up through the UI on a clean project (DECISIONS 44).
A site admin enabled the MCP tools for the production installation.

**Proven on production (2026-12-21):**
- **The judge guide walked by hand** in the real Jira UI (`proof/production-walkthrough.txt`): setup, sample cell,
  the night backup (MCL-1 High, MCL-2 Medium), the Rovo note, the validator's refusal, decline, accept with a reason,
  the restore backup (MCL-1 Restored, no duplicate record), an approval in the customer portal, the real backup
  address with a wrong token (401) and with the right one ("Received. The machine matches…"), and the inert test
  harness (404 with and without a key). Run 1 found a bug (panel decisions never reached the app, DECISIONS 41),
  fixed in 2.2.0; run 2 walked the whole guide again on the fix.
- **Rovo agent:** draft, "Yes, post it.", Rovo's confirmation card, the internal note, two questions answered; the
  production `forge logs` lines (`proof/rovo-agent-production.txt`).
- **MCP tools:** `tools/list` with un-suffixed names, all five called from an outside client after OAuth;
  `search-changes` returns who accepted the program change and why (`proof/mcp-tools-production.txt`).
- **Gallery:** 13 screens retaken on production 2.3.0, names and the backup address masked, no SLAs
  (`submission/screens/`, DECISIONS 47).

**Proven on development, before the swap:** e2e 43 of 43 on 2.24.0 (`proof/e2e-final.txt`); the start-over setup
through the harness on 2.25.0; earlier e2e 41 of 41 (clean site) and 40 of 40 (fresh install); film rehearsal 11 of 11.
`npm test` 22 of 22, `forge lint` clean (final code).

**Demo site:** production, project MCL in the film's starting state (reset with `scripts/prod-reset.sh` at
~11:02–11:08 UTC): sample cell added, both robots match sign-off, 0 records, the two default SLAs removed. Checked in
the real browser: the Machines page says "Both machines match their signed-off configuration."

**Next:** the human steps in BLOCKERS.md (the coordinator records the film and shares the install link).

**Blockers:** none that stop work.
