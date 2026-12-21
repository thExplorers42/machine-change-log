# Machine Change Log: final judge-style review (Codegeist 2026)

Reviewer: an independent pass, read cold, as a Devpost judge would read it. Date: 21 Dec 2026.
Read: `codegeist-context/JUDGING.md`, `hackathon/hackathon.md`, `apps/SHARED-BRIEF.md` (including the final UPDATE on testing production), `apps/FINISH-PLAN.md`, and the app's README, DONE, STATUS, BLOCKERS, JUDGING-PLAN, USER, SPEC, DATA, EVIDENCE, DECISIONS, `submission/*` (DEVPOST, JUDGE-INSTALL, DEMO-SCRIPT, story-brief, diagrams, the 13 screens), `proof/*` (note: proof sits in `proof/` at the app root, not in `submission/proof/`), `app/manifest.yml`, and a skim of `app/src`. I also opened `.dev/live/ui-1-other-issue.png` and ran `npm test`: 19 of 19 pass.

## Verdict in one paragraph

This is a credible, unusually honest Specialized Industries entry. A real persona (the plant controls engineer after SAT handover) and a real integrator quote from the UR forum meet **real UR5e files** from the O2AC dataset (MIT). It has a real parser and a structural program diff that catches a trap a naive diff falls into: a MoveL replaced by a MoveJ (DATA.md §1). The build uses JSM natively: a native approval step, a Forge workflow validator, a status trigger as the single source of truth, a queue consumer, and a web trigger with static responses. The single best moment in the product is the closed loop where **the machine's next backup proves the restore and closes the record**. Both bonus surfaces were exercised by real clients: a Rovo chat with the confirmation card, and an outside MCP client over OAuth, with the `forge logs` lines saved in `proof/`. That is better evidence than most entries will have. Four things hold it back:
- **Production 2.0.0 has never been installed.** All proof, the gallery and the e2e runs come from the development install (DONE.md line 31). The gallery had the DEV badges masked out (DECISIONS 36). Two code paths build ARIs from `environmentId` (`src/jira.js:49`, `src/setup.js:208`). Those paths are exactly what can differ on production, and nobody has tested them there.
- **There is no film and no install link yet.**
- **Records carry the JSM template's default SLAs and a "Critical" priority.** A safety record shows "Time to resolution within 80h". A judge will notice.
- **The pitch says the law "now asks for this record".** Annex III binds machinery and its manufacturer, not the plant's change log. EVIDENCE.md line 28 already concedes this; the README and DEVPOST do not.

Fix those, and it can place in its category.

## Scores (1–5, 20% each; tie-break order Tech > Design > Impact > Innovation > Presentation)

| Criterion | Score now | Ceiling with the fixes |
|---|---|---|
| Technological Implementation | **4** | 5 |
| Design | **4** | 5 |
| Potential Impact | **4** | 4–5 |
| Innovation / Idea | **4** | 5 |
| Presentation | **3** (no film, no install link; the script on paper is a 4–5) | 5 |

### 1. Technological Implementation: 4

**What a judge sees.**
- `app/manifest.yml`:
  - a project page and an issue panel, both with `entityPropertyExists` display conditions (lines 25–41), so they don't leak;
  - two admin pages;
  - a `jira:workflowValidator` with a Jira expression (63–76);
  - 15 static web-trigger outputs with readable error lines (78–156);
  - a queue consumer, a filtered `avi:jira:updated:issue` trigger (187–202) and a daily scheduled trigger;
  - `rovo:agent` plus `rovo:skill` plus 6 actions, and `rovo:mcp` with 5 tools.
- An engine with real UR parsers (`src/engine/ur/program.js`, `installation.js`), a structural compare (`compare.js`, 404 lines) and rules with sources (`rules.js`, EVIDENCE.md table).
- Per-user access checks on every action (`src/actions.js:12-17`, `mypermissions` asUser).
- An admin check on the admin resolvers (`src/resolvers.js:20`).
- e2e proof: 41 of 41 on a clean site, 40 of 40 after a fresh install, covering 9 negative cases on the backup address.
- Not a single hardcoded path: any UR e-Series backup is accepted, and the robot is identified by the serial number in its files.

