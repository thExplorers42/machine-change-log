# DONE.md: Machine Change Log

Finished 2026-12-21 (UTC). Every item of the definition of done in `../SHARED-BRIEF.md` is met; the proof for each is
below. What is left needs a person: recording the film, sharing the install link, publishing the repository and
submitting (BLOCKERS.md).

## The definition of done, with proof

| Requirement | Proof |
|---|---|
| A fresh install on the demo site runs the golden journey without errors | Uninstall, install, new trigger addresses, then `scripts/e2e.sh`: 40 of 40 (`proof/e2e-fresh-install.txt`). Clean site (storage wiped, old projects deleted, new project from the blank template): 41 of 41 (`proof/e2e-clean-site.txt`). Final code, clean site, 2026-12-21 09:12–09:17 UTC: **41 of 41** (`proof/e2e-final.txt`). |
| `forge lint` is clean | `scripts/forge.sh lint`: "No issues found." (2026-12-21, final code) |
| Every bonus target demonstrably working | **Best Agents:** real Rovo chat on the demo site, answers from live data and the write action posted after Rovo's own confirmation card; `forge logs` shows every action call with an `agentId` (`proof/rovo-agent.txt`). **Best app with MCP:** all five tools listed and called from an outside MCP client (official TypeScript SDK, Streamable HTTP, OAuth 2.1), and the matching `forge logs` lines carry no agent (`proof/mcp-tools.txt`). |
| The UI pass is complete | Real-host checks in the signed-in Safari window at 1440, 1024 and 800 px (DECISIONS 28–30, 34); panels and the Machines page show only in the app's own project (checked on another app's records); gallery of 13 screens from the live site (`submission/screens/`, DECISIONS 36). |
| The submission kit is drafted | `README.md` (journey diagram at the top, architecture under "How it works", runnable setup), `submission/JUDGE-INSTALL.md` (with the MCP enable step), `submission/DEVPOST.md` (features, technology requirement, both bonus write-ups, gallery order and captions), `submission/DEMO-SCRIPT.md` + `story-brief.md` (story-first, rehearsed live 11 of 11), `submission/diagrams/` (Mermaid sources, PNG and SVG). |

## Commands run (final state)

```sh
cd app && npm test                                   # 19 passed, 0 failed
scripts/forge.sh lint                                # No issues found
scripts/forge.sh deploy -e production --non-interactive   # 2.0.0, eligible for Runs on Atlassian
MCL_SECRETS=.dev/secrets scripts/reset-site.sh MCL && MCL_SECRETS=.dev/secrets scripts/e2e.sh MCL   # 41 passed, 0 failed
MCL_SECRETS=.dev/secrets scripts/film-rehearsal.sh   # 11 passed, 0 failed (film order; run earlier the same day)
MCL_SECRETS=.dev/secrets scripts/gallery.sh          # film order again on the final code, every status reached; 13 screens
MCL_SECRETS=.dev/secrets scripts/demo-state.sh MCL   # the film's starting state
```

## Where things stand
- **Development** (demo site): latest code, installed; MCP tools enabled for the app on the site.
- **Production:** 2.0.0 deployed, no variables (the test harness is inert there). Not installed anywhere yet; judges
  install it from the install link.
- **Demo site:** project MCL in the film's starting state (sample cell added, both robots match sign-off).
- **Category:** Apps for Specialized Industries. **Bonus prizes:** Best Agents, Best app with Atlassian MCP.

## Human steps left (details in BLOCKERS.md)
1. Record and upload the demo film from `submission/DEMO-SCRIPT.md` (takes 0–12, runbook included).
2. Developer console → Distribution → Sharing: fill in the privacy and security answers, copy the production install
   link into Devpost, the README and `submission/JUDGE-INSTALL.md`.
3. Publish the repository and put its link in Devpost and the README.
4. Submit on Devpost with `submission/DEVPOST.md` and the gallery in the listed order; add the teammate.
5. Optional: a Marketplace listing (needs a separate licensed copy).
