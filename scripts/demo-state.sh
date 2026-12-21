#!/usr/bin/env bash
# Puts the demo site in a known state for filming or screenshots: a new "Machine changes" project, the sample
# cell added (Robot A and Robot B match sign-off), and the backup token from MCL_SECRETS/intake.token.
# With --night, also sends sample backup 1 of 3, so a safety record waits for approval and a program
# record is under review.
#
# Usage: MCL_SECRETS=<private dir> scripts/demo-state.sh [--night] [KEY]
set -euo pipefail
: "${MCL_SECRETS:?Set MCL_SECRETS to the private folder with the test secrets}"
HERE="$(cd "$(dirname "$0")" && pwd)"
NIGHT=0; [[ "${1:-}" == "--night" ]] && { NIGHT=1; shift; }
KEY="${1:-MCL}"
ME="$(cat "$MCL_SECRETS/me")"
H() { "$HERE/harness.sh" "$@" | cut -c1-160; }

echo "== Start over"
"$HERE/reset-site.sh" "$KEY" | grep -E '^(wipe-storage|deleted project|no project)' || true
sleep 5
echo "== Set up $KEY"
H setup "$(jq -nc --arg k "$KEY" --arg a "$ME" '{projectKey: $k, accountId: $a}')"
H set-token "$(jq -nc --arg t "$(cat "$MCL_SECRETS/intake.token")" '{token: $t}')"
echo "== Sample cell"
H add-sample "$(jq -nc --arg a "$ME" '{accountId: $a}')"
if [[ "$NIGHT" == 1 ]]; then
  echo "== Sample backup 1 of 3 (night shift)"
  H next-sample "$(jq -nc --arg a "$ME" '{accountId: $a}')"
  sleep 20
  "$HERE/jcurl.sh" GET "/rest/api/3/search/jql?jql=project%3D$KEY%20ORDER%20BY%20created%20ASC&fields=summary,status" \
    | jq -r '.issues[] | "\(.key)  \(.fields.status.name)  \(.fields.summary)"'
fi
