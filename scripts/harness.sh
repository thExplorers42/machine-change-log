#!/usr/bin/env bash
# Calls the development test harness (app/src/harness.js) and prints the result it logged.
# Usage: scripts/harness.sh <op> ['{"json":"fields"}']
# Needs MCL_SECRETS: a private folder holding harness.key (same value as the MCL_HARNESS_KEY variable in the
# development environment) and url-test-harness (from: forge webtrigger create -f test-harness ...).
set -euo pipefail
: "${MCL_SECRETS:?Set MCL_SECRETS to the private folder with harness.key and url-test-harness}"
HERE="$(cd "$(dirname "$0")" && pwd)"
op="$1"; extra="${2:-}"; [[ -z "$extra" ]] && extra='{}'
run="$(openssl rand -hex 4)"
body="$(jq -c --arg op "$op" --arg run "$run" '. + {op: $op, run: $run}' <<< "$extra")"
code="$(curl -sS -o /dev/null -w '%{http_code}' -X POST -H "x-mcl-harness: $(cat "$MCL_SECRETS/harness.key")" \
  -H 'Content-Type: application/json' --data "$body" "$(cat "$MCL_SECRETS/url-test-harness")")"
if [[ "$code" == "404" ]]; then echo "harness is off (MCL_HARNESS_KEY not set or wrong key)" >&2; exit 2; fi
# The result is in the function log, which can take a little while to appear.
for i in $(seq 1 24); do
  line="$("$HERE/forge.sh" logs -e development --since 15m -n 400 -f harness 2>/dev/null | grep -F "HARNESS $run " | head -1 || true)"
  if [[ -n "$line" ]]; then
    printf '%s\n' "${line#*HARNESS $run }"
    [[ "$code" == "200" ]] && exit 0 || exit 1
  fi
  sleep 5
done
echo "HTTP $code; no log line for run $run yet" >&2
exit 3
