# Demo film: script, shot list and runbook

About 3:00. Story brief (the six answers, voice, register, disclosures): [story-brief.md](story-brief.md).
Every line below matches what the app does on the demo site; the order of takes was rehearsed live with
`scripts/film-rehearsal.sh`.

## Script

| # | Time | Beat | Voice (or caption) | Picture | Sound |
|---|---|---|---|---|---|
| 1 | 0:00–0:12 | The moment | "Seven in the morning. The night shift left me one line: *Robot B kept stopping. Fixed it.*" (beat) "Fixed it how?" | A folder diff of Robot B's backups, signed-off against last night's: a wall of changed lines scrolling. Caption: *Handover note, night shift: "Robot B kept stopping. Fixed it."* | Low pulse, keyboard |
| 2 | 0:12–0:32 | Why today fails | "The robot keeps no record of who changed what. So my morning starts with forensics: pull last night's backup, diff the folders, check the safety checksum against the one in the sign-off binder." (beat) "Change control is a form you fill in before you change anything. Nobody fills in a form at two in the morning." | The diff stops on the safety checksum line and holds. Caption (a real voice): *"…no reliable audit trail showing who accessed the robot or what changes were made." A robot integrator, 2026* | Pulse |
| 3 | 0:32–0:50 | The insight | "But the plant already backs the robot up every night. That backup already knows what changed." (beat) "So what if the backup *was* the record?" | Terminal: the nightly backup script, its one added line highlighted. It runs. Then **no voice**: the reply prints, *Received. The safety configuration and programs differ from sign-off. Change records are being opened in Jira.* Hold 2 s. | Key press; silence under the reply |
| 4 | 0:50–1:08 | It is already in Jira | "By the time I sit down, it's in Jira Service Management. Not a diff: a record. What changed since sign-off, in which file, by which rule. And because it touches safety, it has already gone to our safety engineer." | The Machine changes queue with two new records; open *Robot B: safety configuration differs from sign-off*, status *Waiting for approval*, the approval panel with the approver. | Music settles a little |
| 5 | 1:08–1:28 | The twist | (slower) "To get past the stops, someone loaded a different installation file." (pause) "The emergency-stop inputs aren't assigned any more. The stop buttons on that cell no longer act on the robot." (pause) "And the reduced-mode speed limit is now three times the value our risk assessment was made with." | Slow push-in (never cropping the screen) on the rows *Emergency stop input (channel A): Configurable input 0 → Not assigned*, *(channel B) → Not assigned*, *Reduced mode: tool speed limit 0.25 m/s → 0.75 m/s*; then the panel's *Why it matters* with its source. | Music drops out before "The emergency-stop inputs" |
| 6 | 1:28–1:50 | People decide; Rovo does the paperwork | "This isn't mine to wave through, and it isn't the AI's either. Rovo drafts the paperwork: what changed, why it matters, what to ask the night shift. It posts nothing until a person confirms." | The panel's **Ask Rovo to draft a review note** → Rovo chat opens with *Machine Change Reviewer* and the record → the draft appears → "Yes, post it." → Rovo's own confirmation card (*Add review note*) → **Confirm** → the internal note on the record. | Soft |
| 7 | 1:50–2:02 | Decline | "Declined. The signed-off file comes back attached as a restore kit." | **Decline** in the approval panel → status *Restore required* → the attachment *default.installation*; the panel says the next backup verifies the restore. | Click |
| 8 | 2:02–2:16 | The program change needs a why | "The faster program can stay, once someone writes down why. The workflow won't accept it without a reason." | The program record (*pulley_v3*, three moves faster, 250 → 800 mm/s) → status menu → *Accept into baseline* → Jira refuses: *Record why this change is acceptable…* → type the reason in the panel → **Accept into baseline** → status *Accepted into baseline*. | |
| 9 | 2:16–2:32 | The payoff | "When the technician puts it back, the next backup proves it." | Terminal: the backup runs; the reply, with **no voice**: *Received. The machine matches its signed-off configuration.* Then the safety record: status **Restored**. Voice: "The record closes itself. Nobody ticks a box." | Music resolves |
| 10 | 2:32–2:48 | The integrator | "Thursday, the integrator is called out. Before touching anything, their own AI assistant asks our change log what changed since handover. One record both companies can trust." | An MCP client with the Machine Change Log connector: *What changed on Robot B since sign-off?* → the tool calls → the answer: the safety change declined and restored, the program change accepted with its reason and who decided. | |
| 11 | 2:48–3:00 | The person, resolved | "Nobody filled in a form. Nobody diffed a folder." (beat) "**The robot keeps the record. People make the call.**" | The Machines page: every machine matches its sign-off; Robot B's timeline. Caption: *From 20 January 2027, EU machinery law asks machines to keep evidence of changes to their software and configuration. Regulation (EU) 2023/1230, Annex III 1.1.9.* Name on the last frame: **Machine Change Log** · for Jira Service Management · built on Forge. | Music ends |
| 12 | 3:00–3:08 | For judges | (no voice) | `submission/diagrams/architecture.png`, held. Caption: *Forge: web trigger, queue, compare engine, workflow validator, Rovo agent with six actions, rovo:mcp with five tools.* | |

