# Robot Log

**What happened to your robot last night?**

**Every robot backup a plant already takes is compared with the configuration that was signed off at handover. Any difference becomes a Jira Service Management record, and safety changes go to the safety engineer for sign-off.**

```mermaid
%%{init: {"theme": "base", "flowchart": {"wrappingWidth": 250}, "themeVariables": {"fontFamily": "Atlassian Sans, Inter, Segoe UI, Helvetica Neue, Arial", "fontSize": "16px", "background": "#FFFFFF", "textColor": "#292A2E", "lineColor": "#6B6E76", "primaryColor": "#E9F2FE", "primaryBorderColor": "#1868DB", "primaryTextColor": "#292A2E", "secondaryColor": "#FFF5DB", "secondaryBorderColor": "#E06C00", "secondaryTextColor": "#292A2E", "tertiaryColor": "#F8F8F8", "tertiaryBorderColor": "#DDDEE1", "tertiaryTextColor": "#292A2E", "clusterBkg": "#F8F8F8", "clusterBorder": "#DDDEE1", "titleColor": "#505258", "edgeLabelBackground": "#FFFFFF", "transitionColor": "#6B6E76", "transitionLabelColor": "#505258", "stateLabelColor": "#292A2E", "labelBackgroundColor": "#FFFFFF"}}}%%
flowchart TD
    change["Night shift changes a robot at the teach pendant. Nothing is written down"]
    backup["The nightly backup script also sends the robot files to Robot Log"]
    compare["Robot Log compares them with the configuration signed off at handover"]
    record["It opens a record in Jira Service Management: each difference, why it matters, who decides"]
    safety["Safety change: the safety engineer approves or declines"]
    program["Program change: the cell owner accepts it with a reason"]
    restore["Declined: the next backup proves the robot was put back and closes the record"]
    baseline["The signed-off configuration and the safety history move forward"]
    change --> backup --> compare --> record
    record --> safety
    record --> program
    safety -- "declined" --> restore
    safety -- "approved" --> baseline
    program -- "accepted" --> baseline

    classDef app fill:#E9F2FE,stroke:#1868DB,color:#292A2E
    classDef person fill:#FFF5DB,stroke:#E06C00,color:#292A2E
    classDef existing fill:#F8F8F8,stroke:#6B6E76,color:#292A2E
    classDef done fill:#EFFFD6,stroke:#6A9A23,color:#292A2E
    class compare,record app
    class change,safety,program person
    class backup existing
    class restore,baseline done
```

*Blue: what Robot Log does. Yellow: what a person does. Grey: what the plant already has.*

Nobody fills in a form. The backup the plant already takes is the record: Robot Log reads the robot's own files, works out what changed since sign-off, and writes it up in Jira in plain words, with the rule and the source for every safety call. People do only what a machine cannot: decide whether the change is acceptable, and say why.

- **Category:** Apps for Specialized Industries (manufacturing).
- **Bonus prizes:** Best app with Atlassian MCP first (`rovo:mcp` with five read tools, plus an open [SKILL.md](skills/robot-log/SKILL.md) for outside agents), then Best Agents (the Rovo agent *Robot Log Reviewer*, six reusable actions and a reusable skill).
- **Using it end to end** (install, every screen, Rovo, MCP, automation, reset, limits, troubleshooting): [USAGE-E2E.md](USAGE-E2E.md).
- **Demo video:** link added when published. Script: [submission/SHOOT-SCRIPT.md](submission/SHOOT-SCRIPT.md).
- Built for Universal Robots e-Series cobots (PolyScope 5) and tested on real backups from two UR5e robots.

## Why

After an integrator hands a robot cell over (the site acceptance test, SAT), the plant owns its configuration. From then on, nobody records who changed what.

