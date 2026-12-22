# Robot Log: the simple script (about 2 minutes)

This replaces the voice-over in [SHOOT-SCRIPT.md](SHOOT-SCRIPT.md). Prep, reset, props and the YouTube text are still there.

| # | Say | Show and do |
|---|---|---|
| 1 | "Hey, I'm [name]. Imagine I'm an engineer at Fernhill, a small factory where robots help us put parts together. I look after the robots." | You on camera |
| 2 | "This morning I found a message from the night shift. Robot B kept stopping, so Tom fixed it. Great. But what did he change? He's gone home, and his phone is off." | The chat on a phone: scroll slowly from "fixed it 👍" down. End on the title card for a second |
| 3 | "This matters, because people work next to these robots. If someone changes a safety setting and nobody writes it down, a person could get hurt. And our only records are a USB stick and a paper binder." | The USB stick, then a finger on the binder page |
| 4 | "That's why we built Robot Log. It lives inside Jira. Our robots already save a backup every night, so we send that backup to Robot Log, and it compares it with the setup we signed off." | Terminal: type `./nightly-backup.sh`, press Enter, hold on the reply. Wait 15 seconds (cut) |
| 5 | "Now I just ask my AI assistant. It reads Robot Log through Atlassian's MCP server." | Claude Code: type `What changed on Robot B last night?`, press Enter. Show the tool names, cut the wait |
| 6 | "And there it is. The connection for an emergency stop button was switched off. Someone could press that button, and the robot wouldn't notice." | Zoom to the emergency stop inputs, *Not assigned*. Hold. No music |
| 7 | "Jira already has a record of it, waiting for our safety engineer. It shows what we signed off, what it is now, and why it matters." | **Machines** (reload) → **Robot B** → **Approve or decline MCL-1**. In the **Machine change** panel, point at *Emergency stop input (channel A)*, then click **Why it matters** |
| 8 | "Our Rovo agent writes the review note, and asks me before it posts anything." | **Ask Rovo to draft a review note**. Cut the wait. Type `Yes, post it.`, press Enter, then **Confirm selected** |
| 9 | "Our safety engineer says no: put it back. The file we signed off is attached, ready to load." | Close Rovo, reload. Approval panel → **Decline**. Then scroll to **Attachments** |
| 10 | "Tom also made the robot move faster. That one can stay, but someone has to say why." | Open **MCL-2**. In **Reason** type `Trialled on day shift. Cycle time OK, no collisions.` → **Accept into baseline** |
| 11 | "We put the safety settings back. The next backup proves it, and the record closes itself. Nobody has to remember to tick a box." | First, off camera: `scripts/shoot-prep.sh put-back`. Terminal: `./nightly-backup.sh`, hold on the reply. Wait 15 seconds (cut). Reload **MCL-1**: **Restored** |
| 12 | "Robot Log. What happened to your robot last night? Now you'll know." | **Machines**: both robots under *Match sign-off*. Then the end card |

## Notes

- **Shots 4 to 11 build on each other.** If one goes wrong, reset and start again from shot 4.
- **Shot 5 must start before 1:00.** If you run long, shorten shot 3 first, then drop the binder.
- **Shot 6:** the AI's wording differs each time. It should name the emergency stop inputs as not assigned. If it doesn't, ask again.
- **Shot 9:** your own account is the approver, so your name shows. Blur it, and the name in shot 6.
- **YouTube description:** change "The integrator's assistant is Claude Code." to "The AI assistant is Claude Code.", because here you ask the question yourself.