About 365 spoken words: 2:40 at an unhurried pace, plus the silent holds.

## Shot list and runbook

Window 1440 × 900, light theme, browser zoom 100%. Close Rovo and anything unrelated. A person clears any cookie
banner first. The sidebar shows a *DEV* badge on a development install; a production install has none.

| Take | Set up | Do | Check on screen |
|---|---|---|---|
| 0 | `MCL_SECRETS=<dir> scripts/demo-state.sh MCL` | Clean project, sample cell added: Robot A and Robot B match sign-off | Machines page: "Both machines match their signed-off configuration." |
| 1–2 | `node app/tools/sample-zip.mjs /tmp/film`; unzip `robot-b-signed-off.zip` and `step-1-robot-b.zip` into two folders; for each `default.installation`, `gzip -dc` it to `.xml` if it is gzipped | `code --diff <signed-off>/default.installation.xml <night>/default.installation.xml`, scroll slowly; stop on the checksum | A long, unreadable diff |
| 3 | A terminal, large font, dark theme. Optional: a short `nightly-backup.sh` showing the copy step and the one added line | `MCL_SECRETS=<dir> scripts/film-backup.sh 1` (prints the settings page's command with `$MCL_TOKEN`, then the reply) | *…safety configuration and programs differ…* |
| 4–5 | After take 3, refresh the queue until both records are listed (the records exist after about 8 s; Jira's queue lists them 10–50 s after the backup, see `proof/timing.txt`) | Jira → Machine changes → All open → the safety record; scroll to the table; then the panel | Two records; *Waiting for approval* |
| 6 | On the safety record | Panel → Ask Rovo to draft a review note → wait → type "Yes, post it." → Confirm on Rovo's card | Internal note "Review note (drafted with Rovo, posted by the user)" |
| 7 | Same record | Approval panel → Decline | *Restore required*, attachment `default.installation` |
| 8 | The program record | Status menu → Accept into baseline (refused) → write the reason in the panel, for example "Faster pulley moves keep the cycle time after the night's stops; checked on the cell, no collisions." → Accept into baseline | *Accepted into baseline* |
| 9 | Terminal | `MCL_SECRETS=<dir> scripts/film-backup.sh 2` → then refresh the safety record | *The machine matches its signed-off configuration*; *Restored* |
| 10 | An MCP client connected to `https://mcp.atlassian.com/forge/9c4d3b00-b07c-45c7-ae09-b188f42527d3` (tools must be enabled for the app in admin) | Ask "What changed on Robot B since sign-off?" | Calls to `search-changes` or `get-safety-history`; on a development install the tool names end in `_development` |
| 11 | — | Machines page → Robot B → Timeline | Robot B *Matches sign-off*; the timeline shows backup, record opened, restore required, restored |
| 12 | — | Hold the architecture PNG | — |

Rehearsal: `MCL_SECRETS=<dir> scripts/film-rehearsal.sh` runs takes 0, 3, 7, 8 and 9 through the backup address and
Jira REST and checks each result (`.dev/film-rehearsal.log`). Run it, then `scripts/demo-state.sh` again before filming.

## After the cut

- Keep earlier cuts as `machine-change-log_v<N>-<label>.mp4`.
- Write `AUDIT.md` next to the film: what is real (files, replies, Jira, Rovo, MCP), what is staged (cell, people,
  times, the backup script's copy step), what is sped up, which voice and music, and the sources (UR forum thread
  for the quote; EUR-Lex for the regulation; O2AC and the UR repository for the files and their licences).
- Upload text carries every disclosure from `story-brief.md`.
- Stranger test: problem felt within 10 s? One line to repeat? The Robot B example seen through to *Restored*? The
  twist still a surprise at 1:08? Note what nobody has listened to yet.
