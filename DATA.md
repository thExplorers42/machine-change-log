# DATA.md: what data the app uses, where it came from, and what is synthetic

Rule followed: real files first; every transformation is listed; anything made up is labelled in the product too.

## 1. Real robot backups: Team O2AC, World Robot Summit 2020 (primary dataset)

- **Source:** https://github.com/o2ac/o2ac-ur, folder `catkin_ws/src/o2ac_routines/urscripts/` (repo description: "The
  solution used by Team O2AC at the World Robot Summit 2020 Assembly Challenge").
- **Licence:** MIT, "Copyright (c) 2020 Team O2AC" (checked with the GitHub API, `license.spdx_id = MIT`, and the
  `LICENSE` file, copied to `data/sources/o2ac/LICENSE`). MIT allows copying and redistribution with the notice.
- **What it is:** the contents of the `/programs/wrs2020` folder of two real **Universal Robots UR5e** robots
  (`a_bot`, serial 20205500180, and `b_bot`, serial 20205500607), pulled off the robots with the team's own backup
  script `COPY-UR-SCRIPTS.sh` (copied to `data/sources/o2ac/`):
  ```
  sshpass -p "easybot" scp -r root@192.168.1.42:/programs/wrs2020 catkin_ws/src/o2ac_routines/urscripts/b_bot
  ```
  That script is exactly the "homegrown backup script" practitioners describe (USER.md, step 2). Our ingestion design
  adds one line to a script like it.
- **Size of what we took:** 552 KB, 14 current programs (`.urp`), 122 earlier versions of those programs (`.old0` …
  `.old9`, written by PolyScope on the robot), and 6 installation files (`.installation`) holding the safety
  configuration. Full repo folder: 47 + 365 program files.
- **File formats (verified by opening them):**
  - `.urp` and `.oldN`: gzip-compressed XML program tree (`<URProgram ... robotSerialNumber="20205500607"
    crcValue="..." lastSavedIn="5.10.0.106288">`), with `Move` nodes (`motionType`, `speed`, `acceleration`) and
    `Waypoint` nodes (joint angles, TCP offset).
  - `.installation`: gzip-compressed XML; the `<SafetySettings>` element contains INI-style sections
    (`[SafetyLimits Normal Values]`, `[SafetyLimits Reduced Values]`, `[SafetyIOConfiguration Inputs]`,
    `[SafetyLimits BoundaryPlane0..7]`, `[Safety Checksum] crc = ...`, …), plus TCP, payload and safe-home settings.
- **Measured facts we rely on (from our own scripts over the files):**
  - Three distinct safety checksums appear on these robots: `1475618907`, `2748684593`, `4170629268`.
  - `1475618907` equals the checksum of the factory-default installation in Universal Robots' own simulator image
    (section 2), and the safety values are identical, so it is the factory-default safety configuration.
  - `b_bot/default.installation` (crc 4170629268) differs from `b_bot/free_default.installation` (crc 2748684593) in
    exactly these safety values: emergency-stop input A/B (configurable inputs 0/1 vs unassigned), reduced-mode input A/B
    (2/3 vs unassigned), reduced-mode tool speed limit (0.25 vs 0.75 m/s).
  - `a_bot/wrs2020.10.installation` → `a_bot/free_default.installation`: tool payload 1.0 → 1.27 kg, centre of gravity
    moved, safeguard-reset inputs unassigned, checksum 1475618907 → 2748684593.
  - Real edits that made a robot faster: `b_bot/pulley_v3.old8` → `.old7` raised three linear moves from 600, 600 and
    250 mm/s to 800 mm/s; `b_bot/taskboard_place_hook.old3` → `.old2` raised a move from 800 to 1200 mm/s (both
    checked with a structural diff, not just a value scan: a naive scan also "found" `a_bot/bearing_plate_pick`, which
    is really a MoveL replaced by a MoveJ, so the engine must align moves by structure, not by position).
  - Real edits also include waypoint renames with identical joint angles (`Waypoint_1` → `above_repos` in
    `a_bot/bearing_plate_pick.old1` → `.old0`), which the engine must report as a rename, not a motion change.
  - The `crcValue` stored in each saved program shows which safety configuration was active when it was saved, so the
    files also contain the robots' real safety-configuration history (factory default → 2748684593 → 4170629268 on
    b_bot).

## 2. Universal Robots factory-default installation (reference)

- **Source:** https://github.com/UniversalRobots/Universal_Robots_ExternalControl_URCap, file
  `.github/dockerursim/.vol/default.installation` (an installation saved by URSim, PolyScope 5.5).
- **Licence:** Apache-2.0 (GitHub API; `LICENSE` copied to `data/sources/ur-externalcontrol-urcap/LICENSE`).
- **Use:** proves what UR's factory-default safety configuration looks like (checksum 1475618907, normal-mode tool
  speed 1.5 m/s, reduced 0.75 m/s, power 300 W, force 150 N …), so the app can tell a user "this robot still runs the
  factory-default safety limits".

## 3. What counts as safety-relevant: vendor documentation (cited, not copied)

- The classification rules are a table in code (`src/engine/rules/ur.js`), one row per parameter family, each with a
  human label, unit conversion and a source note. The parameter names are the real keys from the files above; their
  meaning follows the Universal Robots e-Series user manual (PolyScope 5) safety-configuration chapter. Exact manual
  citations are collected in `EVIDENCE.md` once verified.
- No rule depends on a language model. A change is "safety" because of which key changed, never because an AI said so.

## 4. What is synthetic, and how it is labelled

| Synthetic element | Why | How it is labelled |
|---|---|---|
| The plant, line and cell names ("Line 2, bearing and pulley cell") and the people's roles | No real plant data is public | Machine and project descriptions say "Sample data" |
| The **order** in which backups arrive in the demo, and their timestamps | The repo has one public commit; PolyScope's `.oldN` order gives program history but not wall-clock time | The sample-backup list in Settings says "Real files from O2AC (MIT); arrival times are simulated" |
| The night-shift safety change on Robot B uses the real settings of `free_default.installation`, saved under the name `default.installation` | To reproduce the common case "safety settings edited and saved over the default installation" | Same label; the change record links to this file |
| Robot A's gripper change runs `a_bot/free_default.installation` (signed off) → `a_bot/wrs2020.10.installation` (found): the reverse of the pair in section 3 | The demo needs one safety change a safety engineer would approve: in this direction the payload drops 1.27 → 1 kg, the centre of gravity moves, and a two-channel safeguard-stop reset input is added (configurable inputs 0/1) | Same label as above (arrival order is simulated); file contents are unchanged |
| Integrator organisation name | Needed for the portal story | "Sample integrator" |

## 5. Data we looked at and did not use (and why)

- Universal Robots ROS driver / client library URScript files (Apache-2.0): real, but they are driver code, not cell
  programs; no safety configuration.
- `o2ac-ur` `.script` and `.txt` files: generated by PolyScope from the `.urp` and the installation, so comparing them
  would double-count every change. The app records their hash but does not classify them.
- ABB RAPID / KUKA KRL samples from ROS-Industrial drivers (BSD/Apache): real code, but driver code without a cell
  safety configuration. Possible later as a second vendor (see SPEC.md, "Not built").
- No real plant's backups are public (expected: they are confidential). We say so in the README and the video.
