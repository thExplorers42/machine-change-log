# Devpost submission text: Robot Log

> The short, paste-ready version for the Devpost form (story, pitch, bonus write-ups, images) is
> [SUBMIT-PACK.md](SUBMIT-PACK.md). This file is the long form it was cut from.

Copy each part into the matching Devpost field. Devpost does not render Mermaid, so the story uses the PNG
diagrams in `submission/diagrams/` and the screenshots in `submission/screens/` (upload them where the story
says *[image: …]*). Placeholders in angle brackets are filled in at submission time.

| Field | Value |
|---|---|
| Project name | Robot Log |
| Elevator pitch (200 characters) | What happened to your robot last night? |
| Category | Apps for Specialized Industries |
| Bonus prize | Best app with Atlassian MCP, and Best Agents (write-ups for both below) |
| Install link | [Install Robot Log (production)](https://developer.atlassian.com/console/install/9c4d3b00-b07c-45c7-ae09-b188f42527d3?signature=AYABeHempzzr4T3Oa%2FkH9g8qm0kAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBbQzG9DF%2F3Ya3AX7mdMYLAQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDNidTCPqmDly%2FKf8QQIBEIA7A8HYzGWNo91AIL%2B6yNKQDmEn39e%2FM2L0OBOLfvjBq3eAK0RErNtusGMy%2BtkGfcOEavQ8yK2M8zw%2BU%2FcAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgGHaswS6aFuT9yX9AL%2BbFxjAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMJAJ%2FBH9UhwCGPf6bAgEQgDue9VNCLKZz0pMVSaGyMy4LCyejgbcY8tufPNSrm%2B0lAN6yIYImWrKMLePvJ60g1ykAiuywHwoFx4ZYFgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAaCjmsJo3lc7rjMQXiwwTL4AAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAyN5vgskpvQtGs8SrQCARCAO6GtNKRUo5MMuNGcSc720pbh0%2Bj1ANeb7w2e8XOIZ74vzscOI%2BXH%2F2xwYtCqblvLPmbCp96Mw9vc8E8UAgAAAAAMAAAQAAAAAAAAAAAAAAAAAEKYsedkneepGPVc67LwtVT%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADK%2BRJJWj0baTa5UVrm1fxNCON93eLa2nafg3Z7EyV3e8P4BKGQRjiX9ZNbPw7KkM%2BBz16uxrp2uNeRldrS0%2BseGsyE%3D&product=jira) |
| Demo video | `<YouTube link>` |
| Repository | `<repository link>` |
| Built with | atlassian-forge, jira-service-management, rovo, atlassian-mcp, forge-ui-kit, forge-storage, forge-queues, forge-web-triggers, jira-workflow-validators, node.js, javascript |

## Image gallery (upload in this order, with these captions)

| # | File | Caption |
|---|---|---|
| 1 | `diagrams/user-flow.png` | The journey: the nightly backup becomes a Jira Service Management record, and people decide. |
| 2 | `screens/01-machines.png` | Machines: every robot against its signed-off configuration, the morning after Robot B's night backup. |
| 3 | `screens/04-safety-panel.png` | The safety record: each difference, why it matters and its published source. It waits for the safety engineer. |
| 4 | `screens/05-rovo-review-note.png` | Rovo's Robot Log Reviewer drafts the review note. It posts only after the person confirms. |
| 5 | `screens/07-program-decision.png` | A program change: accept it with a reason, ask for a restore, or send it for safety sign-off. |
| 6 | `screens/09-restore-kit.png` | Declined: the signed-off files come back attached as a restore kit. |
| 7 | `screens/10-restored.png` | The next backup matches sign-off, so the record closes itself as Restored. Nobody ticks a box. |
| 8 | `screens/12-robot-b-timeline.png` | Robot B's history: the whole story, with who decided what and why. |
| 9 | `screens/13-backup-address.png` | One line added to the backup script the plant already runs (the address is a placeholder here). |
| 10 | `diagrams/architecture.png` | How it is built: Forge web trigger, queue and comparison engine, JSM approvals, a Rovo agent and MCP tools. |

All screens are from the production install on the live demo site, taken by `scripts/gallery.sh`: the account's
name and initials are blurred, the backup address is replaced with a placeholder, and Jira's top bar and sidebar are
cropped off.

---

## Inspiration

Seven in the morning, a controls engineer reads the night shift's handover note: *"Robot B kept stopping. Fixed it."*
Fixed it how? Collaborative robots are changed at the teach pendant, at any hour, by whoever is on shift. Nothing
writes the change down.

The people who live with this say so in public. On the Universal Robots forum, an integrator wrote in 2026 that
"PolyScope 5 does not provide a reliable audit trail showing who accessed the robot or what changes were made", and
described the workaround: "We take a backup and I personally use the Diff Folders extension in vscode to quickly
compare two /programs folders." Integrators ask plants to sign liability waivers before they hand over the safety
password, because after handover nobody can say what changed.

The law is moving the same way. From **20 January 2027**, during this hackathon's judging, new machinery in the EU
must "collect evidence of a legitimate or illegitimate intervention in the software or a modification of the software
installed ... or its configuration" (Machinery Regulation (EU) 2023/1230, Annex III 1.1.9). That duty falls on the
machine and its manufacturer, and on whoever substantially modifies it. Plants and integrators who change robots after
handover have every reason to keep the same evidence.

Change control usually means a form you fill in before you change anything. Nobody fills in a form at two in the
morning. But almost every plant already backs its robots up every night. **That backup already knows what changed.
What if the backup was the record?**

Version-control tools for automation already back up robot and PLC projects and compare versions, in a system of
their own. Robot Log adds no new system: it turns the backup the plant already takes into change control in
the Jira Service Management the company already runs, with the rule and source for every safety call, the safety
engineer's approval, and a restore that the next backup verifies.

## What it does

*[image: diagrams/user-flow.png]*

Robot Log turns the robot backups a plant already takes into change records in Jira Service Management,
and leaves every decision to people.

1. **One added line.** The plant's nightly backup script sends the robot's files to the app's backup address (or
   someone uploads a backup on the Machines page). The reply says at once whether the robot matches its
   signed-off configuration. The first backup of a robot becomes its signed-off configuration.
