# DONE.md: Machine Change Log

Finished 2026-12-21 (UTC); updated after the coordinator's final review (REVIEW-FINAL.md) at ~11:15 UTC. Every item
of the definition of done in `../SHARED-BRIEF.md` is met, **on the production install**; the proof for each is below.
What is left needs a person: recording the film, sharing the install link, publishing the repository and submitting
(BLOCKERS.md).

## The definition of done, with proof

| Requirement | Proof |
|---|---|
| A fresh install on the demo site runs the golden journey without errors | **Production 2.3.0, installed on the demo site in place of development, set up through the UI on a clean project, and the judge guide walked by hand** in the real Jira UI, from setup to an approval in the customer portal (`proof/production-walkthrough.txt`). The walk found one bug the REST tests could not (DECISIONS 41), fixed in 2.2.0 and walked again. Development, before the swap: e2e **43 of 43** on 2.24.0 (`proof/e2e-final.txt`), 40 of 40 after a fresh install, 41 of 41 on a clean site. |
| `forge lint` is clean | `scripts/forge.sh lint`: "No issues found." (final code, 2026-12-21) |
| Every bonus target demonstrably working | **Best app with MCP (lead):** on production, `tools/list` shows the five tools without `_development`, all five called from an outside MCP client (official TypeScript SDK, Streamable HTTP, OAuth 2.1); `search-changes` answers who accepted the program change and why; the production `forge logs` lines carry no agent (`proof/mcp-tools-production.txt`). **Best Agents:** on production, real Rovo chat: draft from the record panel, "Yes, post it.", Rovo's own confirmation card, the internal note, two questions answered; every action call in production `forge logs` with an `agentId` (`proof/rovo-agent-production.txt`). |
| The UI pass is complete | Real-host checks in the signed-in Safari window at 1440, 1024 and 800 px (DECISIONS 28–30, 34); panels and the Machines page only in the app's own project; gallery of 13 screens **retaken on production 2.3.0** without DEV-badge masking (`submission/screens/`, DECISIONS 47). |
| The submission kit is drafted | `README.md`, `submission/JUDGE-INSTALL.md`, `submission/DEVPOST.md` (MCP as the lead bonus, Agents second, the same in README and JUDGING-PLAN), `submission/DEMO-SCRIPT.md` (production runbook and rehearsal notes for beats 6 and 10) + `story-brief.md`, `submission/diagrams/`. |

## The final review, item by item

| Review item | What was done |
|---|---|
| P0 1. Install production and walk the judge guide | Development uninstalled, its project and workflow deleted, production installed and set up through the UI. The workflow's validator and the panel property carry the production environment id (DECISIONS 44). JUDGE-INSTALL walked by hand twice (`proof/production-walkthrough.txt`). |
| P0 2. Bonus proof and gallery on production | `proof/mcp-tools-production.txt`, `proof/rovo-agent-production.txt`; gallery retaken on production, no DEV masking. |
| P0 3. Install link and film | Left to the coordinator, as asked. Beats 6 (Rovo) and 10 (MCP) rehearsed live on production; notes in DEMO-SCRIPT ("Rehearsal notes"). The site is in the film's starting state. |
| P0 4. Regulation claim; "this year" | README, USER.md, DEVPOST, the beat 11 caption, story-brief, JUDGING-PLAN and the `UR-SOFTWARE` rule text now say what Annex III asks of new machinery from 20 January 2027 and on whom the duty falls; Articles 3(16) and 18 quoted in EVIDENCE.md (DECISIONS 49). DEVPOST says "in 2026". |
| P1 Default SLAs and "Critical" priority | Safety records High, program records Medium (DECISIONS 39). The setup banner and the judge guide explain the two default SLAs and link to their settings; the demo site has them removed (DECISIONS 42). |
| P1 Sample robots "backup overdue" | Sample robots are never flagged; the judge guide says so (DECISIONS 40). |
| P1 Stale portal, email and Marketplace claims | Email approval no longer claimed anywhere; portal approval tested on production (DECISIONS 46). Portal intake marked not built in SPEC; DATA.md path and row fixed; JUDGING-PLAN without the Marketplace target. |
| P1 How it differs from backup-compare tools | DEVPOST "Inspiration": version-control tools for automation already back up and compare robot and PLC projects, in a system of their own; Machine Change Log adds no new system and turns the difference into change control in Jira. |
| P1 Test harness in production | Kept, inert: Forge has one manifest for every environment; production has no key and answers 404 (checked). README module table and DECISIONS 48. |
| P2 items done on the way | One admin path string everywhere ("Settings > Marketplace apps > Machine Change Log"); "Found 21 Dec 2026" on closed records (DECISIONS 43); setup starts over when its project was deleted (DECISIONS 45); two "What's next" items from the review's best-imaginable pass. |

## Commands run (final state)

```sh
cd app && npm test                                         # 22 passed, 0 failed
scripts/forge.sh lint                                      # No issues found
scripts/forge.sh deploy -e production --non-interactive    # 2.3.0, eligible for Runs on Atlassian
scripts/forge.sh install list                              # production, Up-to-date (development uninstalled)
# The judge guide by hand in the shared browser: scripts/live/walk.sh, gallery.sh, rovo-note.sh, rovo-say.sh
MCL_SECRETS=.dev/secrets-prod scripts/prod-reset.sh        # the film's starting state on production, through the UI
```

## Where things stand
- **Production** (demo site): 2.3.0 installed, Up-to-date, no variables; MCP tools enabled for it.
- **Development:** uninstalled from the demo site (last version 2.25.0).
- **Demo site:** project MCL in the film's starting state (sample cell added, both robots match sign-off, 0 records,
  no SLAs), checked in the real browser after the reset at ~11:08 UTC.
- **Category:** Apps for Specialized Industries. **Bonus prizes:** Best app with Atlassian MCP (lead), Best Agents.

## Human steps left (details in BLOCKERS.md)
1. Record and upload the demo film from `submission/DEMO-SCRIPT.md` on the production install.
2. Developer console → Distribution → Sharing: fill in the privacy and security answers, copy the production install
   link into Devpost, the README and `submission/JUDGE-INSTALL.md`.
3. Publish the repository and put its link in Devpost and the README.
4. Submit on Devpost with `submission/DEVPOST.md` and the gallery in the listed order; add the teammate.
5. Optional: a Marketplace listing (needs a separate licensed copy).
