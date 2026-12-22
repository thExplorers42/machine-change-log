---
name: robot-log
description: Answer questions about a plant's robots from its Robot Log (a Jira app) through MCP. Use when someone asks what changed on a robot since sign-off or since the site acceptance test (SAT), whether a robot still matches its signed-off configuration, who approved a safety change, or what to check before a service visit.
license: MIT
metadata:
  mcp-server: https://mcp.atlassian.com/forge/9c4d3b00-b07c-45c7-ae09-b188f42527d3
  tools: list-machines get-machine-status get-change-record get-safety-history search-changes
---

# Robot Log over MCP

Robot Log compares every backup of a Universal Robots cobot with the configuration that was signed off
at handover, and keeps the differences and the decisions on them as Jira Service Management records. This skill
is for an AI client outside the plant, for example a robot integrator's own assistant, connected to the plant's
Jira site through the Atlassian MCP server. The tools only read. Every decision stays with the plant's people.

## Connect

1. A site admin of the plant's Jira enables the app's tools: admin.atlassian.com → Apps → Sites → (site) →
   Connected apps → Robot Log → View app details → Tools ("Expose tools to MCP-compatible apps") →
   Enable tools → Enable.
2. Add `https://mcp.atlassian.com/forge/9c4d3b00-b07c-45c7-ae09-b188f42527d3` as a remote MCP server and sign in. In
   Claude Code: `claude mcp add --transport http robot-log <that address>`, then `/mcp`. If you registered your own copy
   of the app, use its app id. Sign in with an Atlassian account that can see the plant's Machine changes project. The tools answer only if that account can
   browse the project.

## Tools

| Tool | Inputs | Use it for |
|---|---|---|
| `list-machines` | `state` (optional: matches, needs-review, needs-signoff, restore-required, overdue, no-backup) | Which robots exist, and which differ from sign-off |
| `get-machine-status` | `machine` (name such as "Robot B", id or serial number) | Every difference between the latest backup and sign-off: setting, signed-off value, found value, category, why it matters |
| `get-change-record` | `issueKey` (for example MCL-12) | One record: status, differences, the rule behind each one, decisions so far |
| `get-safety-history` | `machine` | The trace log of signed-off safety configurations: checksum, date, who approved, why |
| `search-changes` | `machine`, `days` (default 30), `type` (backup, record-opened, accepted, restore-required, restored, signed-off, or `decisions` for all decisions), all optional | What happened across machines in a period |

## Recipes

**"What changed on Robot B since our SAT?"**
1. `get-safety-history` for Robot B. Entries come newest first: the oldest is the configuration signed off when
   the robot was added (usually at handover); the others are approved changes.
2. `get-machine-status` for Robot B: what differs right now from the current sign-off.
3. `search-changes` for Robot B with enough `days` to reach the SAT date: every record opened, accepted or
   restored since.
Answer in that order: what was signed off, what changed with approval (who, when, why), what differs now.

**"What changed on Robot B last night?"**
1. `search-changes` with `machine: "Robot B"` and `days: 1`.
2. `get-change-record` for each record it names, for the values and why they matter.
Lead with safety changes. Then give the program changes, and end with whose decision each record is waiting for.

**"What changed on Robot B since our SAT, and who decided?"** (the short version)
1. `search-changes` with `machine: "Robot B"`, `type: "decisions"` and enough `days`.
2. `get-change-record` for each record it names, for the values that changed.
3. `get-machine-status` for Robot B, to end with how the robot stands today.
Give one line per record: key, what changed (old value to new value), the decision, who, when, and the reason if one
was given. If no reason was recorded, say so.

**"Before the service visit: is the cell as we left it?"**
`get-machine-status` for each robot of the cell. If a safety difference is open, say so first and name the
record. A safety difference means the safety configuration the risk assessment was based on is not the one
running.

**"Who approved the payload change on Robot A?"**
`get-safety-history` for Robot A, then `get-change-record` for the record named in that entry.

## Rules

- Quote settings, values, units, dates and record keys exactly as the tools return them.
- Keep the app's categories. A safety difference is never "minor": the category comes from a rule with a
  published source, not from you.
- Never tell anyone that a safety change is acceptable or that a robot is safe. Say what the record shows and who
  decided it.
- If a tool says the app is not set up or a machine is unknown, say so; do not guess.