2. **A real comparison.** The app reads Universal Robots e-Series files: programs (`.urp`) and the installation
   file (`.installation`) that holds the safety configuration. Program trees are aligned by structure, so a raised
   speed, a moved waypoint, a replaced move and a renamed waypoint are each reported as what they are.
3. **A record, not a diff.** Each difference is written as "setting: signed off → found", with why it matters and
   the rule and published source behind it. Safety differences open a safety record that goes straight to
   Jira Service Management's own approval; program differences open a record for the cell owner. The found files
   are attached. In our runs both records were complete about 8 seconds after the backup was sent.
4. **People decide.** The safety engineer approves or declines in the native approval panel (in Jira or the
   portal). The cell owner accepts a program change with a reason; the workflow refuses "Accepted into baseline"
   without one.
5. **The machine proves the restore.** Declining attaches the signed-off files as a restore kit. When a later
   backup matches sign-off again, the app says so on the record and closes it as **Restored**. Nobody ticks a box.
6. **History that answers questions.** Approved changes move the signed-off configuration forward and join the
   machine's safety configuration history. The **Machines** page shows every robot against its sign-off. The Rovo
   agent *Robot Log Reviewer* answers "what changed on Robot B since sign-off?" and drafts review notes; an
   integrator's own AI client can ask the same through MCP.

*[image: screens/01-machines.png]* The Machines page after Robot B's night backup.

*[image: screens/04-safety-panel.png]* The safety record: what changed, why it matters, and the source for each rule.

*[image: screens/05-rovo-review-note.png]* Rovo drafts the review note; it posts nothing until the person confirms.

*[image: screens/10-restored.png]* The next backup shows Robot B back at sign-off, and the record closes as Restored.

No AI decides anything about safety. A difference is a safety difference because of which setting changed, by a
rule with a published source (a section of the Universal Robots PolyScope 5 handbook or manual, or of the
regulation). Rovo answers questions and drafts paperwork.

**The data is real.** The example robots use the `/programs` folders of two real UR5e robots from Team O2AC's World
Robot Summit 2020 solution (MIT licence): 14 programs, 79 earlier versions saved by the robot, and 6 installation
files with their safety configurations, plus Universal Robots' own factory-default installation (Apache-2.0). Only
the cell names and the order and times in which the example backups arrive are made up.

## How we built it (the technology requirement)

