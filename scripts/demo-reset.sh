#!/usr/bin/env bash
# Puts the production demo site back in the film's starting state, about 2 minutes, without touching any window:
# removes the example robots, deletes the Machine changes project (with its records and comments), sets Robot Log up again,
# adds the example robots and deletes the two default SLAs. The backup address, its token and the MCP switch stay.
# Usage: scripts/demo-reset.sh          If it says SESSION EXPIRED, use scripts/prod-reset.sh (shared Safari) instead.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
step() { STEP="$1" "$HERE/../../tools/pw" "$HERE/live/reset.mjs"; }
step remove
"$HERE/clean-site.sh" --yes MCL | grep -E '^(deleted|FAILED|no project|skipped)' || true
sleep 3
step setup
step slas & s=$!; step check & c=$!; wait $s; wait $c
n="$("$HERE/jcurl.sh" GET "/rest/api/3/search/jql?jql=project%3DMCL&fields=summary" | jq '.issues | length')"
echo "$n records"; [ "$n" = 0 ]
