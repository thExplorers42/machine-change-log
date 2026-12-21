# STATUS.md

**Phase:** 7 (UI pass), nearly done. Phases 1–6 are done, including the fresh-install test.

**Proven on the demo site (development environment):**
- **Fresh install** (2026-12-21): uninstall, install, new web trigger addresses, then the whole golden journey into a
  new project MCL2: **40 passed, 0 failed** (`proof/e2e-fresh-install.txt`). It found two setup bugs and one in the
  reset step, all fixed (DECISIONS 24).
- Setup creates the JSM project with a workflow that has native approvals and a Forge validator.
- Backups arrive by the backup address (web trigger), the Machines page upload or the sample cell. The app compares
  them with sign-off and opens records: safety records go straight to approval; program records go to the owner.
- Declining an approval attaches a restore kit; the next backup verifies the restore and closes the record.
  Accepting needs a reason (validator). Approving updates the signed-off configuration and the safety history.
- The one-line backup command shown on the settings page was run as written against the live address and works,
  also with line-wrapped base64 (it failed before the gzip fix, DECISIONS 25). The PowerShell example has not been
  run on Windows.
- `forge lint` is clean; engine tests 13/13; deploys are eligible for Runs on Atlassian.

**UI pass so far:** all 17 screen states render without errors from real resolver output, and screenshots of every
state, the machine detail tabs and the 460 px panel were reviewed. Fixed: verdict-first record panel, decision box
placement, approver and reason on accepted records, record links with status, sample cell steps, back link alignment,
PowerShell example layout, repeated machine names, "other differences" wording.

**Next:**
1. Finish the UI pass: upload modal, empty and not-set-up states at narrow widths.
2. Submission kit: README, judge setup (including enabling MCP tools), Devpost text, 3-minute demo script,
   architecture diagram.
3. DONE.md once the Rovo agent and MCP tools are proven in `forge logs`.

**Blockers:** proving the Rovo agent and the MCP tools needs a person signed in (BLOCKERS.md steps 0, 1, 5, 6).
Everything else continues.
