# Shoot script: Robot Log (about 2:55)

Record it top to bottom. **Say** is the voice-over, word for word. **Do** is exactly what to click. Every product shot is
the production install.

**The story in one line:** a robot was changed overnight and nobody wrote it down, but its own backup did.
**Who:** you play the controls engineer of a small plant, 7 in the morning. The plant, the people and the chat are invented.
**The line to remember:** "The robot keeps the record. People make the call."
**Don't give away early:** the emergency-stop reveal in shot 4. Keep it out of the title and thumbnail.

## Timing

| # | Time | Beat | Picture |
|---|---|---|---|
| 1 | 0:00–0:10 | "Fixed it." | Prop A: the chat, on a phone |
| 2 | 0:10–0:22 | That's our audit trail | Props B and D: USB stick, then the binder |
| 3 | 0:22–0:36 | The idea | Terminal: the nightly backup |
| 4 | **0:36–1:00** | **"What changed on Robot B last night?"** | **The cell builder's own AI, over Atlassian MCP** |
| 5 | 1:00–1:12 | Already in Jira | Machines → Robot B |
| 6 | 1:12–1:30 | Why it matters | The safety record's panel |
| 7 | 1:30–1:50 | Rovo does the paperwork | Rovo chat, confirmation, note |
| 8 | 1:50–1:58 | Decline | Approval panel |
| 9 | 1:58–2:12 | The faster program | The program record |
| 10 | 2:12–2:28 | The robot proves it | Terminal, then *Restored* |
| 11 | 2:28–2:44 | "Is it as we left it?" | The builder's AI again |
| 12 | 2:44–2:55 | Close | Robot B's history, architecture, name card |

Running long? Cut the refusal in shot 9 first, then shot 5. Never cut 4, 6 or 10. Shot 4 is the bonus prize: it must be on screen
before 1:00.

---

## Part 1. The pain today (props, 22 s)

Put a small caption in the lower left on both shots: **Re-enactment**.