**What holds it below 5.**
- **Production has never been installed or exercised** (DONE.md:31: "Not installed anywhere yet"). The SHARED-BRIEF UPDATE names this exact P0 from earlier reviews. The risk is concrete here:
  - setup writes the validator key from `ctx.environmentAri.environmentId` (`src/setup.js:208`);
  - the auto-shown panel writes an issue property keyed on the same id (`src/jira.js:47-52`).

  Both were only ever seen working on development.
- `proof/mcp-tools.txt` lists `*_development` tool names. A judge reading it sees dev proof for a production claim.
- **The auto-shown panel depends on an undocumented Jira issue property** (`issue.content.panel.customised.flag` plus the extension ARI key; README Limits and DECISIONS 29). It degrades gracefully and it is disclosed, but a Forge-team judge will see it as relying on internals.
- **Test plumbing ships in production.** The `test-harness` web trigger and its `harness` function sit in the production manifest (lines 158–180, 367–368). It is inert without `MCL_HARNESS_KEY`, but it is visible.
- Portal and email approval are claimed (README:59, DEVPOST:75: "in Jira, the portal or by email") but never tested; e2e approves through REST.

**Fixes to reach 5.**
1. Install production on a second clean site (`forge site provision`, or replace the dev install). Run `scripts/e2e.sh` against it (it needs the harness, so use the UI path by hand for setup), and walk JUDGE-INSTALL.md by hand.
2. Redo `proof/` on production: the e2e or manual journey log, one Rovo chat with `forge logs -e production`, and one MCP `tools/list` showing the un-suffixed names. Re-enable MCP tools after the reinstall.
3. Either drop the harness from the production build (for example a manifest variant used only for `-e development`), or keep it and add one line to the README: "inert in production; returns 404".
4. Approve one record once from the portal and once by email, or delete those words.

### 2. Design: 4

**What a judge sees.**
- `screens/01-machines.png`: one sentence answers the main question ("1 of 2 machines differs… 1 needs safety sign-off"), then a calm five-column table with "Sample" lozenges.
- `04-safety-panel.png`: a status banner, a "Signed off → Found" table, and "Why it matters" with a named handbook section.
- `07-program-decision.png`: a reason field, with "Accept into baseline" disabled until there is a reason.
- `12-robot-b-timeline.png`: the whole story with who decided and why.
- All of it is UI Kit with Jira vocabulary, and no gimmick names.
- `.dev/live/ui-1-other-issue.png` confirms no panel or button on another app's work item (CRA-5).

**What holds it below 5.**
- **Default JSM SLAs on every record**: "Time to first response within 8h", "Time to resolution within 80h … Jan 01 05:00 PM" (screens 03, 04, 07, 10). On a safety record about unassigned emergency stops, an 80 h SLA is noise. A judge installs from scratch and sees the same.
- **Priority "Critical" on the program record** (`07`): the app does not set priority (`grep priority src` finds nothing), so this is the template default. A sped-up move marked Critical looks unconsidered.
- **The "Similar requests" panel** sits above "Machine change" on records (04, 10). It is native and harmless, but it pushes the app's panel down.
- **Restored records keep the "Found" table under a green "Restored" banner** (`10-restored.png`). That is fine historically, but the column should read "Found on 21 Dec" or "Was found", so it doesn't read as the current state.
- **Sample robots turn "backup overdue" after 2 days** (`src/machines.js:24-32`, default `overdueDays` 2, daily trigger). A judge who installs on 6 Jan and comes back on 9 Jan sees both sample robots flagged. It is correct behaviour, but it is not what the guide says they will see.
- **Navigation wording is inconsistent.** README:92 and JUDGE-INSTALL:22 say "Settings › Marketplace apps"; the web-trigger message says "Apps > Manage apps" (manifest:117–118).

