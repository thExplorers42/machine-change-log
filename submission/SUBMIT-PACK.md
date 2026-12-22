# Submit pack: Robot Log

Paste-ready text for the Devpost form, YouTube and GitHub, prepared on 21 December 2026 against the production install
(version 2.3.0). Nothing in this file has been published. Steps marked **HUMAN** need a person; everything else is
ready. The long form this was cut from is [DEVPOST.md](DEVPOST.md); the judge guide is [JUDGE-INSTALL.md](JUDGE-INSTALL.md).

| Field | Value |
|---|---|
| Project name | Robot Log |
| Elevator pitch | **Robot B changed overnight. Jira already knows.** |
| Category | Apps for Specialized Industries |
| Bonus prizes | Best app with Atlassian MCP (lead), Best Agents |
| Repository | `github.com/thexplorers42/machine-change-log`, **PUSH-READY: yes** (section 7) |
| Install link | **DONE:** [Install Robot Log (production)](https://developer.atlassian.com/console/install/9c4d3b00-b07c-45c7-ae09-b188f42527d3?signature=AYABeHempzzr4T3Oa%2FkH9g8qm0kAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBbQzG9DF%2F3Ya3AX7mdMYLAQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDNidTCPqmDly%2FKf8QQIBEIA7A8HYzGWNo91AIL%2B6yNKQDmEn39e%2FM2L0OBOLfvjBq3eAK0RErNtusGMy%2BtkGfcOEavQ8yK2M8zw%2BU%2FcAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgGHaswS6aFuT9yX9AL%2BbFxjAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMJAJ%2FBH9UhwCGPf6bAgEQgDue9VNCLKZz0pMVSaGyMy4LCyejgbcY8tufPNSrm%2B0lAN6yIYImWrKMLePvJ60g1ykAiuywHwoFx4ZYFgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAaCjmsJo3lc7rjMQXiwwTL4AAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAyN5vgskpvQtGs8SrQCARCAO6GtNKRUo5MMuNGcSc720pbh0%2Bj1ANeb7w2e8XOIZ74vzscOI%2BXH%2F2xwYtCqblvLPmbCp96Mw9vc8E8UAgAAAAAMAAAQAAAAAAAAAAAAAAAAAEKYsedkneepGPVc67LwtVT%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADK%2BRJJWj0baTa5UVrm1fxNCON93eLa2nafg3Z7EyV3e8P4BKGQRjiX9ZNbPw7KkM%2BBz16uxrp2uNeRldrS0%2BseGsyE%3D&product=jira) (section 5) |
| Video | 3:15 film ready on disk, **not uploaded** (section 6) |
| Deadline | 2026-12-22 20:00 UTC. Aim to submit by 19:30. |

## 1. Name and elevator pitch

**Name:** Robot Log

| # | Elevator pitch | Words | Why |
|---|---|---|---|
| 1 | **Robot B changed overnight. Jira already knows.** | 7 | **Pick.** Event and consequence, like "Stop typing and your page burns." One concrete detail (Robot B), the reader's own tool (Jira), and it holds back *how* Jira knows: the backup. Same hook as the film and both thumbnails. |
| 2 | Night shift "fixed" Robot B. Fixed how? | 7 | The film's opening question. Strong, but says nothing about the product. |
| 3 | Robot B's e-stop is unassigned. Who signed off? | 8 | Real stakes from the real record (the emergency-stop inputs show "Not assigned"). Alarming, a little long. |
| 4 | Nobody wrote the change down. The backup did. | 8 | Gives the twist away, which the story should keep. |
| 5 | Who changed the robot? Its backup knows. | 7 | Promises "who", but the app records who *decided*, not who made the change. Misleading. |
| 6 | Someone changed Robot B at 2 a.m. | 7 | Pure suspense, no product. |
| 7 | Track changes, for robots. | 4 | The old pitch: clear, but it leaves no question open. |

## 2. Category and bonus prizes

**Category: Apps for Specialized Industries.** Manufacturing: the users are a plant's controls and safety engineers and
the robot integrator, the app reads Universal Robots' own program and safety files, and it follows machinery-safety
practice (a safety change needs the safety engineer's approval). It is not a general tool for software or business teams.

**Bonus prizes: opt into Best app with Atlassian MCP (lead) and Best Agents.** A submission can win at most one bonus
prize, so opting into both only adds chances. If the form allows one, pick MCP.

Not claimed, because the app doesn't do them: **Teamwork Graph** (no graph connector, no Teamwork Graph API calls) and
**Marketplace** (not submitted for listing; a listed copy would have to be a separate app with licensing, because an app
with licensing can't be installed from a sharing link).

### Bonus write-up: Best app with Atlassian MCP (paste)

> **"What changed on Robot B last night?" The company that built the robot cell asks its own AI, and gets the plant's real answer:** both emergency-stop inputs unassigned, the reduced speed limit tripled, three moves made faster, and whose decision each one is waiting for. Nobody at the plant typed any of it. The robot's nightly backup did.
>
> **It is more than a read-only wrapper around Jira.** Jira alone does not know what a robot backup says. Behind the tools is a comparison of the robot's own files with the configuration that was signed off, a rule with a published source for each safety call, and the plant's decisions with their reasons. So a client can answer questions no ticket answers: asked "Is the robot as we left it?" while the log says *Matches sign-off*, Claude Code replied "Not entirely", because three faster moves had been accepted since.
>
> **How:** Robot Log's `rovo:mcp` module exposes five tools on the Atlassian MCP server: `list-machines`, `get-machine-status`, `get-change-record`, `get-safety-history` and `search-changes`. Each checks that the signed-in user can browse the plant's service project. The one write action stays off MCP on purpose: outsiders ask, the plant's people decide. An open skill, [`skills/robot-log/SKILL.md`](https://github.com/thexplorers42/machine-change-log/blob/main/skills/robot-log/SKILL.md) (MIT), teaches any agent which tool answers which question, and never to call a safety change acceptable.
>
> **Proof:** [real Claude Code sessions](https://github.com/thexplorers42/machine-change-log/blob/main/submission/proof/mcp-agent-run.md) against the production app, with every tool call, the answers and the app's own log lines.
>
> **Judges: the app's MCP tools are off by default. A site admin switches them on at admin.atlassian.com › Apps › Sites ›
> your site › Connected apps › Robot Log › View app details › Tools › Enable tools › Enable.** Endpoint:
> `https://mcp.atlassian.com/forge/9c4d3b00-b07c-45c7-ae09-b188f42527d3`

### Bonus write-up: Best Agents (paste)

> **Robot Log Reviewer** is a Rovo agent for the people who review robot changes. It does the paperwork and never
> makes the decision. It works through six `action` modules: five read actions, and `add-review-note`, which posts an
> internal comment as the user only after they confirm on Rovo's own confirmation card. The reusable `rovo:skill`
> *review-machine-change* packages the review procedure, so other agents on the site can load it, and the actions are
> tools other agents can call. On a record, **Ask Rovo to draft a review note** opens the agent with the record already
> named. Its prompt forbids approving, declining or calling a safety change acceptable. On the production install, a
> drafted note was confirmed ("Yes, post it.", then *Confirm selected*) and posted as an internal comment on MCL-1 at
> 10:04:42 UTC. Production `forge logs`: `Action add-review-note called on MCL-1, Rovo agent, module add-review-note`.

Proof for both: [`proof/mcp-tools-production.txt`](../proof/mcp-tools-production.txt) and
[`proof/rovo-agent-production.txt`](../proof/rovo-agent-production.txt).

## 3. Devpost story (paste into "About the project")

Devpost renders neither Mermaid nor local paths. Upload the images from section 8 through the gallery uploader first,
then replace each `devpost/...` path below with that image's Devpost URL. The sections from Inspiration to What's next
come to about 440 words (What it does about 100); the required statements after **Try it** add about 290.

```markdown
## Inspiration
Robots get changed at the teach pendant at any hour, and nobody writes it down. On the Universal Robots forum, an integrator [wrote](https://forum.universal-robots.com/t/how-do-other-integrators-handle-handing-over-ur-programs-and-passwords-after-sat/43248) in 2026: PolyScope 5 "does not provide a reliable audit trail".

## What it does
![User flow. The night shift changes a robot at the teach pendant and nothing is written down. The nightly backup script also sends the robot's files to Robot Log, which compares them with the configuration signed off at handover and opens a record in Jira Service Management: each difference, why it matters, who decides. A safety change goes to the safety engineer, who approves or declines; a program change goes to the cell owner, who accepts it with a reason. If declined, the next backup proves the robot was put back and closes the record. If approved or accepted, the signed-off configuration and the safety history move forward.](devpost/diagram-user-flow.png)

Robot Log turns the backup a plant already takes into change control in Jira Service Management.

- **One added line** in the nightly backup script. The reply, in 2 to 4 seconds: matches sign-off, or not.
- **A real comparison** of Universal Robots program and safety files. Each difference: signed off → found, why it matters, its source.
- **People decide, not AI.** Safety changes go to Jira Service Management's own approval; program changes need a written reason.
- **The machine proves the restore.** The next matching backup closes the record as *Restored*.
- **Ask it from outside.** The company that built the cell asks its own AI "What changed on Robot B last night?" and gets the real answer through Atlassian MCP.
- **Review it inside.** A Rovo agent drafts the review note; a person confirms before it is posted.

![Machines page: 1 of 2 robots differs from its sign-off. Robot B needs safety sign-off: safety checksum signed off 4170629268, found 2748684593. Two records are open: MCL-1, safety, waiting for approval, and MCL-2, program, under review.](devpost/gallery-1-machines.png)

![The safety record MCL-1 waits for safety sign-off with six safety differences in default.installation: emergency-stop inputs A and B and reduced-mode inputs A and B changed from configurable inputs 0 to 3 to Not assigned, the reduced-mode tool speed limit rose from 0.25 to 0.75 m/s, and the safety checksum changed. Each difference says why it matters and cites the Universal Robots PolyScope 5 handbook. Jira Service Management's approval panel shows Approve and Decline.](devpost/gallery-2-safety-record.png)

![Rovo's Robot Log Reviewer drafts a review note for MCL-1 that lists each change exactly as the record has it. It posts nothing until the person confirms.](devpost/gallery-3-rovo-review-note.png)

![After the decline, a later backup showed Robot B back at its signed-off configuration, so the record closed itself as Restored. Nobody ticked a box.](devpost/gallery-4-restored.png)

![The integrator's own AI client asks the plant's change log through MCP. The answer: MCL-1, safety configuration changed, declined and restored; MCL-2, three linear move speeds raised to 800 mm/s, accepted with a written reason.](devpost/gallery-5-mcp-integrator.png)

## How we built it
A Forge app (Node.js 24, UI Kit) on Jira Service Management: web trigger, queue and comparison engine, records with native approvals, plus a Rovo agent, six actions and five MCP tools. No calls leave Atlassian.

![Architecture. The plant's backup script sends files to the backup address, a Forge web trigger with a token. The Machines page, the record panel and the backup address feed a queue and comparison engine with Universal Robots file parsers and safety rules with sources, backed by Forge storage. A Jira link opens and closes records in Jira Service Management, with a workflow validator and a status trigger. Six actions, five read and one that adds a review note, serve both the Rovo agent Robot Log Reviewer and the Atlassian MCP server, which the integrator's own AI client calls.](devpost/diagram-architecture.png)

## Challenges we ran into
- **Real files are messier than examples.** On the real O2AC programs, a value diff "found" a speed change that was really a MoveL replaced by a MoveJ. Comparing program trees by structure fixed it.
- **Approvals through the API.** Jira Service Management's approval step lives in workflow status properties, so setup builds the workflow, the approval step and the validator in one click.
- **A bug only a walk by hand found.** On production, decisions made in the record panel never reached the app: its status trigger ignores the app's own calls. Fixed in 2.2.0 by queuing panel decisions like Jira's.
- **Search lags.** Records are complete about 8 seconds after a backup, but Jira's search can take 10 to 50 seconds more to list them. The backup reply and the record links don't depend on search.

## Accomplishments that we're proud of
- A closed loop: a declined safety change is closed by the robot's own next backup, not by a checkbox.
- Every safety call shows its rule and published source. No model is involved in it.
- Real robot files: two UR5e robots from Team O2AC's World Robot Summit 2020 solution (MIT): 14 programs, 79 earlier versions and 6 installation files.
- Tested where it runs: 25 unit tests, and the whole journey end to end on live sites (43 of 43 checks on development, 41 of 41 from a clean site, 40 of 40 after a fresh install), then walked by hand on production.

## What's next
Dated sign-off reports for audits under the EU Machinery Regulation, which from 20 January 2027 requires new machinery to "collect evidence" of changes to its software or configuration; then more robot brands.

## Try it
- Install link: [Install Robot Log (production)](https://developer.atlassian.com/console/install/9c4d3b00-b07c-45c7-ae09-b188f42527d3?signature=AYABeHempzzr4T3Oa%2FkH9g8qm0kAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBbQzG9DF%2F3Ya3AX7mdMYLAQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDNidTCPqmDly%2FKf8QQIBEIA7A8HYzGWNo91AIL%2B6yNKQDmEn39e%2FM2L0OBOLfvjBq3eAK0RErNtusGMy%2BtkGfcOEavQ8yK2M8zw%2BU%2FcAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgGHaswS6aFuT9yX9AL%2BbFxjAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMJAJ%2FBH9UhwCGPf6bAgEQgDue9VNCLKZz0pMVSaGyMy4LCyejgbcY8tufPNSrm%2B0lAN6yIYImWrKMLePvJ60g1ykAiuywHwoFx4ZYFgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAaCjmsJo3lc7rjMQXiwwTL4AAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAyN5vgskpvQtGs8SrQCARCAO6GtNKRUo5MMuNGcSc720pbh0%2Bj1ANeb7w2e8XOIZ74vzscOI%2BXH%2F2xwYtCqblvLPmbCp96Mw9vc8E8UAgAAAAAMAAAQAAAAAAAAAAAAAAAAAEKYsedkneepGPVc67LwtVT%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADK%2BRJJWj0baTa5UVrm1fxNCON93eLa2nafg3Z7EyV3e8P4BKGQRjiX9ZNbPw7KkM%2BBz16uxrp2uNeRldrS0%2BseGsyE%3D&product=jira)
- Judge guide, about 15 minutes, no robot needed: https://github.com/thexplorers42/machine-change-log/blob/main/submission/JUDGE-INSTALL.md
- Code: https://github.com/thexplorers42/machine-change-log
- Open MCP skill for outside agents: https://github.com/thexplorers42/machine-change-log/blob/main/skills/robot-log/SKILL.md

## How it meets the Forge requirement
Robot Log is a Forge app ([manifest](https://github.com/thexplorers42/machine-change-log/blob/main/app/manifest.yml)) for Jira Service Management, with Rovo and Atlassian MCP. Its modules: `jira:projectPage` (Machines), `jira:issuePanel` (Machine change), `jira:adminPage` ×2 (setup and settings), `jira:workflowValidator`, `webtrigger` (the backup address), `consumer` with a Forge queue, `trigger` (issue updated), `scheduledTrigger`, `rovo:agent`, `rovo:skill`, `action` ×6 and `rovo:mcp`. Records are Jira Service Management requests with its native approval step. Data stays in Forge storage and Jira, and the app calls nothing outside Atlassian, so it is eligible for Runs on Atlassian. We built it from scratch in December 2026; the commit history shows every step.

## Testing note
Testing needs a Jira Cloud site with Jira Service Management and Rovo. We tested on a Forge demo site (`forge site provision`). A free Cloud developer site has no Rovo: everything except the agent works there. Setup is one click (Settings › Marketplace apps › Robot Log › Set up), then **Add example robots**, so no robot is needed. The MCP tools stay off until a site admin enables them (admin.atlassian.com › Apps › Sites › your site › Connected apps › Robot Log › View app details › Tools › Enable tools).

## AI assistance and data
Built with an AI coding agent (Claude Code), directed by the team; design decisions and their reasons are in DECISIONS.md. In the app, no AI makes a safety call: rules with published sources classify each difference, and Rovo only drafts notes that a person confirms. The demo film's narration is an AI voice (Azure AI Foundry text-to-speech), and its music was synthesised in code. The robot files are real (Team O2AC, MIT licence; Universal Robots factory default, Apache-2.0). The cell names and the timing of the example backups are made up.
```

**Judge instructions** (for the install or testing question on the form, if there is one):

```text
Install link: [Install Robot Log (production)](https://developer.atlassian.com/console/install/9c4d3b00-b07c-45c7-ae09-b188f42527d3?signature=AYABeHempzzr4T3Oa%2FkH9g8qm0kAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBbQzG9DF%2F3Ya3AX7mdMYLAQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDNidTCPqmDly%2FKf8QQIBEIA7A8HYzGWNo91AIL%2B6yNKQDmEn39e%2FM2L0OBOLfvjBq3eAK0RErNtusGMy%2BtkGfcOEavQ8yK2M8zw%2BU%2FcAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgGHaswS6aFuT9yX9AL%2BbFxjAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMJAJ%2FBH9UhwCGPf6bAgEQgDue9VNCLKZz0pMVSaGyMy4LCyejgbcY8tufPNSrm%2B0lAN6yIYImWrKMLePvJ60g1ykAiuywHwoFx4ZYFgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAaCjmsJo3lc7rjMQXiwwTL4AAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAyN5vgskpvQtGs8SrQCARCAO6GtNKRUo5MMuNGcSc720pbh0%2Bj1ANeb7w2e8XOIZ74vzscOI%2BXH%2F2xwYtCqblvLPmbCp96Mw9vc8E8UAgAAAAAMAAAQAAAAAAAAAAAAAAAAAEKYsedkneepGPVc67LwtVT%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADK%2BRJJWj0baTa5UVrm1fxNCON93eLa2nafg3Z7EyV3e8P4BKGQRjiX9ZNbPw7KkM%2BBz16uxrp2uNeRldrS0%2BseGsyE%3D&product=jira)
Full guide (about 15 minutes, no robot needed): https://github.com/thexplorers42/machine-change-log/blob/main/submission/JUDGE-INSTALL.md
Needs a Jira Cloud site with Jira Service Management and Rovo (we used a Forge demo site from `forge site provision`; a free Cloud developer site has no Rovo, and everything except the agent works there).
After install: Settings › Marketplace apps › Robot Log › Set up Robot Log, then Example data › Add example robots, then Send backup 1 of 3.
MCP: the tools are off by default. A site admin enables them at admin.atlassian.com › Apps › Sites › your site › Connected apps › Robot Log › View app details › Tools › Enable tools › Enable. Endpoint: https://mcp.atlassian.com/forge/9c4d3b00-b07c-45c7-ae09-b188f42527d3
```

## 4. Built-with tags

```text
atlassian-forge, jira, jira-service-management, rovo, atlassian-mcp, forge-ui-kit, react, forge-storage, forge-queues, forge-web-triggers, node.js, javascript, fast-xml-parser, fflate
```

All of them are in `app/manifest.yml` or `app/package.json`. Type each one and press Enter.

## 5. Judge install link (DONE)

**DONE:** the production install link is [Install Robot Log (production)](https://developer.atlassian.com/console/install/9c4d3b00-b07c-45c7-ae09-b188f42527d3?signature=AYABeHempzzr4T3Oa%2FkH9g8qm0kAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBbQzG9DF%2F3Ya3AX7mdMYLAQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDNidTCPqmDly%2FKf8QQIBEIA7A8HYzGWNo91AIL%2B6yNKQDmEn39e%2FM2L0OBOLfvjBq3eAK0RErNtusGMy%2BtkGfcOEavQ8yK2M8zw%2BU%2FcAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgGHaswS6aFuT9yX9AL%2BbFxjAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMJAJ%2FBH9UhwCGPf6bAgEQgDue9VNCLKZz0pMVSaGyMy4LCyejgbcY8tufPNSrm%2B0lAN6yIYImWrKMLePvJ60g1ykAiuywHwoFx4ZYFgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAaCjmsJo3lc7rjMQXiwwTL4AAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAyN5vgskpvQtGs8SrQCARCAO6GtNKRUo5MMuNGcSc720pbh0%2Bj1ANeb7w2e8XOIZ74vzscOI%2BXH%2F2xwYtCqblvLPmbCp96Mw9vc8E8UAgAAAAAMAAAQAAAAAAAAAAAAAAAAAEKYsedkneepGPVc67LwtVT%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADK%2BRJJWj0baTa5UVrm1fxNCON93eLa2nafg3Z7EyV3e8P4BKGQRjiX9ZNbPw7KkM%2BBz16uxrp2uNeRldrS0%2BseGsyE%3D&product=jira), pasted into `JUDGE-INSTALL.md` step 1, `README.md` and the install row
in `DEVPOST.md`. How it was made:

1. Open the app's distribution page:
   <https://developer.atlassian.com/console/myapps/9c4d3b00-b07c-45c7-ae09-b188f42527d3/manage/distribution>
   (or developer.atlassian.com › Developer console › Robot Log › Distribution).
2. **Edit**, set the distribution status to **Sharing**, and answer the vendor, privacy and security questions. The facts
   for the answers:
   - **Personal data:** the app stores Atlassian account IDs and display names of the people who upload a backup or
     decide on a record, with the reasons they type. They are kept in the app's Forge storage and in the site's own Jira
     (record comments and issue properties).
   - **Data leaving Atlassian:** none. No external fetch permissions, no outside AI, eligible for Runs on Atlassian.
   - **Scopes:** `read:jira-work`, `write:jira-work`, `read:jira-user`, `manage:jira-configuration`,
     `manage:jira-project`, `read:servicedesk-request`, `write:servicedesk-request`, `manage:servicedesk-customer`,
     `read:requesttype:jira-service-management`, `write:requesttype:jira-service-management`, `storage:app`.
3. Save. Under **Installation link**, choose environment **Production** and product **Jira**, then copy the link.
4. Open it once in a private window to check it shows Atlassian's install screen for Robot Log.
5. Paste it into the Devpost "Try it out" links, the story's **Try it** list, the judge instructions above,
   `submission/JUDGE-INSTALL.md` step 1, `README.md` section "1. Install" and the install row of `submission/DEVPOST.md`.
   Commit and push to `main`.
6. Don't submit the app for a Marketplace listing while judges install it through this link.

## 6. Video

**Status: the film is finished and on disk. NOT uploaded:** the coordinator said no YouTube for now.

| | |
|---|---|
| File | `submission/film/machine-change-log.mp4` (kept out of git by `.gitignore`; a backup copy is in `.dev/film-backup/`, also ignored) |
| Length | 3:14.9 (194.9 s), under the 5-minute limit |
| Format | 1920 × 1080, 30 fps, H.264 with AAC 48 kHz stereo, about 2 Mb/s |
| Size | 49.2 MB (49,227,391 bytes) |
| Loudness | −16.1 LUFS integrated, true peak −1.3 dBFS |
| Thumbnail | `submission/devpost/youtube-thumbnail-1280x720.png` (the film's own thumbnail, a frame at 1:02.6 that gives nothing of the twist away) |
| Subtitles | `submission/film/narration.srt` (36 cues), to upload under Subtitles |

**TITLE**

```text
Robot Log · What changed on Robot B last night?
```

**DESCRIPTION**

```text
Seven in the morning, the night shift's note says "Robot B kept stopping. Fixed it." Robot Log turns the backups a plant already takes into change records in Jira Service Management: what changed since sign-off, in which file, by which rule, with safety changes sent to the safety engineer for approval. Rovo drafts the review note, Jira's workflow asks for a reason, and the next backup proves a restore and closes the record by itself. Built on Forge, with a Rovo agent and tools on the Atlassian MCP server.

Code and judge guide: https://github.com/thexplorers42/machine-change-log
Built for Codegeist 2026 on Atlassian Forge.

Disclosures: the narration is an AI voice (Azure AI Foundry text-to-speech) and the music is original, generated in code. The cell, people and clock times are dramatised; the robot files are real (O2AC, MIT licence; Universal Robots factory default, Apache-2.0), and every app screen, reply, Rovo draft and MCP answer is real output from the production app. Clicks and typing were scripted and the pointer was drawn in afterwards; waits are shortened and one scroll is slowed. The integrator's assistant is Claude Code connected to the app's MCP tools. Names are blurred.
```

**CREDITS** (append to the description)

```text
Credits
Narration: AI voice, Azure AI Foundry text-to-speech (gpt-4o-mini-tts, voice "sage").
Music and interface sounds: original, synthesised in code; no samples or third-party music.
Robot files: Team O2AC, World Robot Summit 2020 (github.com/o2ac/o2ac-ur), MIT licence; Universal Robots factory-default installation, Apache-2.0.
Fonts: Inter and JetBrains Mono, SIL Open Font License.
On screen: Claude Code as the integrator's AI client, connected to the app's MCP tools.
```

**YouTube settings (HUMAN, when uploading is allowed):** not made for kids. Altered content: **No** (screen
recordings and an AI narration voice; no realistic synthetic people, places or events; disclosed in the description).
Visibility: the Codegeist rules ask for a video "public on YouTube", so choose **Public**. Unlisted also embeds on Devpost,
but the rules say public. A custom thumbnail needs a phone-verified channel. Then paste the `youtu.be` link into the
Devpost video field, `README.md` ("Demo video: link added when published"), the Film line of
`submission/film/NOTES.md` and the demo-video row of `submission/DEVPOST.md`.

**Before uploading:** nobody has watched the film in real time with sound yet (NOTES.md, "Not done"). Watch it once.
One known nit: the architecture card near the end uses the earlier diagram, whose Jira Service Management box also says
"email". The repository's diagram was re-rendered from the README without it.

## 7. Repo readiness

**Proposed repo:** `thexplorers42/machine-change-log`, public at https://github.com/thexplorers42/machine-change-log

**PUSH-READY: yes.** Why:
- **No secrets in any commit on `main`.** The full-history scan found no `.env`, tokens, keys, real people's emails or
  the Forge account email. The web-trigger URLs in the history are placeholders. OCR of every image on `main` found no
  names, emails or site addresses. The only identity in the history is the commit author line, left as it is, as in the
  team's earlier public repos.
- **No video in the history.** The 47 MB film MP4 was dropped from all of `main`'s history with git-filter-repo
  (`--refs main`), and `.gitignore` now keeps videos and raw film audio out. The largest file on `main` is 1.1 MB
  (`submission/film/frames/contact-sheet.png`).
- **Sets up from scratch.** The README's "1. Install" goes from `git clone https://github.com/thexplorers42/machine-change-log`
  through `npm install`, `forge register`, `forge deploy` and `forge install`; the scripts read credentials from an env
  file outside the repository (`MCL_ENV_FILE`). No absolute local paths in tracked files.
- **MIT `LICENSE`** (Copyright (c) 2026 the Robot Log contributors), matching `app/package.json`.
- **Still green:** 22 of 25 unit tests pass after the rewrite (`cd app && npm test`).

**History rewrite (done locally, nothing pushed):**

| Commit | Before | After |
|---|---|---|
| Demo film | `56063d3` | `f89f207` (the same commit without the MP4) |
| Get the repository ready to be public | `8e05e5b` | `7095887` |
| Earlier commits | unchanged | unchanged |

`backup/pre-public` (at `56063d3`) keeps the old history, MP4 included. **Never push it**, and never push `refs/t3/*`
(T3 checkpoints). Push `main` only.

Notes, no action needed:
- Older commits contain a local home-directory path in two scripts' `source` lines. It is not a secret; it is fixed at HEAD.
- `data/sources/o2ac/COPY-UR-SCRIPTS.sh` is Team O2AC's own backup script (MIT, already public upstream), kept for
  provenance. It contains Universal Robots' published factory-default root password for robots on a private network.
  It is not a credential of ours.

**Push (coordinator):**

```sh
cd apps/machine-change-log
git status --short          # expect nothing to commit
gh repo create thexplorers42/machine-change-log --public --source . --remote origin
git push -u origin main     # main only: never --all, --mirror or --tags
gh repo view thexplorers42/machine-change-log --json owner,visibility -q '.owner.login + " " + .visibility'
gh api repos/thexplorers42/machine-change-log/contents/submission/film -q '.[].name'   # no .mp4 in the list
```

Optional, after the push:

```sh
gh repo edit thexplorers42/machine-change-log \
  --description "Robot backups become change records in Jira Service Management. Forge app with a Rovo agent and MCP tools." \
  --add-topic atlassian-forge --add-topic jira-service-management --add-topic rovo --add-topic mcp \
  --add-topic universal-robots --add-topic codegeist
```

## 8. Images

All in `submission/devpost/`, made with Pillow from real screens of the production install (names blurred by
`scripts/gallery.sh`) and real frames of the film, plus the README's own Mermaid diagrams rendered to PNG. No mock-ups.
Each image was looked at scaled to 320 px wide and read by OCR: no names, emails or site addresses.

| File | Size | Made from | Use, and caption |
|---|---|---|---|
| `devpost-thumbnail-1500x1000.png` | 1500 × 1000, 227 KB | `screens/03-safety-record.png` and `screens/01-machines.png` | Devpost thumbnail: "What changed on Robot B last night?" |
| `youtube-thumbnail-1280x720.png` | 1280 × 720, 182 KB | `film/thumbnail.png` (frame at 1:02.6) | YouTube thumbnail |
| `gallery-1-machines.png` | 1400 × 716, 155 KB | `screens/01-machines.png` | Gallery 1: "One robot changed overnight. Jira knows." |
| `gallery-2-safety-record.png` | 1400 × 1113, 371 KB | `screens/04-safety-panel.png` | Gallery 2: "Six safety settings changed. Each one sourced." |
| `gallery-3-rovo-review-note.png` | 1400 × 1113, 322 KB | `screens/05-rovo-review-note.png` | Gallery 3: "Rovo writes the review note. You confirm." |
| `gallery-4-restored.png` | 1400 × 1113, 350 KB | `screens/10-restored.png` | Gallery 4: "The next backup closes the record." |
| `gallery-5-mcp-integrator.png` | 1400 × 995, 570 KB | `film/frames/k171.90-mcp-answer.png` | Gallery 5: "The integrator asks from their own AI client." |
| `diagram-user-flow.png` | 1400 × 1788, 356 KB | README Mermaid, user flow | Gallery 6 and the story's first image: "The backup the plant already takes is the record." |
| `diagram-architecture.png` | 1400 × 1407, 231 KB | README Mermaid, architecture | Gallery 7 and "How we built it": "How it is built on Forge" |

Upload the gallery in the order above. The story reuses the same images, with the alt text written in section 3.

## 9. Final checklist

Done:
- [x] Seven pitches, one picked; category; two bonus write-ups, including the line telling judges to enable MCP tools.
- [x] Story cut to the skill's lengths, with the Forge requirement, testing note and AI disclosure; every number traced
      in the table below.
- [x] Nine images from real screens, film frames and the README diagrams, checked at 320 px and by OCR.
- [x] Repo push-ready: MP4 gone from `main`'s history, MIT licence, video ignore rules, portable scripts, the README
      clone line on `thexplorers42`, the architecture diagram re-rendered without its stale label, and the
      "122 earlier versions" figure corrected to the real 79 in README.md, DATA.md and DEVPOST.md.
- [x] 22 of 25 unit tests pass after the history rewrite.

Needs a person:
- [x] **DONE:** share the install link (section 5) and paste it everywhere listed there.
- [ ] **Coordinator:** create the repo and push `main` only (section 7).
- [ ] **HUMAN:** watch the film once, end to end, with sound.
- [ ] **HUMAN, when YouTube is allowed:** upload (section 6) as Public, set the thumbnail and subtitles, and paste the link
      into Devpost, `README.md`, `NOTES.md` and `DEVPOST.md`.
- [ ] **HUMAN:** fill in the Devpost form: name, pitch, story (gallery upload first, then swap the paths for Devpost
      URLs), built-with tags, category, both bonus prizes with their write-ups, video, try-it links, judge instructions,
      and the Official Rules and Terms boxes.
- [ ] **HUMAN:** invite the teammate on Devpost (hackathon-submit skill, section 5) and ask them to accept before the
      deadline.
- [ ] **HUMAN:** submit before 2026-12-22 20:00 UTC, then check that **My projects** shows it as Submitted exactly once.
- [ ] During judging: no breaking deploys to production, and no pushes to the repo unless the user asks.

## Number sources

| Claim | Source |
|---|---|
| 1 of 2 robots differs from its sign-off; 1 needs safety sign-off; MCL-1 safety, MCL-2 program | `screens/01-machines.png` |
| 6 safety differences: emergency-stop and reduced-mode inputs (channels A and B) "Not assigned", reduced-mode tool speed 0.25 → 0.75 m/s, checksum 4170629268 → 2748684593 | `screens/04-safety-panel.png`, `screens/10-restored.png`; measured on the files in `DATA.md` |
| Three linear moves raised to 800 mm/s (from 600, 600 and 250) | `DATA.md`; `film/frames/k171.90-mcp-answer.png` |
| Reply in 2 to 4 s; records complete about 8 s (7.9 s) after the backup; search lists them 10 to 50 s later | [`proof/timing.txt`](../proof/timing.txt) |
| 25 unit tests | `cd app && npm test`, run on 21 Dec 2026 after the history rewrite: 22 pass, 0 fail |
| 43 of 43, 41 of 41, 40 of 40 end-to-end checks | [`proof/e2e-final.txt`](../proof/e2e-final.txt), [`proof/e2e-clean-site.txt`](../proof/e2e-clean-site.txt), [`proof/e2e-fresh-install.txt`](../proof/e2e-fresh-install.txt) |
| Five MCP tools called from an outside client on production; `search-changes` log line | [`proof/mcp-tools-production.txt`](../proof/mcp-tools-production.txt) |
| Rovo draft, "Yes, post it.", *Confirm selected*, internal comment on MCL-1 at 10:04:42 UTC; `add-review-note` log line | [`proof/rovo-agent-production.txt`](../proof/rovo-agent-production.txt) |
| Panel-decision bug found on the production walk, fixed in 2.2.0 | [`proof/production-walkthrough.txt`](../proof/production-walkthrough.txt) |
| Module list, six actions, five MCP tools, scopes, no external permissions, Node.js 24 | [`app/manifest.yml`](../app/manifest.yml) |
| Production version 2.3.0, Runs on Atlassian eligible | [`DONE.md`](../DONE.md), [`STATUS.md`](../STATUS.md) |
| 14 programs, 79 earlier versions, 6 installation files | counted in `data/sources/o2ac/` (79 `.oldN` files; the upstream repository has the same 79 for these 14 programs) |
| Film 3:14.9, 49.2 MB, 1920 × 1080 at 30 fps; −16.1 LUFS, true peak −1.3 dBFS | ffprobe on the MP4; `film/NOTES.md` ("Checks on the final cut") |
| UR forum quote, 2026 | the forum thread linked in the story; also quoted in `README.md` |
| EU Machinery Regulation 2023/1230, Annex III 1.1.9, applies from 20 January 2027 | [Regulation (EU) 2023/1230](https://eur-lex.europa.eu/eli/reg/2023/1230/oj); `EVIDENCE.md` |