- "PolyScope 5 does not provide a reliable audit trail showing who accessed the robot or what changes were made." A Universal Robots integrator, [UR forum, 2026](https://forum.universal-robots.com/t/how-do-other-integrators-handle-handing-over-ur-programs-and-passwords-after-sat/43248).
- "We take a backup and I personally use the Diff Folders extension in vscode to quickly compare two /programs folders." Same thread. Integrators also ask customers to sign liability waivers before they hand over the safety password.
- A night-shift fix (a faster move, a different installation file to get past a nuisance stop) is invisible the next morning. If it touched safety, the risk assessment no longer matches the robot.
- **The law is moving the same way.** From **20 January 2027**, new machinery in the EU must "collect evidence of a legitimate or illegitimate intervention in the software or a modification of the software installed ... or its configuration" (Machinery Regulation (EU) 2023/1230, Annex III 1.1.9), and keep a tracing log of safety software versions for five years (1.2.1(f)). The duty falls on the machine and its manufacturer, and on anyone who substantially modifies it (Articles 3(16) and 18). Plants and integrators who change robots after handover have every reason to keep the same evidence; Robot Log keeps it in Jira. Sources and quotes: [EVIDENCE.md](EVIDENCE.md).

Who this is for, with their day step by step: [USER.md](USER.md). The app does not claim compliance. It keeps the record and leaves every decision to people.

## What it does

| Step | Who | What happens |
|---|---|---|
| Set up | Jira admin, once | One button creates the service project **Machine changes** with request type **Machine change**, a workflow with a safety approval step and a decision validator, and a backup address for the plant's backup script. |
| Backup | The plant's backup script, or an upload on the Machines page | One added line sends the robot's files. The reply says at once whether the machine matches sign-off. The first backup of a robot becomes its signed-off configuration. |
| Compare | Robot Log | Reads Universal Robots program files (`.urp`) and installation files (`.installation`). Program trees are aligned by structure, so a raised speed, a moved waypoint, a replaced move and a renamed waypoint are each reported as what they are. |
| Record | Robot Log | Each difference becomes "setting: signed off → found", with why it matters and the rule and source behind it. Safety differences open a safety record that goes straight to approval; program differences open a record for the cell owner. The found files are attached. |
| Decide | Safety engineer, cell owner | The safety engineer approves or declines with Jira Service Management's own approvals (in Jira or in the customer portal). The cell owner accepts a program change with a reason, or asks for a restore. Accepting without a reason is blocked by the workflow. |
| Restore | Robot Log | Declining attaches the signed-off files as a restore kit. When a later backup matches sign-off again, the app says so on the record and closes it as **Restored**. Nobody ticks a box. |
| History | Anyone | Approved changes move the signed-off configuration forward and join the machine's safety history. The **Machines** page shows every robot against its sign-off. Ask the Rovo agent, or from your own AI client through MCP: "What changed on Robot B since sign-off?" |

No AI decides anything about safety. A difference is a safety difference because of which setting changed, by a rule with a published source. Rovo only answers questions and drafts review notes.

| | |
|---|---|
| ![The safety record's Machine change panel: six safety differences, each with why it matters and its source, waiting for approval](submission/screens/04-safety-panel.png) | ![Rovo chat with Robot Log Reviewer drafting a review note for the safety record](submission/screens/05-rovo-review-note.png) |
| **The safety record.** Each difference, why it matters and its published source. It waits for the safety engineer. | **Rovo does the paperwork.** The agent drafts the review note and posts it only after you confirm. |
| ![The safety record closed as Restored after the next backup matched sign-off](submission/screens/10-restored.png) | ![Robot B's history from sign-off to the restore, with who decided and why](submission/screens/12-robot-b-timeline.png) |
| **The machine proves the restore.** The next backup matches sign-off, so the record closes itself. | **The record that was missing.** Robot B's history, with who decided what and why. |

More screens: [submission/screens/](submission/screens/) (taken from the live site; names blurred, the backup address replaced with a placeholder).

## Try it (judges)

Needs a Jira Cloud site with Jira Service Management, and Rovo for the agent. Full steps, with what you should see at each one: [submission/JUDGE-INSTALL.md](submission/JUDGE-INSTALL.md).

### 1. Install

From the install link ([Install Robot Log (production)](https://developer.atlassian.com/console/install/9c4d3b00-b07c-45c7-ae09-b188f42527d3?signature=AYABeHempzzr4T3Oa%2FkH9g8qm0kAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBbQzG9DF%2F3Ya3AX7mdMYLAQAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDNidTCPqmDly%2FKf8QQIBEIA7A8HYzGWNo91AIL%2B6yNKQDmEn39e%2FM2L0OBOLfvjBq3eAK0RErNtusGMy%2BtkGfcOEavQ8yK2M8zw%2BU%2FcAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgGHaswS6aFuT9yX9AL%2BbFxjAAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMJAJ%2FBH9UhwCGPf6bAgEQgDue9VNCLKZz0pMVSaGyMy4LCyejgbcY8tufPNSrm%2B0lAN6yIYImWrKMLePvJ60g1ykAiuywHwoFx4ZYFgAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEAaCjmsJo3lc7rjMQXiwwTL4AAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAyN5vgskpvQtGs8SrQCARCAO6GtNKRUo5MMuNGcSc720pbh0%2Bj1ANeb7w2e8XOIZ74vzscOI%2BXH%2F2xwYtCqblvLPmbCp96Mw9vc8E8UAgAAAAAMAAAQAAAAAAAAAAAAAAAAAEKYsedkneepGPVc67LwtVT%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADK%2BRJJWj0baTa5UVrm1fxNCON93eLa2nafg3Z7EyV3e8P4BKGQRjiX9ZNbPw7KkM%2BBz16uxrp2uNeRldrS0%2BseGsyE%3D&product=jira)), or from source:

```sh
git clone https://github.com/thexplorers42/machine-change-log && cd machine-change-log/app
npm install
forge register                  # gives the app your own id
forge deploy -e production
forge install -e production --product jira --site <your-site>.atlassian.net
```

### 2. Set up (about half a minute)

In Jira, open **Settings (⚙) › Marketplace apps**, then **Robot Log** in the sidebar's **Apps** list (Jira also offers it as the app's *Get started* page after install).

1. **Set up Robot Log.** Keep the project key `MCL` or choose another. You become the default safety approver (change it under **Sign-off**).
2. **Example data → Add example robots.** Adds Robot A and Robot B, two real UR5e robots from the public O2AC dataset (MIT licence). Their first backups are their signed-off configuration.

### 3. The main journey (about three minutes)

1. **Send backup 1 of 3** (the night shift). Robot B's backup arrives with its emergency-stop inputs unassigned and a program sped up. Two records open in the **Machine changes** project: a safety record waiting for your approval and a program record under review.
2. Open the safety record. The description lists each difference; the **Machine change** panel shows where the record stands and why each difference matters.
3. **Decline** the approval. The record moves to **Restore required** and gets the signed-off installation file attached as a restore kit.
4. **Send backup 2 of 3** (the robot is put back). The record closes itself as **Restored**.
5. Open the program record, write a reason in the panel and choose **Accept into baseline**. Try moving it to *Accepted into baseline* from the status button without a reason first: the workflow refuses.
6. **Send backup 3 of 3** (a new gripper on Robot A). **Approve** the safety record. Robot A's signed-off configuration moves forward, and its **Sign-off history** on the **Machines** page shows both versions and who approved them.

### 4. Rovo agent

Open Rovo chat, choose **Robot Log Reviewer** and ask "Which machines differ from their signed-off configuration?" or "Show the safety configuration history of Robot A". On an open record, use **Ask Rovo to draft a review note** in the panel; the agent posts the note as an internal comment only after you confirm.

### 5. MCP tools

A site admin turns the tools on once: **admin.atlassian.com › Apps › Sites › your site › Connected apps › Robot Log › View app details › Tools › Enable tools**. Then add `https://mcp.atlassian.com/forge/9c4d3b00-b07c-45c7-ae09-b188f42527d3` (your own app id if you registered your own copy) as a remote MCP server in an MCP client (for example Claude: Settings → Connectors → Add custom connector), sign in, allow access, and ask "Which machines differ from sign-off?". Tools: `list-machines`, `get-machine-status`, `get-change-record`, `get-safety-history`, `search-changes`.

#### Bonus: Best app with Atlassian MCP

**"What changed on Robot B last night?" The company that built the robot cell asks its own AI, and gets the plant's real answer:** both emergency-stop inputs unassigned, the reduced speed limit tripled, three moves made faster, and whose decision each one is waiting for. Nobody at the plant typed any of it. The robot's nightly backup did.

**It is more than a read-only wrapper around Jira.** Jira alone does not know what a robot backup says. Behind the tools is a comparison of the robot's own files with the configuration that was signed off, a rule with a published source for each safety call, and the plant's decisions with their reasons. So a client can answer questions no ticket answers: asked "Is the robot as we left it?" while the log says *Matches sign-off*, Claude Code replied "Not entirely", because three faster moves had been accepted since.

- **Five read tools** through `rovo:mcp`. Each one checks that the signed-in person can see the plant's project. The one
  write action stays off MCP: outsiders ask, the plant's people decide.
- **An open skill**, [skills/robot-log/SKILL.md](skills/robot-log/SKILL.md) (MIT), teaches any agent which tool answers which
  question, and never to call a safety change acceptable. For Claude Code, copy `skills/robot-log` into `.claude/skills/`.
- **A real run:** Claude Code, with only this skill and these tools, answering from the production site:
  [submission/proof/mcp-agent-run.md](submission/proof/mcp-agent-run.md).

### Send a real backup (optional)

**Settings (⚙) › Marketplace apps › Robot Log › Backups** shows the address and a token, with a ready-made line for Linux and macOS and one for Windows PowerShell:

```sh
tar -czf - -C /path/to/robot/programs . | base64 | \
  curl -sS -X POST -H "X-MCL-Token: <token>" --data-binary @- \
  "<backup address>?name=backup.tar.gz"
```

Any Universal Robots e-Series backup works, for example one saved from URSim. The robot is recognised by the serial number inside its programs.

## How it works

```mermaid
%%{init: {"theme": "base", "flowchart": {"wrappingWidth": 200, "nodeSpacing": 30, "rankSpacing": 55}, "themeVariables": {"fontFamily": "Atlassian Sans, Inter, Segoe UI, Helvetica Neue, Arial", "fontSize": "16px", "background": "#FFFFFF", "textColor": "#292A2E", "lineColor": "#6B6E76", "primaryColor": "#E9F2FE", "primaryBorderColor": "#1868DB", "primaryTextColor": "#292A2E", "secondaryColor": "#FFF5DB", "secondaryBorderColor": "#E06C00", "secondaryTextColor": "#292A2E", "tertiaryColor": "#F8F8F8", "tertiaryBorderColor": "#DDDEE1", "tertiaryTextColor": "#292A2E", "clusterBkg": "#F8F8F8", "clusterBorder": "#DDDEE1", "titleColor": "#505258", "edgeLabelBackground": "#FFFFFF", "transitionColor": "#6B6E76", "transitionLabelColor": "#505258", "stateLabelColor": "#292A2E", "labelBackgroundColor": "#FFFFFF"}}}%%
flowchart TB
    subgraph outside["People and outside parties"]
        script["Plant backup script"]
        owner["Controls engineer"]
        approver["Safety engineer"]
        client["Integrator's own AI client"]
    end
    subgraph atlassian["Atlassian"]
        jsm["Jira Service Management: records, approvals, customer portal"]
        rovo["Rovo agent: Robot Log Reviewer"]
        mcp["Atlassian MCP server"]
    end
    subgraph forge["Robot Log on Forge"]
        intake["Backup address: web trigger with a token"]
        ui["Machines page and record panel"]
        hooks["Jira link: opens and closes records, workflow validator, status trigger"]
        engine["Queue and compare engine: UR file parsers, safety rules with sources"]
        actions["Six actions: five read, one adds a review note"]
        store[("Forge storage: machines, signed-off files, records")]
    end
    script -- "one added line" --> intake
    owner -- "reviews, uploads" --> ui
    owner -- "decides program changes" --> jsm
    approver -- "approves or declines" --> jsm
    client --> mcp
    rovo --> actions
    mcp --> actions
    intake --> engine
    ui --> engine
    jsm <-->|"records out, decisions back"| hooks
    hooks --> engine
    engine <--> store
    actions --> store

    classDef app fill:#E9F2FE,stroke:#1868DB,color:#292A2E
    classDef person fill:#FFF5DB,stroke:#E06C00,color:#292A2E
    classDef existing fill:#F8F8F8,stroke:#6B6E76,color:#292A2E
    classDef atl fill:#FFFFFF,stroke:#505258,color:#292A2E
    class intake,engine,store,hooks,ui,actions app
    class owner,approver person
    class script,client existing
    class jsm,rovo,mcp atl
    style outside fill:#F8F8F8,stroke:#DDDEE1,color:#505258
    style forge fill:#F8F8F8,stroke:#DDDEE1,color:#505258
    style atlassian fill:#F8F8F8,stroke:#DDDEE1,color:#505258
```

**Where data comes from:** the robot's own backup files, sent by the plant's backup script to a web trigger (or uploaded on the Machines page). **Where a person decides:** in Jira Service Management, through its native approval (safety) or the workflow (program changes). Jira's status is the single source of truth: a board drag, the approval buttons and the panel's buttons all have the same effect, because the app reacts to the status change.

### A record's life

```mermaid
%%{init: {"theme": "base", "themeVariables": {"fontFamily": "Atlassian Sans, Inter, Segoe UI, Helvetica Neue, Arial", "fontSize": "16px", "background": "#FFFFFF", "textColor": "#292A2E", "lineColor": "#6B6E76", "primaryColor": "#E9F2FE", "primaryBorderColor": "#1868DB", "primaryTextColor": "#292A2E", "secondaryColor": "#FFF5DB", "secondaryBorderColor": "#E06C00", "secondaryTextColor": "#292A2E", "tertiaryColor": "#F8F8F8", "tertiaryBorderColor": "#DDDEE1", "tertiaryTextColor": "#292A2E", "clusterBkg": "#F8F8F8", "clusterBorder": "#DDDEE1", "titleColor": "#505258", "edgeLabelBackground": "#FFFFFF", "transitionColor": "#6B6E76", "transitionLabelColor": "#505258", "stateLabelColor": "#292A2E", "labelBackgroundColor": "#FFFFFF"}}}%%
stateDiagram-v2
    direction LR
    state "Under review" as review
    state "Waiting for approval" as waiting
    state "Accepted into baseline" as accepted
    state "Restore required" as restore
    state "Restored" as restored
    [*] --> review: a backup differs from sign-off
    review --> waiting: safety changes go here at once
    review --> accepted: owner accepts with a reason
    review --> restore: owner requests a restore
    review --> restored: the next backup matches again
    waiting --> accepted: safety engineer approves
    waiting --> restore: safety engineer declines
    restore --> restored: the next backup matches sign-off
    accepted --> [*]
    restored --> [*]

    classDef person fill:#FFF5DB,stroke:#E06C00,color:#292A2E
    classDef restore fill:#FFECEB,stroke:#C9372C,color:#292A2E
    classDef done fill:#EFFFD6,stroke:#6A9A23,color:#292A2E
    class review,waiting person
    class restore restore
    class accepted,restored done
```

A machine has at most one open safety record and one open program record. A further backup with more drift updates the open record instead of opening another.

### Forge modules

| Module | What it does |
|---|---|
| `webtrigger` (backup address) | Receives a backup (zip, tar.gz or single files, base64, up to 3 MB) with the `X-MCL-Token` header, checks it and answers in one line. Static responses keep the app eligible for Runs on Atlassian. |
| `consumer` + queue | Compares backups one machine at a time, in arrival order. Idempotent, because delivery is at least once. |
| `jira:adminPage` | Setup, backup address and token, backups per day, safety approvers, backup-overdue threshold, activity, example robots. Also the app's *Get started* page. |
| `jira:projectPage` (Machines) | Every robot against its sign-off, with a detail view per machine: a drawn history (UI Kit Frame), differences, activity and sign-off history. Shown only in the project the app set up. |
| `jira:issuePanel` (Machine change) | On each record: where it stands, the differences, why they matter, the decision. Shown only on the app's records. |
| `jira:workflowValidator` | "Accept into baseline" needs a recorded reason, and safety records can only be accepted through the approval. |
| `trigger` (issue updated) | Reacts to status changes: approved, declined, accepted, restore requested. |
| `scheduledTrigger` (daily) | Flags machines whose backups stopped arriving. |
| `rovo:agent`, `rovo:skill`, `action` ×6 | *Robot Log Reviewer*, the skill *Review a machine change*, and the actions `list-machines`, `get-machine-status`, `get-change-record`, `get-safety-history`, `search-changes` (read) and `add-review-note` (writes an internal comment after the user confirms). |
| `rovo:mcp` | The five read actions as MCP tools for outside AI clients. |
| `webtrigger` (test harness) | Lets `scripts/e2e.sh` drive setup and checks on the development install. Forge has one manifest for every environment, so production carries it too, but it answers 404 to every call unless the environment has an `MCL_HARNESS_KEY` variable, and production has none (checked on the production install, with and without a key). |

Storage is Forge's key-value store; the intake token is kept as a Forge secret. All UI is UI Kit. The app makes no calls outside Atlassian and does not use Forge LLM: rules decide, and Rovo drafts. Technical decisions and their reasons: [DECISIONS.md](DECISIONS.md).

### The comparison engine

- **Parsers** for the real file formats: `.urp` programs are gzip-compressed XML trees (moves, waypoints, speeds, accelerations); `.installation` files hold the safety configuration as INI sections inside XML, with its checksum, payload, tool centre point and safe home position.
- **Structural diff:** programs are aligned as trees, not as text. On the real files a naive value scan "finds" a speed change that is really a MoveL replaced by a MoveJ; the engine reports it correctly ([DATA.md](DATA.md)).
- **Rules with sources:** each rule quotes the Universal Robots manual or the regulation it relies on ([EVIDENCE.md](EVIDENCE.md)). Safety: safety limits, joints, planes, tool, safety I/O, checksum, payload, TCP, safe home, robot software. Program: speed, waypoints, path, logic, startup. Information only: names and comments.

## Data

- **Real robot backups:** the `/programs` folders of two real UR5e robots from Team O2AC's World Robot Summit 2020 solution ([o2ac/o2ac-ur](https://github.com/o2ac/o2ac-ur), MIT licence): 14 programs, 79 earlier versions saved by PolyScope, and 6 installation files with their safety configurations.
- **Universal Robots factory-default installation** from [Universal_Robots_ExternalControl_URCap](https://github.com/UniversalRobots/Universal_Robots_ExternalControl_URCap) (Apache-2.0).
- **Synthetic:** the cell and line names, the order and times in which the example backups arrive, and which installation file each step uses. The app names the source and licence of the files on **Settings › Example data**. File contents are unchanged. Details: [DATA.md](DATA.md).

## Tests and proof

- `cd app && npm test`: 22 unit tests: the engine on the real files, the agent's filters and the machine states.
- **The judge guide, walked by hand on the production install** in the real Jira UI: setup, the night backup, the Rovo review note, the validator's refusal, decline, accept, the restore backup, an approval in the customer portal, and the reply from the real backup address. It found one bug that the REST-driven tests could not: a decision made in the panel did not move the signed-off configuration (fixed in 2.2.0, [DECISIONS 41](DECISIONS.md)). [proof/production-walkthrough.txt](proof/production-walkthrough.txt).
- `scripts/e2e.sh`: the whole journey on a live site, from setup to the last backup, through Jira REST as a person would and the backup address as a script would. 43 of 43 on the development install ([proof/e2e-final.txt](proof/e2e-final.txt)); earlier runs 41 of 41 on a clean site and 40 of 40 after a fresh install.
- `scripts/film-rehearsal.sh`: the demo film's order, checked step by step (11 of 11).
- Rovo agent on production: questions answered and a review note posted after Rovo's confirmation, with the action calls in `forge logs`: [proof/rovo-agent-production.txt](proof/rovo-agent-production.txt) (development: [proof/rovo-agent.txt](proof/rovo-agent.txt)).
- MCP tools on production: all five called from an outside MCP client after OAuth, with the matching `forge logs` lines: [proof/mcp-tools-production.txt](proof/mcp-tools-production.txt) (development: [proof/mcp-tools.txt](proof/mcp-tools.txt)).
- Timing: the reply in about 2 s, both records about 8 s after the backup is sent: [proof/timing.txt](proof/timing.txt).
- **Running the live scripts yourself** needs your own site and credentials. `scripts/forge.sh` and `scripts/jcurl.sh` read `FORGE_EMAIL`, `FORGE_API_TOKEN` and `FORGE_TEST_SITE` from an env file outside the repository (`MCL_ENV_FILE`). `e2e.sh`, `film-backup.sh` and `measure-backup.sh` also need `MCL_SECRETS`, a private folder with the harness key, the intake token, your account id and the two web trigger URLs (each script's header lists them). The harness answers only on an install whose environment has the `MCL_HARNESS_KEY` Forge variable.

## Limits

- Universal Robots e-Series (PolyScope 5) only. Other brands would need their own parsers and rules.
- The app reads backups; it does not connect to robots. Plants send what they already back up.
- Backups come through the backup address or the Machines page, not the portal: request types created through the API cannot carry an attachment field.
- To show the **Machine change** panel on new records without a click, the app writes the same issue property that Jira writes when someone adds the panel by hand. This is not a documented API. If Jira stops reading it, the panel is one click away on the record's toolbar.

## Repository

| Path | What |
|---|---|
| `app/` | The Forge app: `manifest.yml`, `src/` (engine, intake, setup, UI), `skills/` (Rovo skill), `test/` |
| `skills/robot-log/SKILL.md` | Open skill for outside AI agents that use the MCP tools |
| `scripts/` | `e2e.sh` (live journey), `harness.sh` (development test harness), `reset-site.sh`, `demo-state.sh`, `prod-reset.sh` (the production install back to the film's start, through the UI), `live/walk.sh` (the judge guide's clicks), `film-backup.sh` and `film-rehearsal.sh` (the demo film), `gallery.sh` (screenshots from the live site), `measure-backup.sh` |
| `proof/` | Results of the live runs (the production walk-through, e2e), and the `forge logs` lines for Rovo and MCP |
| `submission/` | Devpost text, judge install steps, demo script and story brief, diagrams, screens |
| `data/` | The real source files and their licences |
| `USER.md`, `DATA.md`, `EVIDENCE.md`, `SPEC.md`, `DECISIONS.md` | Who it is for, data, rule sources, design, decisions |
| `LICENSE` | MIT |

## AI assistance

Built with an AI coding agent (Claude Code), directed by the team. Design choices and their reasons are in [DECISIONS.md](DECISIONS.md).
