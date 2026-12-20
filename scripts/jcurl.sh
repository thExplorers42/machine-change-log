#!/usr/bin/env bash
# Authenticated curl against the demo site. Loads credentials from the shared .env without printing them.
# Usage: scripts/jcurl.sh METHOD /rest/api/3/... [json-body-or-@file]
set -euo pipefail
set -a; source /Users/saurabh/Documents/a/code.noindex/hackathons/codegeist/codegeist-context/.env; set +a
METHOD="$1"; PATH_="$2"; BODY="${3:-}"
URL="https://${FORGE_TEST_SITE}${PATH_}"
if [[ "$PATH_" == https://* ]]; then URL="$PATH_"; fi
if [[ -n "$BODY" ]]; then
  curl -sS -u "${FORGE_EMAIL}:${FORGE_API_TOKEN}" -X "$METHOD" -H 'Accept: application/json' -H 'Content-Type: application/json' --data "$BODY" "$URL"
else
  curl -sS -u "${FORGE_EMAIL}:${FORGE_API_TOKEN}" -X "$METHOD" -H 'Accept: application/json' "$URL"
fi
