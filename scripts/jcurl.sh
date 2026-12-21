#!/usr/bin/env bash
# Authenticated Jira/JSM REST helper for development. Never prints credentials; masks the site host in output.
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# FORGE_EMAIL, FORGE_API_TOKEN and FORGE_TEST_SITE come from an env file outside the repository.
set -a; source "${MCL_ENV_FILE:-$HERE/../../../codegeist-context/.env}"; set +a
METHOD="$1"; PATH_="$2"; BODY="${3:-}"
XH=(-H "X-ExperimentalApi: opt-in")
URL="https://${FORGE_TEST_SITE}${PATH_}"
if [[ "$PATH_" == https://* ]]; then URL="$PATH_"; fi
if [[ -n "$BODY" ]]; then
  curl -sS -u "${FORGE_EMAIL}:${FORGE_API_TOKEN}" -X "$METHOD" -H 'Accept: application/json' "${XH[@]}" -H 'Content-Type: application/json' --data "$BODY" "$URL"
else
  curl -sS -u "${FORGE_EMAIL}:${FORGE_API_TOKEN}" -X "$METHOD" -H 'Accept: application/json' "${XH[@]}" "$URL"
fi | sed -e "s/${FORGE_TEST_SITE}/<site>/g"
