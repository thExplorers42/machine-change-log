# STATUS.md

**Phase:** 6 (test hard), with the UI renderer being set up for phase 7. Phases 1–5 are done.

**Works on the demo site (development environment, project MCL):**
- Setup creates the JSM project, with a workflow that has native approvals and a Forge validator.
- Backups arrive by the backup address (web trigger) or the sample cell. The app compares them with sign-off and opens records:
  - safety records go straight to approval;
  - program records go to the owner for review.
- Declining an approval attaches a restore kit. The next backup verifies the restore and closes the record.
- Accepting needs a reason (enforced by the validator). Approving updates the signed-off configuration and the safety history.
- `scripts/e2e.sh` runs the whole golden journey plus the error cases of the backup address. Last full run: 39/40, and the one failure was in the test script (fixed and re-checked by hand).
- `forge lint` is clean. Deploys are eligible for Runs on Atlassian.

**Next:**
1. Render the screens locally from the captured fixtures (`scripts/render-ui.mjs`, `tools/ui-preview`). Fix errors, then do the UI pass.
2. Fresh-install test: uninstall, install, then run `scripts/e2e.sh MCL2`.
3. EVIDENCE.md for the rule sources.
4. Submission kit.

**Blockers:** proving the Rovo agent and the MCP tools needs a person signed in (BLOCKERS.md steps 0, 1, 5, 6). Everything else continues.
