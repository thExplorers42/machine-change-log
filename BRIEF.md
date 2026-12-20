# Idea brief: Machine change log ("Track changes, for robots")
- **Folder:** apps/machine-change-log
- **Assigned Jira project keys:** MCL (plus MCL2 if needed)
- **Likely category:** Specialized Industries (manufacturing). This is also physical AI.

## The pain (strongest practitioner evidence across all our research: 34+ quotes)
After an integrator hands over a robot or PLC cell (the site acceptance test, SAT), nobody controls its configuration.
- Who changed the robot or PLC program, or a safety setting, is unknown. Backups are missing, the logic is locked, or nobody knows where the source is.
- People cope with VS Code folder diffs, FTP backup scripts, liability waivers before handing over safety passwords, and emails attached to the SAT.
- A Universal Robots integrator: "PolyScope 5 does not provide a reliable audit trail."
- Any safety-related change needs a new risk assessment, and integrators refuse the liability.
- A retrofit can make it legally "a new machine" (CE marking).
- **EU Machinery Regulation (EU) 2023/1230 applies from 20 Jan 2027.** Annex III 1.1.9 and 1.2.1(f) require:
  - identifying the safety software installed on the machine
  - collecting evidence of software and configuration modifications
  - a **5-year tracing log of safety software versions**

Evidence files:
- /Users/saurabh/Documents/a/code.noindex/hackathons/codegeist/codegeist-context/research/round4-physical-ai/3-industrial-cobots/SUMMARY.md and voices.csv
- /Users/saurabh/Documents/a/code.noindex/hackathons/codegeist/codegeist-context/research/round3/f-physical-ai/regulation.md (verified legal text)
- /Users/saurabh/Documents/a/code.noindex/hackathons/codegeist/codegeist-context/research/round4-physical-ai/SYNTHESIS.md

## Pitch line (video only)
"Google Docs shows who changed what. Robots don't. Someone made Robot 3 faster last night. Was it still safe?"

## Starting direction
**Reimagined:** changes are detected, not declared.
1. **Each machine or cell is a registry object** (Assets if usable) holding its signed-off SAT baseline, its program versions and a safety checksum.
2. **Program and backup changes arrive automatically** (e.g. a backup lands in Bitbucket, or an upload). The app detects the difference against the baseline.
3. **Rovo explains the change in plain language** and flags whether it touches safety-relevant parameters (speeds, zones, safety I/O, payload).
4. **Safety changes are gated.** A Jira workflow requires a safety re-check and sign-off before the change is accepted. Integrators and OEMs take part through the JSM portal without licences.
5. **"What changed since sign-off?"** is answered via Rovo and MCP. The version history is the regulation's trace log.

## Real data leads
- Open robot and PLC programs. Verify the licences:
  - Universal Robots URScript examples
  - ABB RAPID or KUKA KRL examples on GitHub
  - TcOpen (MIT)
  - PLCopen XML samples
  - OpenPLC examples
- No real plant programs are public, so be honest about that.
- Real fault and parameter documentation from vendor manuals for what counts as safety-relevant.

## Award fit
- **Category:** manufacturing.
- **Bonus:** Best Agents (a plain-language change explainer and safety triage), MCP, or Marketplace. Bitbucket is a differentiator: very few entries use it.

## Watch out
- Bitbucket needs a Bitbucket Cloud workspace. Check it; if it is missing, log a human step and design a fallback (e.g. attachments or uploads) so the demo never depends on it alone.
- Don't build a PLC IDE or a vendor backup tool (Octoplant and Copia exist). We are the change-and-safety workflow layer on Atlassian.
