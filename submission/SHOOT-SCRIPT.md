# Shoot script: Robot Log (about 2:56)

Record it top to bottom. **Say** is the voice-over, word for word. **Do** is exactly what to click. Every product shot is
the production install.

**The story in one line:** a robot was changed overnight and nobody wrote it down, but its own backup did.
**Who:** you play the controls engineer of a small plant, 7 in the morning. The plant, the people and the chat are invented.
**The line to remember:** "The robot keeps the record. People make the call."
**Don't give away early:** the emergency-stop reveal in shot 6. Keep it out of the title and thumbnail.

## Timing

| # | Time | Beat | Picture |
|---|---|---|---|
| 1 | 0:00–0:12 | "Fixed it." | Prop A: the chat, on a phone |
| 2 | 0:12–0:21 | Which backup? | Prop B: USB stick and its folders |
| 3 | 0:21–0:33 | The morning's forensics | Prop C: the diff, then Prop D: the binder |
| 4 | 0:33–0:49 | The idea | Terminal: the nightly backup |
| 5 | 0:49–1:03 | Already in Jira | Machines → Robot B |
| 6 | 1:03–1:25 | The reveal | The safety record's panel |
| 7 | 1:25–1:47 | Rovo does the paperwork | Rovo chat, confirmation, note |
| 8 | 1:47–1:55 | Decline | Approval panel |
| 9 | 1:55–2:09 | The faster program | The program record |
| 10 | 2:09–2:25 | The robot proves it | Terminal, then *Restored* |
| 11 | 2:25–2:45 | The integrator's own AI asks | Claude Code over MCP: tool calls, then the answer |
| 12 | 2:45–2:56 | Close | Robot B's history, architecture, name card |

Running long? Cut the refusal in shot 9 first, then the scroll in shot 5. Never cut 6, 7, 10 or 11.

---

## Part 1. The pain today (props, 33 s)

Put a small caption in the lower left on all three shots: **Re-enactment**.

