# Machine Change Log: the demo film

- **Film:** `machine-change-log.mp4` (kept out of git until the film is published; the YouTube link goes here then), 3:14.9, 1920 × 1080, 30 fps, H.264 and AAC 192 kb/s
  (48 kHz stereo), 49 MB. Measured loudness −16.1 LUFS integrated, range 10.2 LU, true peak −1.3 dBFS.
- **Thumbnail:** [thumbnail.png](thumbnail.png), 1280 × 720, made from the film frame at 1:02.6. It does not show
  the twist.
- **Subtitles:** [narration.srt](narration.srt), 36 cues timed to the voice.
- **Key frames:** [frames/](frames/). The file name gives each frame's time in the film in seconds:
  - `k050.60-insight.png`: the backup script's one added line;
  - `k078.00-twist.png`: the four safety inputs now *Not assigned*;
  - `k108.70-rovo-confirm.png`: Rovo's *Add review note* card, waiting for a person to confirm;
  - `k140.90-accepted-with-reason.png`: the program change accepted, with its reason;
  - `k171.90-mcp-answer.png`: the integrator's MCP answer;
  - `k186.60-timeline-name-card.png`: Robot B's timeline under the name card;
  - `contact-sheet.png`: one frame every 5 s across the whole film.
- **Not committed:** the voice-only copy (`raw/burst/v2/machine-change-log_voice-only.mp4`) and all raw footage
  stay in the git-ignored `raw/` folder.
- **Story:** [../story-brief.md](../story-brief.md) has the six answers and the register. The script and shot list
  are in [../DEMO-SCRIPT.md](../DEMO-SCRIPT.md). This file is the film's audit, which DEMO-SCRIPT.md calls
  `AUDIT.md`: what is real, what was added in the edit, and what to disclose.
- **App version:** the **production** install of Machine Change Log, version **2.3.0** (major version 2, *Up-to-date*
  on the demo site). MCP tools were enabled, and no development install was on the site. Everything was filmed on
  21 Dec 2026 from the film starting state (`scripts/prod-reset.sh`). The demo site was reset to that state again
  afterwards.

## Beats

| Time | Beat | Picture | Voice |
|---|---|---|---|
| 0:00–0:36.6 | 1–2. The moment; why today fails | The diff of Robot B's signed-off files against last night's backup scrolls, stops on the safety checksum and zooms into it. Captions: the night shift's note; the integrator quote. | "Seven in the morning. The night shift left me one line…" / "The robot keeps no record of who changed what…" |
| 0:36.6–0:51.9 | 3. The insight | Terminal: `cat nightly-backup.sh` with its one added line boxed, then `./nightly-backup.sh`. The reply prints over silence. | "But the plant already backs the robot up every night… So what if the backup was the record?" |
| 0:51.9–1:07.8 | 4. Already in Jira | The Machine changes queue (2 records), then the safety record MCL-1: *Waiting for approval*, the approval panel. | "By the time I sit down, it's in Jira Service Management…" |
| 1:07.8–1:33.9 | 5. The twist (lands at 1:14) | The safety rows: four *Not assigned* inputs (boxed), the reduced-mode speed limit 0.25 → 0.75 m/s (boxed), the checksum; then the panel's *Why it matters* with its sources. | "To get past the stops…" / "The emergency stop inputs aren't assigned any more…" / "And the reduced mode speed limit is now three times…" |
| 1:33.9–1:55.7 | 6. People decide; Rovo drafts | *Ask Rovo to draft a review note* → Machine Change Reviewer's tool calls → the draft → "Yes, post it." → the *Please review / Add review note* card → **Confirm selected** → "I have posted the review note to MCL-1." → the internal note on the record. | "This isn't mine to wave through… It posts nothing until a person confirms." |
| 1:55.7–2:06.2 | 7. Decline | **Decline** → *Restore required* → the signed-off `default.installation` attached; the panel says the next backup verifies the restore. | "Declined." / "The signed-off file comes back attached, as a restore kit." |
| 2:06.2–2:23.0 | 8. The program change needs a why | MCL-2: three moves 600/250 → 800 mm/s; status menu → *Accept into baseline* → Jira's *Transition failed* (the validator); the reason typed in the panel → **Accept into baseline** → the accepted panel with the reason; status *Accepted into baseline*, Done. | "The faster program can stay, once someone writes down why. / The workflow won't accept it without a reason." |
| 2:23.0–2:37.5 | 9. The payoff | Terminal: the next backup; the reply prints over silence (*Received. The machine matches its signed-off configuration.*). MCL-1 now *Restored*, Done; the panel: "A later backup showed the machine back at its signed-off configuration." | "When the technician puts it back, the next backup proves it." / "The record closes itself. Nobody ticks a box." |
| 2:37.5–2:52.4 | 10. The integrator | An AI assistant in a terminal is asked "What changed on Robot B since handover, and who decided?" It calls the machine-change-log MCP tools 5 times, and the answer lists MCL-1 (declined, restored, verified by the 13:05 backup) and MCL-2 (accepted, with the reason). | "Later, the integrator is called out… One record both companies can trust." |
| 2:52.4–3:08.4 | 11. Resolved | Machines page: "Both machines match their signed-off configuration." → Robot B → Timeline (signed off, backup, records opened, restore required, accepted, restored). The regulation caption, then the name card. | "Nobody filled in a form. Nobody diffed a folder." / "The robot keeps the record. People make the call." |
| 3:08.4–3:14.9 | 12. For judges | The architecture diagram (`../diagrams/architecture.png`) with one caption line. | none |