**Fixes to reach 5.**
1. In setup, remove or replace the template's default SLA goals on the created project (JSM has SLA config APIs; if none is usable from Forge, say so in the setup success message and JUDGE-INSTALL Troubleshooting).
2. Set priority on create: safety records get High, program records get Medium (or the site default), and say so.
3. Exempt `sample` machines from the overdue flag, or label it "Sample robots get no further backups". Add a JUDGE-INSTALL line.
4. Rename the panel column on closed records ("Found in the backup of <date>").
5. Use one admin path string everywhere.

### 3. Potential Impact: 4

**What a judge sees.**
- A named role with real job titles (USER.md:9), the day step by step, and the UR forum thread (README:44–45) with the "Diff Folders in VS Code" workaround and the liability waivers.
- Real robot files, a measured 8 s from backup to records (`proof/timing.txt`, from the app's own log lines), and a plant change of one added line in a script it already runs.
- Honest limits (README:241–246) and a "does not claim compliance" line.

**What holds it below 5.**
- **The regulation framing overreaches.** README:47 says "**The law now asks for this record**", and USER.md:84 says the same. DEVPOST:50 says it "applies during this hackathon's judging". Annex III 1.1.9 and 1.2.1(f) are essential requirements on machinery placed on the market, and they fall on the manufacturer (and on whoever substantially modifies it). EVIDENCE.md:28 says so correctly. A judge from manufacturing will catch the gap. Today, too, "now asks" is false before 20 Jan.
- **The pain evidence is one forum thread.** That is enough for credibility but thin for "a real audience at scale". There is no number on how many plants run UR e-Series (UR's own installed-base figure, cited, would do).
- **There is no measured "before" time.** For example: how long it takes to diff two `/programs` folders and find the safety change by hand on these exact files.
- **It covers one vendor** (UR PolyScope 5). That is disclosed, and right for depth, but it caps the audience.
- **The integrator-over-MCP story** needs the integrator to hold an account on the plant's site with Browse permission on a JSM project (an agent licence). DEVPOST:143–147 implies this is effortless.

**Fixes.**
1. Reword to: "From 20 January 2027, new machinery in the EU must collect evidence of changes to its software and configuration (Regulation 2023/1230, Annex III 1.1.9). Plants and integrators will be asked for that evidence; this app keeps it in Jira." Apply it in README:47, USER.md:84, DEVPOST:50, the DEMO-SCRIPT beat 11 caption and story-brief:22.
2. Time yourself doing the manual diff for the Robot B night backup (unzip, `gzip -dc`, diff, find the checksum and the I/O lines), and put the stopwatch number next to "about 8 seconds". Leave it out if it is not measured.
3. One sentence in the MCP write-up on what the integrator needs: an account on the plant's site that can browse the Machine changes project, which the plant grants and revokes.

### 4. Innovation / Idea: 4

**What a judge sees.** "What if the backup was the record?" (DEVPOST:56) is a real reframing ("detected, not declared"). There is also a restore verified by the machine, safety triage by sourced rules with AI only for paperwork, and an integrator's AI asking the plant's log over MCP. The rule/AI split matches what practitioners accept, and it is stated plainly (README:63).

**What holds it below 5.** Backup-and-compare tools for robots and PLCs already exist: Octoplant (versiondog) and Copia, both named in USER.md:116. A manufacturing judge knows them. DEVPOST never says how this differs, so "compare backups with an approved version" can read as derivative.

**Fixes.**
1. Add two sentences to DEVPOST "Inspiration", without naming or disparaging anyone: "Plant backup tools can already show a diff. What they don't do is turn it into change control: a record with the rule and source, the safety engineer's approval in the tools the company already uses, and a restore that the next backup verifies."
2. Keep the twist at 1:08 (the emergency-stop inputs unassigned). It is the strongest unseen moment.

### 5. Presentation: 3 now (script is a 4–5)

**What a judge sees today.**
- Video: none. Install link: none (DEVPOST:13–15 are placeholders).
- The README top passes the 10-second test: a one-line pitch, then the Mermaid user-flow with a colour key (README:3–31), the architecture under "How it works", and a state diagram.
- DEMO-SCRIPT.md is story-first: a person, 07:00, the handover note, why forms fail at 02:00, the twist, Rovo, the decline, the reason gate, the restore payoff, the MCP integrator, the closing line. It is timed to about 3:00, with a runbook and a rehearsal script (11 of 11).
- The gallery is 13 real screens, masked and cropped.

**Risks.**
- **The gallery is from the dev install with DEV badges hidden by script** (DECISIONS 36, `scripts/live/gallery.sh:6`). It is technically honest, but it is the very thing the SHARED-BRIEF UPDATE says to redo on production.
- **Beats 6 (Rovo) and 10 (MCP) were never rehearsed:** `film-rehearsal.sh` covers takes 0, 3, 7, 8 and 9 (DEMO-SCRIPT:45). They are the two bonus beats.
- **Beat 10 promises a lot.** It shows the answer "the safety change declined and restored, the program change accepted with its reason and who decided". `search-changes` does return `by` and `reason` (`src/actions.js:84`), so it is possible, but it has not been shown in proof.
- **The DEVPOST bonus field lists both** ("Best app with Atlassian MCP, and Best Agents", DEVPOST:12). README:36 and JUDGING-PLAN put Agents first; DEVPOST puts MCP first. Pick one lead everywhere.

**Fixes.**
1. Record the film on a **production** install.
2. Rehearse takes 6 and 10 live before filming.
3. Regenerate the gallery on production, with no masking of badges needed.
4. Make README, DEVPOST and JUDGING-PLAN agree on the lead bonus.

## Honesty, data and install-path checks

- **Made-up data:** none found. The robot files are real and licensed (DATA.md §1–2). The synthetic parts (cell names, arrival order, which real installation file plays "found") are listed in DATA.md §4, tagged "Sample" in the UI, and written "Sample data:" in the timeline (`12-robot-b-timeline.png`). One sharp-eyed point: Robot B's "found" checksum `2748684593` is the same as Robot A's signed-off checksum on the same screen (`01-machines.png`). Both are the robots' real `free_default.installation`, and DATA.md explains it, but a judge may read it as "copied Robot A's file". Beat 5 of the script already says "someone loaded a different installation file"; let the caption say *which* (it is the robot's own `free_default`), or accept it.
- **Pitch numbers vs UI:** these are consistent. The UI and JUDGE-INSTALL show 6 safety and 3 program differences, 0.25 → 0.75 m/s, 600/600/250 → 800 mm/s, 1.27 → 1 kg, about 8 s and 10–50 s search lag, 19 tests and 41/40 e2e checks.
- **Dates for January judging:**
  - DEVPOST:44 says "an integrator wrote **this year**"; change it to "in 2026".
  - README:47 says "The law **now** asks"; change it to "From 20 January 2027".
  - "signed off 21 Dec 2026" in the screens is the capture date; on a judge's site it is their own date. That is fine.
  - There are no hard-coded dates in `app/src` (only a comment, `common.jsx:34`).
- **UI leaking onto other projects:** none. Display conditions are on the panel and project page (manifest:25–41), the trigger filters on the issue property (manifest:195–198), and this was checked in the real browser on CRA-5.
- **Stale planning docs** that a judge reading the repo will find:
  - JUDGING-PLAN "Design" says the portal intake exists ("an integrator attaches a backup…"). It was dropped in DECISIONS 15.
  - JUDGING-PLAN says "Send next sample backup"; the button reads "Send sample backup 1 of 3".
  - JUDGING-PLAN targets "Best Marketplace: prepare the listing"; nothing was prepared.
  - DATA.md §3 cites `src/engine/rules/ur.js`; the file is `src/engine/rules.js`.
  - DATA.md §4 "Integrator organisation name … portal story" describes something not built.
  - SPEC.md lists `jiraServiceManagement:portalRequestDetailPanel` and portal backups, which were not built.
  - STATUS.md header says "Phase: done" and "Production: deployed", but not "not installed".
- **Proof on dev vs production:** every proof file is labelled "development environment". This is the main P0.

## Award eligibility and strategy

**Category: Apps for Specialized Industries (manufacturing). Keep it.** The category text names manufacturing. The logic (UR safety I/O, reduced-mode limits, payload, the SAT handover, the Machinery Regulation) is industry-specific, and in Software or Business it would lose its edge.

**One bonus per submission.** Select both if the form allows, but lead with one and make every document agree.

| Bonus | Eligible? | Proof in `proof/` today | Verdict |
|---|---|---|---|
| **Best app with Atlassian MCP** (recommended lead) | Yes: `rovo:mcp` (manifest:244–252) with 5 read tools, plus an MIT `mcp-skill/SKILL.md` (the rules name skill.md files explicitly). | Strong but dev-only: `proof/mcp-tools.txt` has an outside client (official TS SDK, OAuth 2.1 with DCR), all 5 tools called, a real bug found through MCP and fixed with tests (`state-filter.test.js`), and `forge logs` lines without an agentId. | **Lead with this.** The cross-company use case (the integrator's own AI asks the plant's log before a service visit) is natural and rare. Most entries will treat MCP as "the same actions again". The Best Agents pool will be crowded because nearly every entry has a Rovo agent. To win it: redo the call on **production** (un-suffixed names), show beat 10 on film with the `by`/`reason` answer, and add the access-requirement sentence. Optional and cheap: add a "before the service visit" recipe output example to SKILL.md. |
| **Best Agents** (secondary) | Yes: `rovo:agent`, a reusable `rovo:skill` with declared tool dependencies (manifest:233–242), 6 actions, a write behind Rovo's confirmation card, and a context-aware deep link from the panel. | Good, dev-only: `proof/rovo-agent.txt` has a real chat, draft → "Yes, post it" → the confirmation card → an internal comment, with 4 action log lines carrying agentId. | A strong second. The panel → Rovo → confirm → note loop is the best agent moment; keep it on film. Do not bolt on `rovo:agentConnector`. |
| **Best Teamwork Graph** | Not targeted. | – | **Skip.** No natural object type exists. DECISIONS 11 agrees, and forcing a connector for robot backups would be a bolt-on. |
| **Best Marketplace** | Not eligible without a listing or review ticket. | – | **Skip for this deadline.** It needs a separate licensed copy (BLOCKERS 4) and it is the user's call. Remove the "Best Marketplace" target from JUDGING-PLAN so the docs don't over-claim. |

## "Best imaginable" pass (for the plant controls engineer, buildable on Forge, no forced features)

The 10× version keeps the same journey. It only removes the remaining human steps and closes the trust gaps:
1. **"Who changed it" from the robot itself.** PolyScope keeps a log (`log_history.txt` and flight records in the support file), and `.urp` saves carry `lastSavedIn` and timestamps. If the backup includes them, the record can say "saved at 02:14 on the pendant, software 5.9" as evidence. That turns "the night shift" into a time window without accusing anyone. It is the one fact the persona most wants, and it fits the existing parser.
2. **Route the safety record to the right person at the right hour.** Today the setup user is the only default approver. Use JSM approver groups per cell, plus JSM notification or on-call for "emergency stop unassigned" findings, so a line with dead e-stops pages someone at 07:00, not when they open Jira. That is what Atlassian already does.
3. **The restore kit as a one-click step.** The decline already attaches the signed-off `default.installation`. Add the exact pendant steps from the UR handbook ("Load installation…, then apply safety password") to the restore comment, with its source. It removes the technician's guesswork. Use text only, no new UI.
4. **An audit export when it is asked for.** A dated per-robot "safety configuration history" (checksums, approvers, reasons) as a Confluence page or a CSV attachment. It is already in "What's next"; it is the artefact a safety auditor or integrator actually wants under 2023/1230.
5. **A second vendor only after the first is proven.** Do not add it for the hackathon; say "UR first" proudly.

Within the remaining time, only 3 (a text change to the restore comment) and the polish in the P1 list below are realistic. Items 1, 2 and 4 belong in "What's next", worded as above.

## Ranked fixes

### P0: must do before submitting
1. **Install production and test it there.**
   - Do: install 2.0.0 (or later) on a clean site, or replace the dev install. Walk JUDGE-INSTALL.md by hand: setup (the validator key and the panel property use `environmentId`), the sample cell, the full journey, the Rovo note and the MCP calls. Re-enable the MCP tools after the reinstall.
   - Then: put the logs in `proof/` labelled "production", and update DONE.md and STATUS.md.
   - Criteria: Tech, both bonuses.
2. **Redo the bonus proof and the gallery on production.**
   - Do: MCP `tools/list` with un-suffixed names and one `search-changes` that returns `by`/`reason`; a Rovo chat and the note with `forge logs -e production`. Regenerate `submission/screens/` without the DEV-badge masking.
   - Criteria: Presentation, bonus credibility.
3. **Share the production install link** (BLOCKERS 2) and paste it into DEVPOST:13, JUDGE-INSTALL:15 and README:80. → Stage 1 pass/fail.
4. **Record and upload the film** from DEMO-SCRIPT.md on the production install, after rehearsing beats 6 (Rovo) and 10 (MCP) live. They are the only unrehearsed beats, and both are bonus evidence. → Presentation.
5. **Fix the regulation claim.** Change "The law now asks for this record" (README:47, USER.md:84) to the manufacturer-accurate wording in Impact fix 1, and DEVPOST:44 "this year" to "in 2026". → Impact, credibility with manufacturing judges.

### P1: should do
6. **Remove the default SLA goals** from the created project in setup, or explain them in the setup message and JUDGE-INSTALL Troubleshooting. Set priority per record type (`src/ingest.js`, where records are created). → Design.
7. **Exempt sample robots from "backup overdue"** (`src/machines.js:32`, `src/index.js:89-91`), or tell judges what they'll see after 2 days. → Design; correct during January judging.
8. **Pick the lead bonus (MCP) and make README:36, DEVPOST:12 and JUDGING-PLAN agree.** Add the access-requirement sentence to the MCP write-up. → Presentation, Best MCP.
9. **State the difference from existing backup-compare tools** in DEVPOST "Inspiration" (Innovation fix 1). → Innovation.
10. **Delete the stale claims:**
    - JUDGING-PLAN: portal intake, "Send next sample backup" and the Marketplace target;
    - DATA.md: §3 file path and the §4 integrator/portal row;
    - SPEC.md: mark the portal panel and portal backups "not built";
    - README:59 and DEVPOST:75: "portal / email" approval unless tested.

    → Honesty.
11. **Make the harness development-only**, or add one line in the README noting it is inert in production. → Tech (perception).

### P2: nice to have
12. A stopwatch "before" number for the manual diff of the Robot B backup, only if measured. → Impact.
13. Restored-record column wording ("Found in the backup of <date>"). → Design.
14. One admin-path string everywhere (manifest:117–118 vs README:92). → Design.
15. Add the "who saved it and when" evidence from PolyScope's saved metadata, if the parser already reads `lastSavedIn` and the timestamp. Otherwise put it in "What's next". → Impact, Innovation.
16. Restore-kit comment with the handbook's pendant steps and source. → Design, Impact.
