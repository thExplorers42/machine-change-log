# DECISIONS.md

Each decision: what, why, what it costs. Newest last.

1. **Persona: the plant's controls engineer after SAT handover** (not the integrator). The plant owns the machine,
   carries the Machinery Regulation duty after a substantial modification, and already runs Jira/JSM in the cases we
   found. Integrators join as portal customers or through MCP, without licences.
2. **Detected, not declared.** Records are opened from the backups plants already take, not from a form. People only
   answer why and whether it is acceptable. This is the innovation; the UI stays standard Jira.
3. **Deterministic rules decide safety, AI only drafts paperwork.** Practitioners distrust AI on safety; a rule with a
   source is auditable. No Forge LLM (billed, and not needed). Rovo writes notes and answers questions.
4. **Universal Robots first, real files only.** The O2AC dataset (MIT) gives two real UR5e robots, 136 program
   versions and 6 installation files with real safety-checksum changes. Generic text adapters are P2.
5. **Intake by web trigger plus portal attachment.** One `curl` line in the existing backup script, or a portal
   request with an attachment. Bitbucket is off the critical path (token has no Bitbucket scopes; most plants keep
   backups on a file share).
6. **Own company-managed workflow with native JSM approvals** configured by status properties. Approve/decline by
   email or portal comes for free, and approvers need no agent licence.
7. **Jira status is the single source of truth for decisions.** The app reacts to status changes, so a board drag, an
   email approval and the panel button all behave the same.
8. **At most one open safety record and one open program record per machine.** Further drift updates the open record.
   Avoids record floods from repeated nightly backups.
9. **Storage: Forge KVS + custom entities, content-addressed by SHA-256.** Parsed models are small JSON; raw files are
   kept (compressed, chunked) for the restore kit and are also attached to records as evidence.
10. **Synthetic parts of the demo are labelled** (plant, cell names, arrival order and times, which installation
    is "default" for robot B, integrator name). File contents are real and unedited.
11. **Teamwork Graph and Confluence not used.** Neither is needed for the journey; adding them would be a bolt-on.
12. **Product name "Machine Change Log"**, agent "Machine Change Reviewer", MCP server `machine-change-log`: distinct
    on the shared site and searchable on the Marketplace.
13. **UI Kit only** (no Custom UI) for consistency with Atlassian design and less surface to test.