314 words of narration in 2:19 of speech: about 136 words a minute while speaking, 97 over the whole film.

## What is real

- **Every Jira, JSM, Rovo and Machines-page frame** is screen footage of the production app on the demo site. It
  was recorded with ScreenCaptureKit in one browser window. Six takes were filmed in story order: `night`, `rovo`,
  `decline`, `program`, `restored`, `machines`. Every status, table, message and number on screen is the app's own
  output from that run. Nothing was mocked or retyped.
- **The two backups** were sent with the settings page's real one-line command (`scripts/film-backup.sh 1` and `2`).
  The terminal replies are the backup address's real responses.
- **The opening diff** is the real `diff -u` of Robot B's signed-off `default.installation` against the installation
  in the night's backup (both gunzipped). They are real UR5e files from Team O2AC's World Robot Summit 2020 solution
  ([o2ac/o2ac-ur](https://github.com/o2ac/o2ac-ur), MIT licence). The factory-default installation is from
  [Universal_Robots_ExternalControl_URCap](https://github.com/UniversalRobots/Universal_Robots_ExternalControl_URCap)
  (Apache-2.0). The checksums 4170629268 and 2748684593 are the files' own.
- **Rovo:** the draft, its tool calls and the confirmation card are real model output from that run. The note on the
  record was posted by Rovo's *Add review note* action after **Confirm selected**.
- **The validator refusal** in beat 8 is Jira's own *Transition failed* message from the app's workflow validator.
- **MCP:** the answer is real. Claude Code (Sonnet 5.5) was connected to the app's MCP server
  (`https://mcp.atlassian.com/forge/9c4d3b00-b07c-45c7-ae09-b188f42527d3`) through `--mcp-config`. Its tool calls
  and answer were recorded as an asciicast and are replayed frame by frame.
- **The terminals** in beats 3 and 9 are real pty recordings (asciicasts) of `nightly-backup.sh` running against
  the live backup address, redrawn from the recording.

## What was added or changed in the edit

- **Pointer and clicks.** The recorder hides the real pointer, and all clicking and typing was done by automation
  scripts (`src/take.py` in the browser, `src/termrec.py` in the terminals). The pointer and its click ring are
  drawn in afterwards. They glide to the elements that were actually clicked, at the moments they were clicked.
- **Typed text was scripted:** the reason in beat 8, "Yes, post it." in beat 6, the MCP question and the terminal
  commands.
- **Highlights and captions.** The amber boxes, the captions in the strip under the picture and the end name card
  were added in the edit.
- **Camera moves.** The pans and zooms are crops of the 2880 × 1542 recording; the page itself was never zoomed.
- **Timing.** Most footage plays between real time and about 2.2× speed. Waits are cut much shorter: Rovo's draft
  about 17×, the MCP answer 6×, the reply to the first backup 3× and page reloads up to 8.5×. One scroll (1:10–1:22,
  the safety rows) is slowed to 0.57×. A few shots hold their last frame or a static terminal for 2–6 s while the
  voice finishes: 1:05.5, 0:40–0:46, 0:49.6, 2:28 and 2:47.9.
- **Terminal presentation.** Terminals were redrawn wider than recorded (114 columns instead of 96), so the replies
  fit on one line.
- **MCP shot redactions.** Claude Code's welcome header (version, account plan, organisation notice, scratchpad
  path) is hidden.
- **Privacy blurs:**
  - the signed-in person's name (approver list, Rovo note author, timeline, the MCP answer);
  - avatars;
  - other projects' entries in the *Recent* list;
  - other hackathon apps' queue pages in the sidebar (Arrivals, CRA overview, Filings).

  These were applied in the page (`src/film-mask.js`) while recording, plus one post-blur box for the sidebar in the
  first take.
- **The quote caption** (0:26–0:36) reads "…[the robot] does not provide a reliable audit trail…". The source says
  "PolyScope 5 does not provide…" ([UR forum, 2026](https://forum.universal-robots.com/t/how-do-other-integrators-handle-handing-over-ur-programs-and-passwords-after-sat/43248)).
  The product name was replaced so that the film's own captions carry no third-party trademark.
- **The regulation caption** is from Regulation (EU) 2023/1230, Annex III 1.1.9
  ([EUR-Lex](https://eur-lex.europa.eu/legal-content/EN/TXT/HTML/?uri=CELEX:32023R1230)), paraphrased as in the README. The duty is the
  machine's and its manufacturer's.

## Dramatised (disclose)

- The cell, the people, the night shift's note, "seven in the morning" and "two in the morning" are dramatised. The
  records carry the run's real times (backup 12:51 UTC, decline 13:00, accepted 13:04, restored by the 13:05 backup).
- The backup script on screen (`src/nightly-backup.sh`) is a plausible example. A plant's own copy step will differ;
  the one added line (`curl … MCL_ADDRESS`) is the settings page's real command.
- "The integrator's own AI assistant" is dramatised. It is Claude Code, run by us with the demo site's account,
  connected to the app's MCP server. Its answer names the same signed-in person who made every decision; that name
  is blurred.

## Voice, music and sound

- **Voice:** Azure AI Foundry text-to-speech, model `gpt-4o-mini-tts`, voice *sage*. The lines and delivery notes are
  in [src/narration.json](src/narration.json). Every clip was checked by speech-to-text (`gpt-4o-transcribe-diarize`);
  three were regenerated for pronunciation ("Jira", "ticks a box", "diffed").
- **Music:** original, synthesised by [src/mix.py](src/mix.py) with numpy (no samples or third-party music):
  - D minor with a clock tick and a low pulse for the morning;
  - a lift for the insight, then silence under the first reply;
  - an F major settle;
  - silence on the e-stop line, then a low drone under the twist;
  - a soft B flat bed under the decisions;
  - silence under the second reply;
  - D major from the payoff to the end.

  The music ducks about 7 dB under the voice.
- **Interface sounds:** synthesised mouse clicks and key presses at the logged click and keystroke times. Fast
  scripted typing is thinned to a believable rate.

## Third-party names that remain on screen (caveat)

The app's own screens name the robot model (*UR5e*) and cite their sources ("Universal Robots PolyScope 5 Software
Handbook (SW 5.26)…") in the panel and the record. These are factual references in real app output, not branding,
and the film's captions and narration do not use them. Blurring them would hide the app's sources. Atlassian product
names (Jira, Jira Service Management, Rovo, Forge) are the hackathon's own platform. The MCP beat shows Claude Code's
interface but not its name or logo.

## Upload description (ready to paste)

> Seven in the morning, the night shift's note says "Robot B kept stopping. Fixed it." Machine Change Log turns the
> backups a plant already takes into change records in Jira Service Management: what changed since sign-off, in which
> file, by which rule, with safety changes sent to the safety engineer for approval. Rovo drafts the review note, Jira's
> workflow asks for a reason, and the next backup proves a restore and closes the record by itself. Built on Forge, with
> a Rovo agent and an MCP server.
>
> Disclosures: the narration is an AI voice (Azure AI Foundry text-to-speech) and the music is original, generated in
> code. The cell, people and clock times are dramatised; the robot files are real (O2AC, MIT licence; Universal Robots
> factory default, Apache-2.0), and every app screen, reply, Rovo draft and MCP answer is real output from the
> production app. Clicks and typing were scripted and the pointer was drawn in afterwards; waits are shortened and one
> scroll is slowed. The integrator's assistant is Claude Code connected to the app's MCP server. Names are blurred.

## Checks on the final cut

- **File:** H.264 1920 × 1080 at 30 fps and AAC 48 kHz stereo, 194.9 s, checked with ffprobe. Loudness measured with
  ebur128 on the burst VM: −16.1 LUFS integrated, loudness range 10.2 LU, true peak −1.3 dBFS.
- **Picture:** the 20 key frames and the contact sheet (one frame every 5 s) were checked by eye for highlight boxes,
  blurs and loading states. Single frames were also rendered locally around every beat while editing.
- **Words:** the final mix was cut in the pauses between lines, and each of the 15 pieces was put through
  speech-to-text (`gpt-4o-transcribe-diarize`). Every line came back as scripted, music and all. The only
  differences were sound-alikes: "Robot bee" for Robot B, "change sent sign-off" for "changed since sign-off" (a
  second pass, cut in different places, heard "changed since"), and "RestoreKit". "Jira Service Management" and "Rovo"
  were heard correctly.
- **Not done:** nobody has watched the film in real time or listened to it with their own ears. Everything above was
  checked from frames and speech-to-text.

## Rebuild

1. Takes: `src/take.py <take>` (one browser lock per take). Terminals: `src/termrec.py`.
2. Voice: `src/tts.py [ids]`, then `src/transcribe.py` to check each clip.
3. Edit: [src/edit.py](src/edit.py) holds the shots, cameras, captions, voice and music cues. Check single frames
   locally with `src/render.py --frames 12.5,80 --png-dir <dir>`.
4. Render on a burst VM (never locally):

   ```sh
   burst run -s d16 --no-spot -t 60 -i <bundle>/film -o raw/burst/vN -- 'bash $IN/film/src/build.sh $IN/film $OUT'
   ```

   `<bundle>/film` holds `src/` and the `raw/` files the edit reads. `build.sh` renders the picture in 6 parallel
   runs, mixes and normalises the sound, muxes the film and the voice-only copy, and extracts key frames, a contact
   sheet, `probe.json` and `loudness.txt`. A run takes about 5 minutes. Use `--no-spot`: the first Spot VM was
   evicted mid-run. The final cut is `raw/burst/v2`; v1 had one highlight box in the wrong place at 1:15–1:22.
5. Thumbnail: `src/thumbnail.py <frame at 1:02.6> thumbnail.png`.
