# BLOCKERS.md: steps only a human can do

None of these block the build. They are publishing steps for the submission.

| # | Step | Why a human | When |
|---|---|---|---|
| 1 | Record and upload the demo video (YouTube, unlisted or public), following `submission/DEMO-SCRIPT.md`, on the production install. The site is in the film's starting state; after any rehearsal, run `MCL_SECRETS=.dev/secrets-prod scripts/prod-reset.sh` again (about 5 minutes, through the UI) | Publishing; voice and final cut need a person's approval | Submission |
| 2 | Share the install link: developer console → Machine Change Log → Distribution → **Sharing** (fill in the privacy and security answers), then copy the production install link into Devpost and the README | Distribution settings and their legal answers | Submission |
| 3 | Submit on Devpost (text in `submission/DEVPOST.md`; gallery images in `submission/diagrams/` and `submission/screens/`; add the teammate as in FINISH-PLAN.md) | Publishing | Submission |
| 3a | Publish the repository (public, for example on GitHub) and put its link in Devpost and the README's install step. `.dev/` is git-ignored and holds the secrets; check `git status` shows nothing from it | Publishing | Submission |
| 4 | Marketplace listing (optional bonus): needs a separate licensed copy, because an app with a licence can't use an install link | Publishing, legal | After submission, optional |

## Done (kept for the record)
- ~~Sign a browser in to the demo site~~: shared signed-in Safari window since 05:45 UTC.
- ~~Enable MCP tools for the app~~: switched on by the coordinator in admin at ~07:25 UTC (2026-12-21).
- ~~Prove the Rovo agent~~: real Rovo chat, including the write action with Rovo's own confirmation card
  (`proof/rovo-agent.txt`, 07:07–07:11 UTC).
- ~~Prove the MCP tools~~: five tools listed and called from an outside MCP client after OAuth sign-in
  (`proof/mcp-tools.txt`, 07:20–07:31 UTC).
- ~~Install production and enable its MCP tools~~: production installed in place of development (21 Dec, before 09:57 UTC); the
  coordinator enabled the MCP tools for the production installation. Rovo, MCP and the judge guide proven again on
  production (`proof/*-production.txt`, `proof/production-walkthrough.txt`).