Why these props are fair (sources and more quotes: [USER.md](../USER.md)): engineers on the Universal Robots forum say the
robot "does not provide a reliable audit trail showing who accessed the robot or what changes were made", and that they
compare backups by hand: "We take a backup and I personally use the Diff Folders extension in vscode to quickly compare
two /programs folders"
([forum thread, 2026](https://forum.universal-robots.com/t/how-do-other-integrators-handle-handing-over-ur-programs-and-passwords-after-sat/43248)).
The chat, the USB stick and the binder are our staging, not something a source describes.

### Shot 1 · The chat (0:00–0:10)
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

### Shot 2 · The stick and the binder (0:10–0:22)
**Say:** "There's a backup on this stick, somewhere. And one number on paper, in a binder. That's our record of what this robot is
allowed to do."

**Prop B:** a USB stick with masking tape, handwritten **ROBOT BKP ??**. The folders come from the prep command; copy
`ROBOT_BKP` onto the stick. It shows `robot A old??`, `robot B`, `robot B (1)`, `robot B FINAL`, `robot B FINAL use this one`.
**Prop D:** one printed page in a ring binder:

> **SITE ACCEPTANCE TEST: ROBOT B, CELL 2**
> Safety checksum at sign-off: **4170629268** (handwritten)
> Signed: *E. Kaya, machine safety*

Add a sticky note: **pendant says 2748684593 !!** Both numbers are the real checksums of the robot files used here.
**Film:** 5 s of the folder window, the pointer hesitating between *FINAL* and *FINAL use this one*; 5 s of a finger under the two
numbers. On-screen quote for the last 4 s: *"…does not provide a reliable audit trail showing who accessed the robot or what
changes were made."* Robot integrator, Universal Robots forum, 2026. Then the title card, [cards/title.png](cards/title.png), 1.5 s, no voice.

---

## Part 2. The golden journey (production, about 2 min)

### Shot 3 · The nightly backup (0:22–0:36)
**Say:** "But this plant already backs the robot up every night. The backup *knows* what changed. So what if the backup was
the record?" Then stay silent while the reply prints.

**Do:** in the prepared terminal type `cat nightly-backup.sh`, hold 3 s on the line under *Robot Log: the one added line*,
then type `./nightly-backup.sh`.
**Appears** (2–4 s): *Received. The safety configuration and programs differ from sign-off. Change records are being opened
in Jira.*
**Hold:** 2 s on the reply. Wait 15 s before shot 4 (cut).

### Shot 4 · The builder's own AI asks (0:36–1:00) · *Best app with Atlassian MCP* · THE bonus shot
**Say:** "The company that built this cell isn't in our Jira. But their own AI can ask our robot's log." (type the question in
silence; let the answer appear; pause) "The emergency-stop inputs aren't assigned any more." (one second of silence) "Press the
button wired to them, and the robot doesn't hear it."

**Client:** Claude Code, full screen, font 20 pt or larger, signed in beforehand (checklist, step 6), started from
`~/codegeist-mcp-demo` (the command is in step 6), so it is plainly not our Jira and not our app.
**Do:** type exactly `What changed on Robot B last night?` and press Enter.
**Appears:** the *robot-log* skill, calls to Robot Log's tools (`search-changes`, `get-change-record`), then the answer. It must
name **MCL-1**, with the emergency-stop inputs now *Not assigned* and the reduced-mode speed limit 0.25 → 0.75 m/s, and **MCL-2**, the
three faster moves. The wording differs each time; compare with [proof/mcp-agent-run.md](proof/mcp-agent-run.md).
**Film:** 3 s on the question, 4 s on the tool names as they run, cut the wait, then 12 s on the answer, zooming to *Emergency stop
input … Not assigned* as you say it. Caption for the first 4 s: *The robot builder's own AI · Atlassian MCP server*.
**Sound:** no music from the question to the end of this shot. Blur the name.

### Shot 5 · Already in Jira (1:00–1:12)
**Say:** "And by the time I've got my coffee, it's in our Jira too. One robot matches. One doesn't, and it already says whose move it is."

**Do:** Jira → **Machine changes** → **Machines** (reload). Hold 3 s on the counts. Click **Robot B**. Hold 4 s on the drawn
history: one tall bar, six safety and three program differences, and two open records. Click **Approve or decline MCL-1**.
**Appears:** the record *Robot B: safety configuration differs from sign-off*, status **Waiting for approval**.

### Shot 6 · Why it matters (1:12–1:30)
**Say:** "To stop the robot stopping, someone loaded a different settings file. Here is every setting, signed off and found. And why
each one matters, with its source. That part is fixed rules, not AI."

**Do:** scroll to the **Machine change** panel. Rest the pointer on *Emergency stop input (channel A): Configurable input 0
→ Not assigned*, then on *Reduced mode: tool speed limit 0.25 m/s → 0.75 m/s (+200%)*. Click **Why it matters**; hold 3 s on
the reason and its source.

### Shot 7 · Rovo does the paperwork (1:30–1:50) · *Best Agents*
**Say:** "It isn't mine to wave through, and it isn't the AI's. Rovo drafts the review note: what changed, why it matters,
what to ask the night shift. Nothing is posted until I confirm."

**Do:**
1. In the panel click **Ask Rovo to draft a review note**. Rovo opens with **Robot Log Reviewer** and *Draft a review note for
   MCL-1.*
2. Wait 20–25 s for the draft (cut the wait). Hold 4 s on it.
3. Type `Yes, post it.` and press Enter.
4. On Rovo's own card, **Add review note**, hold 2 s, then click **Confirm selected**.
5. Close Rovo and reload. Hold 2 s on the internal comment.

### Shot 8 · Decline (1:50–1:58)
**Say:** "Our safety engineer says no. And the signed-off file comes back attached, ready to load."

**Do:** in the approval panel click **Decline**. The status becomes **Restore required**. Scroll to **Attachments**; hold 2 s
on `default.installation`.

### Shot 9 · The faster program (1:58–2:12)
**Say:** "The faster program can stay. But somebody has to say why. Jira won't take it without a reason."

**Do:** open **MCL-2** and show the speed bars (250 → 800 mm/s, +220%). Status button → **Accept into baseline** → Jira refuses:
*Record why this change is acceptable…* Hold 2 s and close the message. In the panel's **Reason** type
`Trialled on day shift. Cycle time OK, no collisions.` and click **Accept into baseline**.
**Appears:** **Accepted into baseline**.

### Shot 10 · The robot proves it (2:12–2:28)
**Before rolling:** `scripts/shoot-prep.sh put-back` in another window.
**Say:** "The technician puts it back." Silent on the reply. Then: "And the next backup proves it. The record closes
itself. Nobody ticks a box."

**Do:** in the terminal, `./nightly-backup.sh`. The reply: *Received. The machine matches its signed-off configuration.* Hold
2 s. Wait 15 s (cut), then reload **MCL-1**: status **Restored**, the panel's last step *Verified*.

### Shot 11 · "Is it as we left it?" (2:28–2:44) · *Best app with Atlassian MCP*
**Say:** "On Thursday the builder comes for a service visit. Their AI asks once more." (silent while the answer appears) "Not entirely.
The safety settings are back. The faster moves stayed, and it knows who said yes, and why."

**Client:** the same Claude Code window, after `/clear`.
**Do:** type exactly `We have a service visit on cell 2 tomorrow. Is the robot as we left it?`
**Appears:** the tool calls, then an answer that must say both: safety settings restored (**MCL-1**), three faster moves accepted with the
reason you typed (**MCL-2**). If its first words are not close to "Not entirely", change the voice-over to match what it says.
**Film:** 2 s on the question, cut the wait, 9 s on the answer. Blur the name.

---

## Part 3. The close (11 s)

### Shot 12 (2:44–2:55)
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

1. [ ] **Reset the site (2 min):** `scripts/demo-reset.sh`. It runs in the background, touches no window, and must end with
   `0 records`. It deletes the project's records and comments and adds the two robots again. If it says *SESSION EXPIRED*, run
   `MCL_SECRETS=$PWD/.dev/secrets-prod scripts/prod-reset.sh` instead (5 min, uses the shared Safari window).
2. [ ] **Starting state:** Machines shows **2** under *Match sign-off* and no open records. The first records will then be
   MCL-1 (safety) and MCL-2 (program). If the numbers differ, use the ones you see.
3. [ ] **You are the safety approver:** Settings (⚙) → Marketplace apps → Robot Log → **Sign-off**.
4. [ ] **Tour:** open Settings, Machines and one record once and close the tour, so it doesn't appear mid-shot. (A record exists
   only after shot 3: click **Skip** there before rolling shot 6.)
5. [ ] **MCP switch on:** `../tools/mcp-enable "Robot Log"`, or admin.atlassian.com → Apps → Sites → your site → Connected
   apps → Robot Log → View app details → Tools → **Enable tools**.
6. [x] **MCP client (done, tested 22 Dec):** Claude Code is signed in directly to Robot Log's MCP server (`robotlog`, 5 tools), and the
   *robot-log* skill is in the folder. Start it with
   `cd ~/codegeist-mcp-demo && CLAUDE_CONFIG_DIR=~/claude-accounts/him claude`, then check that `/mcp` shows `robotlog` connected, and
   `/clear`. If it asks you to sign in again, do it before filming: the sign-in page shows your email, so never record it.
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
  twice. Slow down for shot 4.
- **One take per shot.** Hold still 2 s before and after each action; that is your cutting room.
- **Cut:** Rovo's 20–25 s, the wait for the MCP answer (not the tool calls or the answer), page loads, the 15 s after each backup. **Never cut or speed up:** the two terminal
  replies, *Not assigned*, Rovo's confirmation card.
- **Order matters:** shots 3 to 11 build on each other. If one goes wrong after shot 8, reset and start again from shot 3.
- **Cards and captions** follow [THEME.md](THEME.md): Inter, text `#292A2E` on a white box with a 1 px `#DDDEE1` border and 12 px
  corners, lower left. No gradients, no dark title cards, no wipes or zoom effects.
- **Music:** low pulse in Part 1, nothing in shot 4, calm from shot 10. Use only music you may publish.

## YouTube

**Title**

```text
Robot Log · What changed on Robot B last night?
```

**Description** (delete the lines in brackets that don't apply)

```text
What happened to your robot last night?

"Fixed it," says the night shift. Fixed it how? Robot Log turns the backups a plant already takes into change records in Jira Service Management: what changed since sign-off, by how much, and why it matters. Safety changes go to the safety engineer for approval. A Rovo agent drafts the review note and posts it only after you confirm. When the robot is put back, the next backup proves it and closes the record.

Built on Atlassian Forge, with a Rovo agent and tools on the Atlassian MCP server.

Code and judge guide: https://github.com/thexplorers42/machine-change-log
Built for Codegeist 2026.

Disclosures: the opening is a re-enactment, and the plant, people, chat and paperwork are invented. The robot files are real (Team O2AC, World Robot Summit 2020, MIT licence; Universal Robots factory default, Apache-2.0), used here in a made-up order of events. Every app screen, reply, Rovo draft and MCP answer is real output from the production app. Waits are shortened. Names are blurred. The integrator's assistant is Claude Code.
[The narration is an AI voice.]
[Music: title, author, licence.]

Sources: Universal Robots forum, 2026 (forum.universal-robots.com/t/43248); Regulation (EU) 2023/1230, Annex III 1.1.9.
```

**Settings:** Public, not made for kids. Thumbnail: `submission/devpost/thumbnail-youtube.png`. Then paste the link into Devpost, `README.md` and `submission/DEVPOST.md`.
