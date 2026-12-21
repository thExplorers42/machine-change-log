# USER.md: who this is for, and what their day looks like

All quotes below are verbatim from pages that were read; the source file is
`codegeist-context/research/round4-physical-ai/3-industrial-cobots/voices.csv` unless a URL says otherwise.

## 1. The user

**Primary user: the plant's controls engineer who owns the robot cells after handover.**
Real titles: *Controls Engineer*, *Automation Engineer*, *Manufacturing Engineer (Automation)*, *Robotics Engineer*.
One person, often alone, responsible for 5 to 50 robots and PLCs they did not program.

Why this person, not the integrator: after the site acceptance test (SAT), responsibility moves to the plant.

> "After SAT ensuring that the application runs safely is not up to the integrator but to the customer... If security
> measures are changed, then a new Risk assesment has to be done, but that is up to the customer then... a mail or note
> in the SAT would do the deed of written proof that the customer knows of the responsabilities."
> End-user automation engineer, Universal Robots forum, 2026-09-02,
> https://forum.universal-robots.com/t/how-do-other-integrators-handle-handing-over-ur-programs-and-passwords-after-sat/43248

> "We've never received a machine that I didn't have to make at least some changes or additions that weren't worth a
> change order. Not to mention regular changes to accommodate line changes or emergency spare parts issues."
> Factory controls engineer, r/PLC, 2026-06-03, https://reddit.com/r/PLC/comments/1tv63kl/

**The people around them (they use the same record, in their own place):**

| Person | Real title | What they need from the record | Where they touch it |
|---|---|---|---|
| Maintenance technician on night shift | Maintenance Technician, Robot Technician | To fix the line without filling in a form first | Nowhere new. Their change is detected, and the review note lists what to ask them. |
| Safety engineer / EHS | Machine Safety Engineer, EHS Engineer | To know which changes touch safety, and to decide: re-assess or put it back | JSM approval (in Jira or in the customer portal) |
| Integrator's service engineer | Field Service Engineer, Robot Application Engineer (external company) | "What changed since our SAT?" before a service call; proof of who changed what | JSM portal (no Jira licence), or their own AI assistant through MCP |
| Plant engineering manager (buyer) | Engineering Manager, Plant Engineering Lead | Evidence for audits, insurers and the EU Machinery Regulation; fewer "4-hour vendor calls" | Machines page, Rovo questions |

## 2. Their day today, step by step (and the tools they actually use)

The scene: a UR5e cobot cell ("Robot B", bearing and pulley assembly) was handed over after SAT. The safety
configuration was validated in the risk assessment; its checksum is written in the SAT document.

1. **02:10, night shift.** The cell keeps faulting. The technician speeds up a slow move and, to get past a nuisance
   stop, loads a different installation file on the teach pendant. The line runs again. Nothing is written down: there is
   no form at 2 a.m., and the teach pendant keeps no audit trail.
   > "our concern is that PolyScope 5 does not provide a reliable audit trail showing who accessed the robot or what
   > changes were made." UR integrator, UR forum, 2026-08-27 (thread above)
2. **03:00.** If the plant is disciplined, a backup script copies the robot's `/programs` folder somewhere (a file share,
   a git repo). Many plants have no current backup at all.
   > "Bonus points you can wrap this all in a batch file and iterate thru robot IPs and do a mass backup of all your
   > robots." Controls engineer, r/PLC, 2025-01-07, https://reddit.com/r/PLC/comments/1hw2v0f/
   > "You got several DCS systems, 37 stand alone PLCs and panels from different vendors and on half of them noone knows
   > where the source code is." OT compliance engineer, r/PLC, 2026-12-09
3. **07:00, shift handover.** The controls engineer hears "Robot B had problems, maintenance tweaked something". To find
   out what, they pull the current backup and compare it by hand with the last known good one.
   > "We take a backup and I personally use the Diff Folders extension in vscode to quickly compare two /programs
   > folders" UR integrator, UR forum, 2026-09-01 (thread above)
4. **07:30.** They check whether the safety checksum on the pendant still matches the one in the SAT binder. If it does
   not, they have to work out which of ~150 safety values changed, by eye.
   > "I'm interested in comparing it to a user-defined value, which would be set to match the safety configuration/check
   > sum ID that was validated in our safety-related risk assessment." Cobot application engineer, UR forum, 2023-01-12,
   > https://forum.universal-robots.com/t/get-safety-configuration-unique-identifier-via-script-safety-config-changes-with-external-safety-device/26135
