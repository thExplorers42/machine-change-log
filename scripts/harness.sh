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
# The result is in the function log, which can take a little while to appear. Long results come in numbered parts.
for i in $(seq 1 24); do
  lines="$("$HERE/forge.sh" logs -e development --since 15m -n 1000 -f harness 2>/dev/null | grep -F "HARNESS $run " || true)"
  if [[ -n "$lines" ]]; then
    first="$(printf '%s\n' "$lines" | head -1)"; first="${first#*HARNESS $run }"
    if [[ "$first" == *" FAILED "* ]]; then printf '%s\n' "$first"; exit 1; fi
    total="$(printf '%s\n' "$first" | awk '{print $3}' | cut -d/ -f2)"
    have="$(printf '%s\n' "$lines" | wc -l | tr -d ' ')"
    if [[ "$have" -ge "$total" ]]; then
      json="$(printf '%s\n' "$lines" | sed -E "s/^.*HARNESS $run [a-z-]+ OK ([0-9]+)\/[0-9]+ /\1 /" | sort -n -k1,1 | sed -E 's/^[0-9]+ //' | tr -d '\n')"
      printf '%s OK %s\n' "$op" "$json"
      [[ "$code" == "200" ]] && exit 0 || exit 1
    fi
  fi
  sleep 5
done
echo "HTTP $code; no complete log for run $run yet" >&2
exit 3