Robot Log is a Forge app (Node.js 24, UI Kit) for Jira Service Management, with a Rovo agent and Atlassian
MCP tools. Everything runs on Forge, and the app makes no calls outside Atlassian, so it is eligible for
**Runs on Atlassian**.

*[image: diagrams/architecture.png]*

| Forge module | What it does in the product |
|---|---|
| `webtrigger` | The backup address. Takes a zip, tar.gz or single files (base64, up to 3 MB) with a per-site token, compares at once and answers in one plain line. Static responses keep it Runs on Atlassian eligible. |
| `consumer` + Forge queue | Compares backups one machine at a time, in arrival order, and opens or updates records. Idempotent, because delivery is at least once. |
| `jira:adminPage` (×2) | Setup in one button (service project, request type, workflow with an approval step and a validator, backup address), token, backups per day, example robots, safety approvers, overdue threshold. Also the app's *Get started* page. |
| `jira:projectPage` | **Machines**: every robot against its sign-off, with a drawn history (UI Kit Frame), differences, activity and sign-off history per machine. Shown only in the app's own project. |
| `jira:issuePanel` | **Machine change** on each record: where it stands, the differences, why they matter, the decision. Shown only on the app's records. |
| `jira:workflowValidator` | "Accepted into baseline" needs a recorded reason; safety records can only be accepted through the approval. |
| `trigger` (issue updated) | Reacts to status changes, so a board drag, the approval panel and the panel's buttons all have the same effect. |
| `scheduledTrigger` | Flags robots whose backups stopped arriving. |
| `rovo:agent`, `rovo:skill`, `action` ×6 | The agent *Robot Log Reviewer*, the reusable skill *review-machine-change*, five read actions and one write action. |
| `rovo:mcp` | The five read actions as Atlassian MCP tools. |

Under the modules:

- **Parsers for the real vendor files.** `.urp` programs are gzip-compressed XML trees of moves, waypoints, speeds and
  accelerations; `.installation` files hold the safety configuration as INI sections inside XML, with its checksum,
  payload, tool centre point and safe home position.
- **A structural diff.** Programs are compared as trees, not text. On the real files a naive value scan "finds" a speed
  change that is really a MoveL replaced by a MoveJ; the engine reports the replaced move.
- **Rules with sources.** Every rule carries the source it relies on, shown on the record: safety limits, joint limits,
  planes, tool, safety I/O, checksum, payload, TCP, safe home and robot software are safety; speeds, waypoints, paths,
  logic and startup are program; names and comments are information only.
- **Native Jira Service Management.** Records are service requests of type *Machine change*; safety records use JSM's
  own approval step (configured through workflow status properties); decisions are Jira statuses, so Jira stays the
  single source of truth.