5. **08:00.** If safety changed, they walk to EHS. Someone must decide: put it back, or re-do the risk assessment. The
   integrator will not take the liability.
   > "There will be companies that ask for a formal ... safety evaluation of their application; you need to be prepared
   > to address that and your own risk/liability for doing that work (if you choose to, I wouldn't)." Integrator,
   > r/PLC, 2023-09-05, https://reddit.com/r/PLC/comments/16a5l6z/
   > "We have a liability waiver that we have customers sign before handing over the safety password" UR integrator,
   > UR forum, 2026-08-27
6. **Later that week.** The cell stops again. The integrator is called. Before fixing anything they must first rebuild
   the history:
   > "If the cell later stops, we cannot immediately know whether the fault is related to our original software or to a
   > change made by the customer. Before troubleshooting the actual fault, we may therefore need to obtain the current
   > backup/support file, compare them with our approved SAT version and possibly restore the original version."
   > UR integrator, UR forum, 2026-08-27
7. **Audit / incident / insurer.** Someone asks "which safety software and settings has this machine run since
   handover, and who approved each change?" The answer is spread across emails, a binder and memory.
   > "i've noticed in smaller teams it's often just 'the senior guy knows' and that makes audits stressful." Machine
   > designer, r/PLC, 2026-03-02

## 3. Where exactly it hurts

| Pain | Evidence | Cost |
|---|---|---|
| Changes are not recorded, because recording is a separate chore at the worst possible moment | Steps 1, 3; "PolyScope 5 does not provide a reliable audit trail" | Every later question starts with forensics |
| Finding *what* changed is manual diffing of files the engineer did not write | Step 3, 4: VS Code folder diff, checksum compared by eye | Hours per incident; "4 hour vendor call vs 5 minute fix" (SUMMARY.md, pain #1) |
| Nobody can tell quickly whether a change touched **safety** | Step 4, 5 | Injury and legal exposure: "Everything is fine and everyone is happy… until somebody gets hurt." (UR forum expert, 2023-12-28, https://forum.universal-robots.com/t/remote-control-of-ur/31726) |
| Liability between plant and integrator is settled by waivers and emails | Step 5, 6 | Disputes, refused service, slow restarts |
| New EU machinery law asks machines for this evidence | EU Machinery Regulation (EU) 2023/1230 applies from **20 January 2027** to machinery placed on the market, and binds the machine and its manufacturer. Annex III 1.1.9: machinery "shall collect evidence of a legitimate or illegitimate intervention in the software or a modification of the software installed ... or its configuration"; 1.2.1(f): a tracing log of safety software versions uploaded "for five years after such upload". Source: `codegeist-context/research/round3/f-physical-ai/regulation.md` (verified against EUR-Lex). | A "substantial modification" makes the modifier the manufacturer (Art. 3(16), Art. 18) |

## 4. What they would pay or fight for

- **Not having to diff anything.** "Tell me what changed since sign-off, in words I can act on, with the exact values."
- **Knowing by 7 a.m. if anyone touched safety overnight**, without walking to the cell.
- **One neutral record** the plant and the integrator both trust, so liability is a fact, not an argument.
- **Evidence for the Machinery Regulation without a new system** to learn or another form to fill.
- They would fight *against*: AI that writes or changes control logic, extra forms, and any tool that needs a new login
  for outside companies. Practitioners welcome AI for paperwork and reject it for logic: see SUMMARY.md, "3 surprises"
  #1 ("if it goes wrong on site I want to have wrote it").

## 5. What would make them say "finally"

> "I walked in, opened Jira, and it already said: *Robot B differs from its signed-off configuration: the emergency-stop
> inputs were unassigned and the reduced-mode speed limit went from 250 to 750 mm/s at 02:14. Safety sign-off requested
> from EHS.* I clicked Decline, the tech restored it, and the 03:00 backup closed the ticket by itself."

## 6. Design consequences (remove steps, add none)

| Today's step | With the app | Steps removed |
|---|---|---|
| Write an MOC form before changing (skipped at 2 a.m.) | Nothing. The next backup is compared with the signed-off one; the change record writes itself | 1 (and the one nobody did) |
| Pull backup, diff folders in VS Code | Change record already lists each difference in plain language, with before → after and the file | 2 |
| Compare checksum with the SAT binder by eye | Checksum compared automatically; a mismatch is a safety change | 1 |
| Walk to EHS, explain, decide | Safety change goes straight to the safety approver (JSM approval; approve in Jira or in the customer portal) with the evidence attached | 2 |
| Restore, then hope someone checks | The next backup proves the restore and closes the record | 1 |
| Rebuild history for an integrator, auditor or insurer | Ask Rovo, or the integrator asks from their own AI client through MCP: "What changed since SAT?" | many |

**What the user does that is new:** add one line to the backup script they already run (or attach a backup in the
portal), and click Approve / Decline. Everything else is either automatic or something they already do in Jira.

**What we will not build:** a PLC/robot IDE, a backup tool (Octoplant and Copia exist), or AI that edits robot code.
The app is the change-and-safety workflow layer on Atlassian, nothing else.
