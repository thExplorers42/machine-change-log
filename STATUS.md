# STATUS.md

**Phase:** 8 (submission kit), with the last real-browser checks and the bonus proofs still open. Phases 1–7 are done.
Running on Claude-mon since 2026-12-21 ~07:00 UTC (moved after the sau limit).

**Proven on the demo site (development environment):**
- **Clean-site run** (2026-12-21 06:40 UTC): app storage wiped, old projects deleted, then the whole golden journey
  into a new project MCL: **41 passed, 0 failed** (`proof/e2e-clean-site.txt`), including the new check that new
  records carry the "show the panel" property.
- **Fresh install** (uninstall, install, new trigger addresses): 40 passed, 0 failed (`proof/e2e-fresh-install.txt`).
- **Rovo agent** in real Rovo chat: "Which machines differ from sign-off?" and "Show the safety configuration history
  of Robot A" answered from live data; `forge logs` shows `list-machines` ×3 and `get-safety-history` with an
  `agentId` (`proof/rovo-agent.txt`).
- Real-host UI fixes from the signed-in Safari window (DECISIONS 28–30): no doubled titles, link-styled machine names,
  admin page in the Jira admin sidebar, blank service project template, panel shown by default, live state first.
- `forge lint` clean; engine tests 13/13.

**Demo site now:** project MCL with the sample cell; MCL-1 (safety) waiting for approval, MCL-2 (program) under review
(`scripts/demo-state.sh --night`).

**Next (in order):**
1. One batched real-browser run: panel shown without a click on MCL-1, the Rovo "draft a review note" flow
   (`add-review-note` in `forge logs`), narrow-width and empty states, and that no module shows on other projects.
2. MCP proof: enable the tools for this app, connect `apps/tools/mcp-client`, call `list-machines`, save `forge logs`.
3. Submission kit: `submission/DEVPOST.md`, `submission/JUDGE-INSTALL.md`, `submission/DEMO-SCRIPT.md`
   (story-first). README and diagrams are done.
4. Production deploy, final lint/tests, DONE.md.

**Blockers:** none that stop work. Human-only steps are in BLOCKERS.md (video, Devpost, Marketplace).
