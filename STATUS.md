# STATUS.md

**Phase:** 8 (submission kit), finishing. Phases 1–7 are done. Running on Claude-yog since 2026-12-21 ~08:45 UTC
(moved from mon at its limit).

**Proven on the demo site (development environment):**
- **Clean-site run** (2026-12-21 06:40 UTC): app storage wiped, old projects deleted, then the whole golden journey
  into a new project MCL: **41 passed, 0 failed** (`proof/e2e-clean-site.txt`).
- **Fresh install** (uninstall, install, new trigger addresses): 40 passed, 0 failed (`proof/e2e-fresh-install.txt`).
- **Film order rehearsal:** 11 of 11 (`scripts/film-rehearsal.sh`).
- **Rovo agent** in real Rovo chat, including the write action with Rovo's confirmation card (`proof/rovo-agent.txt`).
- **MCP tools:** all five called from an outside MCP client after OAuth (`proof/mcp-tools.txt`).
- **Timing:** reply about 2 s, both records about 8 s after the backup is sent (`proof/timing.txt`).
- `forge lint` clean; unit tests 19/19.

**Production:** deployed 2026-12-21 ~09:05 UTC, version 2.0.0, eligible for Runs on Atlassian, no variables.

**Submission kit:** README (diagrams at the top), `submission/DEVPOST.md`, `submission/JUDGE-INSTALL.md`,
`submission/DEMO-SCRIPT.md` + `story-brief.md`, `submission/diagrams/`, gallery in `submission/screens/`
(`scripts/gallery.sh`, masked and cropped).

**Next:**
1. Finish the gallery (re-shoot the program decision from a fresh night state; review every image).
2. Put the demo site in the film's starting state (`scripts/demo-state.sh`).
3. Commit; write DONE.md.

**Blockers:** none that stop work. Human-only steps are in BLOCKERS.md (video, install link, repository, Devpost).
