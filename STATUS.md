# STATUS.md

**Phase:** polish pass and award depth pass done (22 December 2026). What is left is for people: [BLOCKERS.md](BLOCKERS.md).

**Production is what the demo site runs.** Version **2.14.0**, Runs on Atlassian eligible, installation Up-to-date, no new
scopes and no reinstall since 2.3.0, so the MCP tools that the site admin enabled are still on.

**Checked on production, 22 December 2026 (real screens, not code):**
- **Every screen looked at:** setup (first page and "project deleted"), the four settings tabs, empty and filled Backups,
  Replace token and tour dialogs, Machines (all match, one differs, empty filter), Upload a backup, the robot page with
  its three tabs, both record panels in each state, the Rovo draft, the customer portal.
- **The whole journey clicked:** night backup → MCL-1 and MCL-2; acceptance without a reason refused by the workflow;
  decline → Restore required with the restore kit; acceptance with a reason; matching backup → MCL-1 Restored; approval in
  the customer portal → MCL-3 Accepted into baseline.
- **Rovo agent:** draft, "Yes, post it.", Rovo's confirmation card, the question about which robots differ.
- **Outside AI client over MCP:** three Claude Code sessions with only the Robot Log skill and tools
  ([submission/proof/mcp-agent-run.md](submission/proof/mcp-agent-run.md)).
- **Code:** 26 of 26 unit tests, every screen renders in the render check, `forge lint` finds no issues.

**Added after the pass (2.14):** **Edit** on a real robot's page (name and cell), tested on production with real robot files.

**Images from this pass:** [submission/screens/](submission/screens/), [submission/usage/](submission/usage/),
[submission/ui-upgrade/](submission/ui-upgrade/) (before and after), gallery 1 to 4 in
[submission/devpost/](submission/devpost/). Names, avatars and the backup address are masked.

**Demo site:** project MCL in the film's starting state: both robots match sign-off, 0 records, no SLAs.

**Earlier proof (21 December 2026):** production walkthrough, Rovo and MCP logs, and the end-to-end runs on development are
in [proof/](proof/).