- **Tested.** 22 unit tests (the engine on the real files, the agent's filters and the machine states); an end-to-end
  script runs the whole journey on a live site through the backup address and Jira REST (43 of 43 checks on the
  development install, 40 of 40 after a fresh install); a rehearsal of the demo order (11 of 11). `forge lint` is
  clean. Then the judge guide was **walked by hand on the production install**, in the real Jira UI, from setup to an
  approval in the customer portal ([`proof/production-walkthrough.txt`](../proof/production-walkthrough.txt)).

## Bonus: Best app with Atlassian MCP

**"What changed on Robot B last night?" The company that built the robot cell asks its own AI, and gets the plant's real answer:** both emergency-stop inputs unassigned, the reduced speed limit tripled, three moves made faster, and whose decision each one is waiting for. Nobody at the plant typed any of it. The robot's nightly backup did.

**It is more than a read-only wrapper around Jira.** Jira alone does not know what a robot backup says. Behind the tools is a comparison of the robot's own files with the configuration that was signed off, a rule with a published source for each safety call, and the plant's decisions with their reasons. So a client can answer questions no ticket answers: asked "Is the robot as we left it?" while the log says *Matches sign-off*, Claude Code replied "Not entirely", because three faster moves had been accepted since. The full sessions: [`proof/mcp-agent-run.md`](proof/mcp-agent-run.md).

**The use case is across companies.** The integrator who built a robot cell is called back months later. Before
touching anything, they want to know what changed since handover. Today they ask for a backup and diff folders.
With Robot Log, a site admin of the plant enables the app's MCP tools once, and the integrator's own AI
client (Claude, Cursor or any MCP client) asks the plant's change log directly, under an Atlassian account the plant
controls, with that account's permissions. What the integrator needs is an account on the plant's site that can
browse the Machine changes project; the plant grants that access and can revoke it at any time.

- **`rovo:mcp` with five read tools:** `list-machines`, `get-machine-status`, `get-change-record`,
  `get-safety-history`, `search-changes`. They are the same `action` modules the Rovo agent uses, so both answer
  from one implementation.
- **Permissions are the user's.** Every tool checks that the signed-in user can browse the plant's service project
  before it answers. The write action (`add-review-note`) is deliberately not exposed over MCP: outside clients read,
  people inside the plant decide.
- **Forgiving inputs.** Machines can be named by name, id or serial number; filters accept labels as people say them
  ("Needs safety sign-off", "declined"); an unknown filter answers with everything and a note, never with a silent
  empty list. We found that case by calling the tools from a real client, fixed it and added tests.
- **An open skill for outside agents:** [`skills/robot-log/SKILL.md`](../skills/robot-log/SKILL.md) (MIT) tells any agent how to
  connect and gives recipes: "What changed on Robot B since our SAT?", "Before the service visit: is the cell as we
  left it?", "Who approved the payload change on Robot A?", plus rules such as never calling a safety change minor.
- **Proven from an outside client, on the production install.** We called all five tools from an MCP client built on
  the official MCP TypeScript SDK (Streamable HTTP, OAuth 2.1 with dynamic client registration) against the app's
  endpoint. `search-changes` answered who accepted the program change and why, and which safety change was declined
  and then restored. The calls and the matching production `forge logs` lines are in
  [`proof/mcp-tools-production.txt`](../proof/mcp-tools-production.txt), for example: `Action get-machine-status
  called, no Rovo agent in context, module get-machine-status (context keys: cloudId,moduleKey,userAccess)`.

**Judges:** the MCP tools are off by default on each site. An admin enables them at **admin.atlassian.com › Apps ›
Sites › your site › Connected apps › Robot Log › View app details › Tools › Enable tools › Enable**. The endpoint is
`https://mcp.atlassian.com/forge/9c4d3b00-b07c-45c7-ae09-b188f42527d3`.

## Bonus: Best Agents

**Robot Log Reviewer** is a Rovo agent for the people who review robot changes. It does the paperwork and
never makes the decision.

- **Grounded in tools, not guesses.** Six `action` modules: five read actions (`list-machines`,
  `get-machine-status`, `get-change-record`, `get-safety-history`, `search-changes`) and one write action,
  `add-review-note`, which posts an internal comment on the record **as the user** after the user confirms on
  Rovo's own confirmation card.
- **A reusable skill.** `rovo:skill` *review-machine-change* packages the review procedure (fetch the record, check
  whether the robot has been put back, read the safety history, draft the note in a fixed format, post only on
  request). Any other Rovo agent on the site can load it, and the actions are reusable tools for other agents too.
- **Context-aware.** On a record, the panel's **Ask Rovo to draft a review note** opens Rovo chat with this agent and
  the record already named. The actions also read the issue in context, so "draft a review note for this change
  record" works without a key.
- **Notes that keep their shape.** The agent writes Markdown; the app converts it into Atlassian Document Format
  (headings, bullet and numbered lists, bold labels, code), so the posted note reads like a person wrote it in Jira.
- **Guard rails.** The prompt forbids changing a category, saying a safety change is acceptable, approving or
  declining anything, or giving a safety or compliance verdict; the agent quotes settings and values exactly as the
  record has them. Every action checks the user's access to the service project.
- **Proven on the production install.** Questions answered in Rovo chat, and the full draft → confirm → post flow
  from the record panel, with every action call in production `forge logs`:
  [`proof/rovo-agent-production.txt`](../proof/rovo-agent-production.txt), for example `Action add-review-note called
  on MCL-1, Rovo agent, module add-review-note (context keys: jira,agentId,accountId,...)`.

## Challenges we ran into

- **Real files are messier than examples.** On the real O2AC programs, a text or value diff reported a "speed change"
  that was really a MoveL replaced by a MoveJ, and renamed waypoints looked like deleted ones. Aligning program trees
  by structure fixed both.
- **Approvals through the API.** Jira Service Management's approval step lives in workflow status properties. Setup
  builds the workflow, the approval step and the validator in one button, and leaves anything that already exists
  untouched.
- **At-least-once delivery.** Queue events can arrive twice or out of order. Records are keyed by machine and unit, a
  machine never has more than one open safety and one open program record, and older backups that arrive late are
  stored but not compared.
- **Panels everywhere.** On a site with many apps, issue panels show on every project unless limited. Ours show only
  on the app's own records (issue property display condition) and the Machines page only in its own project.
- **A decision Jira did not report back.** Walking the judge guide by hand on production, accepting a change from the
  record panel moved the Jira status, but the next backup still treated the change as new. The panel changes the
  status through the app's own call, and the app's status trigger ignores events its own calls cause (so its updates
  never loop back), so the app never heard about the decision. Our end-to-end tests had decided through Jira REST,
  which the trigger does see. The panel now hands its decision to the same per-machine queue as a decision made in
  Jira, and each status change is handled once.
- **Search lags.** Records exist in Jira about 8 seconds after a backup, but Jira's search can take 10 to 50 seconds
  more to list them in queues (`proof/timing.txt`). The backup reply and the record links do not depend on search.

## Accomplishments that we're proud of

- A closed loop: a declined safety change is closed by the machine's own next backup, not by a checkbox.
- Every safety call on a record shows its rule and source, and no model is involved in it.
- It runs on real robot files end to end, and a fresh install on a clean site passes the whole journey.
- The plant does almost nothing new: one line in a script it already has, and decisions in Jira screens people
  already use.

## What we learned

- The best place to capture a change is where it already leaves a trace. A form asks people to remember; a backup
  doesn't forget.
- Practitioners are happy for software to do the paperwork and wary of software that judges safety. Rules with
  sources for the judgement, and an agent for the writing, fits how they work.
- Jira Service Management already has most of what change control needs (requests, approvals, portal, statuses).
  The app's job is to feed it facts.

## What's next

- The starting point: today a robot's first backup becomes its signed-off configuration. Next, the engineer confirms its
  safety checksum against the handover paper.
- Silence: today a robot whose backups stop is marked overdue. Next, someone is told.
- When the change was made: if a plant's backup also carries the robot's own log, the record can show when the
  change was saved on the pendant. A time window, not a name.
- The right person at the right hour: approver groups per cell, and an alert for findings such as an unassigned
  emergency-stop input, so someone hears about it at the start of the shift, not when they next open Jira.
- More robot families: other vendors' backup formats need their own parsers and rules; the record, approval and
  agent layers stay the same.
- Assets: link each robot to its Jira Service Management Assets object, so a change record sits next to the
  machine's other service history.
- Signed sign-off: export the safety configuration history as a dated report for audits under the Machinery
  Regulation.
- A Marketplace listing once the app has been used on a real cell.

## Try it

1. Install from the install link above on a Jira Cloud site with Jira Service Management (Rovo is needed for the
   agent).
2. **Settings (⚙) › Marketplace apps › Robot Log** (in the sidebar's Apps list) **› Set up Robot
   Log**, then **Example data › Add example robots**.
3. **Send backup 1 of 3** and open the two new records in the **Machine changes** project. Decline the safety
   record, then **Send backup 2 of 3**: the record closes itself as *Restored*.
4. Ask the Rovo agent *Robot Log Reviewer* "Which machines differ from their signed-off configuration?", or use
   **Ask Rovo to draft a review note** on a record.
5. MCP: enable the tools as described above, then connect any MCP client to the endpoint.

Full steps: `submission/JUDGE-INSTALL.md` in the repository.

## Disclosures

- **Data:** the robot files are real (O2AC UR5e robots, MIT; Universal Robots factory default, Apache-2.0). The
  cell names, people and the times of the example backups are made up.
- **AI assistance:** built with an AI coding agent (Claude Code), directed by the team. Design decisions and their
  reasons are in `DECISIONS.md`.
- **Video:** the narration is an AI voice (Azure AI Foundry text-to-speech), and the music and interface sounds were
  synthesised in code. The cell, people and clock times are dramatised. Clicks and typing were scripted, the pointer
  was drawn in afterwards, waits were shortened and names are blurred. Details: `submission/film/NOTES.md`.