Why these props are fair (sources and more quotes: [USER.md](../USER.md)): engineers on the Universal Robots forum say the
robot "does not provide a reliable audit trail showing who accessed the robot or what changes were made", and that they
compare backups by hand: "We take a backup and I personally use the Diff Folders extension in vscode to quickly compare
two /programs folders"
([forum thread, 2026](https://forum.universal-robots.com/t/how-do-other-integrators-handle-handing-over-ur-programs-and-passwords-after-sat/43248)).
The chat, the USB stick and the binder are our staging, not something a source describes.

### Shot 1 · The chat (0:00–0:12)
**Say:** "Seven in the morning. The night shift left me two words: fixed it." (beat) "Fixed it *how?*"

**Prop A:** open [shoot-props/chat.html](shoot-props/chat.html) on a phone, or in a 390 px wide browser window. It reads:

| Who | Time | Message |
|---|---|---|
| Tom (nights) | 02:06 | robot B kept stopping again |
| Tom (nights) | 02:41 | fixed it 👍 running fine now |
| You | 07:02 | fixed how? |
| You | 07:09 | Tom? |
| Ravi (days) | 07:11 | he's gone home. phone's off |
| Elif (safety) | 07:14 | did anyone touch the safety settings?? |
| Ravi (days) | 07:15 | no idea. there's a backup on the USB stick I think |

**Film:** a second phone filming the first in your hand, or a phone screen recording. Scroll slowly from "fixed it 👍" down.

### Shot 2 · The USB stick (0:12–0:21)
**Say:** "Somewhere there's a backup. Probably on this. Good luck telling which one we signed off."

**Prop B:** a USB stick with masking tape, handwritten **ROBOT BKP ??**. The folders come from the prep command; copy
`ROBOT_BKP` onto the stick. It shows `robot A old??`, `robot B`, `robot B (1)`, `robot B FINAL`, `robot B FINAL use this one`.
**Film:** a 3 s desk shot of a hand plugging the stick in, then a screen capture of the folder window. Let the pointer
hesitate between *FINAL* and *FINAL use this one*.

### Shot 3 · The diff and the binder (0:21–0:33)
**Say:** "So I compare the folders line by line, and check one number against the paper in the sign-off binder. Every time
someone says *fixed it*."

**Prop C:** in Terminal, in the prep folder: `code --diff diff/signed-off.installation.txt diff/last-night.installation.txt`
**Prop D:** one printed page in a ring binder:

> **SITE ACCEPTANCE TEST: ROBOT B, CELL 2**
> Safety checksum at sign-off: **4170629268** (handwritten)
> Signed: *E. Kaya, machine safety*

Add a sticky note: **pendant says 2748684593 !!** Both numbers are the real checksums of the robot files used here.
**Film:** 6 s of the diff scrolling (stop before the lines `emergencyStopInput…`, so shot 6 stays a surprise), then 5 s of a
finger under the two numbers. On-screen quote for the last 4 s: *"…does not provide a reliable audit trail showing who
accessed the robot or what changes were made."* Robot integrator, Universal Robots forum, 2026.
Then the title card, [cards/title.png](cards/title.png), for 1.5 s, with no voice.

---

## Part 2. The golden journey (production, about 2 min)

### Shot 4 · The nightly backup (0:33–0:49)
**Say:** "But this plant already backs the robot up every night. The backup *knows* what changed. So what if the backup was
the record?" Then stay silent while the reply prints.

**Do:** in the prepared terminal type `cat nightly-backup.sh`, hold 3 s on the line under *Robot Log: the one added line*,
then type `./nightly-backup.sh`.
**Appears** (2–4 s): *Received. The safety configuration and programs differ from sign-off. Change records are being opened
in Jira.*
**Hold:** 2 s on the reply. Wait 15 s before shot 5 (cut).

### Shot 5 · Already in Jira (0:49–1:03)
**Say:** "By the time I've got my coffee, it's in Jira. One robot matches. One doesn't, and it already says whose move it is."

**Do:** Jira → **Machine changes** → **Machines** (reload). Hold 3 s on the counts. Click **Robot B**. Hold 4 s on the drawn
history: one tall bar, six safety and three program differences, and two open records. Click **Approve or decline MCL-1**.
**Appears:** the record *Robot B: safety configuration differs from sign-off*, status **Waiting for approval**.

### Shot 6 · The reveal (1:03–1:25)
**Say** (slower): "To stop the robot stopping, someone loaded a different settings file." (pause) "The emergency-stop
inputs aren't assigned any more." (pause, 1 s of silence) "Press the button wired to them, and the robot doesn't hear it.
And the reduced speed limit is three times what we signed off."

**Do:** scroll to the **Machine change** panel. Rest the pointer on *Emergency stop input (channel A): Configurable input 0
→ Not assigned*, then on *Reduced mode: tool speed limit 0.25 m/s → 0.75 m/s (+200%)*. Click **Why it matters**; hold 3 s on
the reason and its source.
**Sound:** no music on this shot.

### Shot 7 · Rovo does the paperwork (1:25–1:47) · *Best Agents*
**Say:** "It isn't mine to wave through, and it isn't the AI's. Rovo drafts the review note: what changed, why it matters,
what to ask the night shift. Nothing is posted until I confirm."

**Do:**
1. In the panel click **Ask Rovo to draft a review note**. Rovo opens with **Robot Log Reviewer** and *Draft a review note for
   MCL-1.*
2. Wait 20–25 s for the draft (cut the wait). Hold 4 s on it.
3. Type `Yes, post it.` and press Enter.
4. On Rovo's own card, **Add review note**, hold 2 s, then click **Confirm selected**.
5. Close Rovo and reload. Hold 2 s on the internal comment.

### Shot 8 · Decline (1:47–1:55)
**Say:** "Our safety engineer says no. And the signed-off file comes back attached, ready to load."

**Do:** in the approval panel click **Decline**. The status becomes **Restore required**. Scroll to **Attachments**; hold 2 s
on `default.installation`.

### Shot 9 · The faster program (1:55–2:09)
**Say:** "The faster program can stay. But somebody has to say why. Jira won't take it without a reason."

**Do:** open **MCL-2** and show the speed bars (250 → 800 mm/s, +220%). Status button → **Accept into baseline** → Jira refuses:
*Record why this change is acceptable…* Hold 2 s and close the message. In the panel's **Reason** type
`Trialled on day shift. Cycle time OK, no collisions.` and click **Accept into baseline**.
**Appears:** **Accepted into baseline**.

### Shot 10 · The robot proves it (2:09–2:25)
**Before rolling:** `scripts/shoot-prep.sh put-back` in another window.
**Say:** "The technician puts it back." Silent on the reply. Then: "And the next backup proves it. The record closes
itself. Nobody ticks a box."

**Do:** in the terminal, `./nightly-backup.sh`. The reply: *Received. The machine matches its signed-off configuration.* Hold
2 s. Wait 15 s (cut), then reload **MCL-1**: status **Restored**, the panel's last step *Verified*.

### Shot 11 · The integrator's own AI asks (2:25–2:45) · *Best app with Atlassian MCP* · the bonus shot
**Say:** "On Thursday the company that built this cell gets called out. They're not in our Jira all day. So their own AI
assistant asks our log what changed since the acceptance test." (silent while the answer appears) "Who decided, and why. One
history both sides can trust."

**Client:** Claude Code, full screen, font 20 pt or larger, signed in beforehand (checklist, step 6). Start it in a folder named
`cell-builder`, with `skills/robot-log` copied into its `.claude/skills/`, so it is plainly not our Jira and not our app.
**Do:** type exactly `What changed on Robot B since our SAT, and who decided?` and press Enter.
**Appears:** the *robot-log* skill, then calls to Robot Log's tools (allow them once in rehearsal, so no question pops up), then
the answer. It must name both: **MCL-1**, the safety settings, declined and restored; **MCL-2**, the faster moves, accepted with
the reason you typed. Compare with the real run in [proof/mcp-agent-run.md](proof/mcp-agent-run.md); the wording differs each time.
**Film:** 3 s on the question, 4 s on the tool names as they run, cut the wait, 8 s on the answer, zoomed to the lines for MCL-1
and MCL-2. Caption for the last 4 s: *Atlassian MCP server · five read-only tools · open skill*. Blur the name.

---

## Part 3. The close (11 s)

### Shot 12 (2:45–2:56)
**Say:** "Nobody filled in a form. Nobody compared a folder. The robot keeps the record. People make the call."

**Do:**
1. **Machines** → both robots under *Match sign-off* → **Robot B**: the full drawn history. 4 s.
2. The architecture, [devpost/diagram-architecture.png](devpost/diagram-architecture.png), on the page colour `#F8F8F8`. 5 s.
3. The end card, [cards/end.png](cards/end.png), 2 s: name, closing line, repository.

Optional caption under step 1: *From 20 January 2027, new machinery in the EU must collect evidence of changes to its software
and configuration. Regulation (EU) 2023/1230, Annex III 1.1.9.*

---

## Prep checklist (about 30 minutes)

Run from the repository folder on the Mac that holds the private `.dev/secrets-prod` folder.

1. [ ] **Reset the site (5 min):** `MCL_SECRETS=$PWD/.dev/secrets-prod scripts/prod-reset.sh`. It must end with `0 records`. This deletes the
   project's records and comments and adds the two robots again. Don't use the shared Safari window while it runs.
2. [ ] **Starting state:** Machines shows **2** under *Match sign-off* and no open records. The first records will then be
   MCL-1 (safety) and MCL-2 (program). If the numbers differ, use the ones you see.
3. [ ] **You are the safety approver:** Settings (⚙) → Marketplace apps → Robot Log → **Sign-off**.
4. [ ] **Tour:** open Settings, Machines and one record once and close the tour, so it doesn't appear mid-shot. (A record exists
   only after shot 4: click **Skip** there before rolling shot 6.)
5. [ ] **MCP switch on:** `../tools/mcp-enable "Robot Log"`, or admin.atlassian.com → Apps → Sites → your site → Connected
   apps → Robot Log → View app details → Tools → **Enable tools**.
6. [ ] **MCP client:** make the folder `~/cell-builder`, copy `skills/robot-log` into `~/cell-builder/.claude/skills/`, and in it run
   `claude mcp add --transport http robot-log https://mcp.atlassian.com/forge/9c4d3b00-b07c-45c7-ae09-b188f42527d3`,
   then `claude`, `/mcp`, sign in, `/clear`. The sign-in page shows your email: never record it.
7. [ ] **Props:** `scripts/shoot-prep.sh props` (creates `~/Desktop/robot-log-shoot`). Copy `ROBOT_BKP` to a USB stick, label it,
   and print the binder page.
8. [ ] **Terminal:** `MCL_SECRETS=$PWD/.dev/secrets-prod scripts/shoot-prep.sh terminal`, font 20 pt or larger. The script shows
   `$MCL_TOKEN`, never the token. Don't run `env` or `set` on camera.
9. [ ] **Screen:** 1920 × 1080, browser full screen, zoom 110%, light theme, sidebar collapsed, one tab. Do Not Disturb on.
10. [ ] **Privacy:** your name appears as approver, in comments and in the MCP answer; the site address is in the address bar.
    Film in full screen without the address bar, and blur the name and avatar in the edit.
11. [ ] **Warm up:** open every page once. The first load of Machines and of a record can take 15–25 s.
12. [ ] **Rehearse once, then run step 1 again.** Before the real take also run `scripts/shoot-prep.sh props` again, so the
    first backup is the changed one.

## Recording tips

- **Screen:** QuickTime (File → New Screen Recording) or OBS at 1920 × 1080, 30 fps. **Props:** phone held sideways, 1080p, by a window.
- **Voice:** record it separately in a quiet, soft-furnished room, 15–20 cm from the mic, peaks at −12 to −6 dB. Read each line
  twice. Slow down for shot 6.
- **One take per shot.** Hold still 2 s before and after each action; that is your cutting room.
- **Cut:** Rovo's 20–25 s, the wait for the MCP answer (not the tool calls or the answer), page loads, the 15 s after each backup. **Never cut or speed up:** the two terminal
  replies, *Not assigned*, Rovo's confirmation card.
- **Order matters:** shots 4 to 11 change the site. If one goes wrong after shot 8, reset and start again from shot 4.
- **Cards and captions** follow [THEME.md](THEME.md): Inter, text `#292A2E` on a white box with a 1 px `#DDDEE1` border and 12 px
  corners, lower left. No gradients, no dark title cards, no wipes or zoom effects.
- **Music:** low pulse in Part 1, nothing in shot 6, calm from shot 10. Use only music you may publish.

## YouTube

**Title**

```text
Robot Log · What changed on Robot B last night?
```

**Description** (delete the lines in brackets that don't apply)

```text
"Fixed it," says the night shift. Fixed it how? Robot Log turns the backups a plant already takes into change records in Jira Service Management: what changed since sign-off, by how much, and why it matters. Safety changes go to the safety engineer for approval. A Rovo agent drafts the review note and posts it only after you confirm. When the robot is put back, the next backup proves it and closes the record.

Built on Atlassian Forge, with a Rovo agent and tools on the Atlassian MCP server.

Code and judge guide: https://github.com/thexplorers42/machine-change-log
Built for Codegeist 2026.

Disclosures: the opening is a re-enactment, and the plant, people, chat and paperwork are invented. The robot files are real (Team O2AC, World Robot Summit 2020, MIT licence; Universal Robots factory default, Apache-2.0), used here in a made-up order of events. Every app screen, reply, Rovo draft and MCP answer is real output from the production app. Waits are shortened. Names are blurred. The integrator's assistant is Claude Code.
[The narration is an AI voice.]
[Music: title, author, licence.]

Sources: Universal Robots forum, 2026 (forum.universal-robots.com/t/43248); Regulation (EU) 2023/1230, Annex III 1.1.9.
```

**Settings:** Public, not made for kids. Thumbnail: `submission/devpost/devpost-thumbnail-1500x1000.png`. Then paste the link into Devpost, `README.md` and `submission/DEVPOST.md`.
