#!/usr/bin/env bash
# Rehearses the demo film's order on the live site and checks each step, so the recording holds no surprises.
# It differs from e2e.sh in one place: the program change is accepted BEFORE the restore backup arrives, so the
# restore backup must answer "matches" and close the safety record as Restored.
#
# Order (submission/DEMO-SCRIPT.md): clean state -> night backup (film-backup.sh 1) -> Rovo note (by hand in the
# film; skipped here) -> safety engineer declines -> owner accepts the program change with a reason -> restore
# backup (film-backup.sh 2) -> Robot B matches sign-off.
# Usage: MCL_SECRETS=<private dir> scripts/film-rehearsal.sh [KEY]   (leaves the site in the end state)
set -uo pipefail
: "${MCL_SECRETS:?Set MCL_SECRETS to the private folder with the test secrets}"
HERE="$(cd "$(dirname "$0")" && pwd)"; KEY="${1:-MCL}"
J() { "$HERE/jcurl.sh" "$@"; }
PASS=0; FAIL=0
check() { if [[ "$2" == *"$3"* ]]; then echo "PASS  $1"; PASS=$((PASS + 1)); else echo "FAIL  $1 (got '${2:0:160}', want '$3')"; FAIL=$((FAIL + 1)); fi; }
status_of() { J GET "/rest/api/3/issue/$1?fields=status" | jq -r '.fields.status.name'; }
wait_status() { local got=""; for _ in $(seq 1 24); do got="$(status_of "$1")"; [[ "$got" == "$2" ]] && break; sleep 5; done; check "$3" "$got" "$2"; }
key_with() { # newest record whose summary contains the words (spaces encoded for the URL)
  J GET "/rest/api/3/search/jql?jql=project%3D$KEY%20AND%20summary~%22${1// /%20}%22%20ORDER%20BY%20created%20DESC&maxResults=1&fields=summary" | jq -r '.issues[0].key // ""'; }
approval_id() { J GET "/rest/servicedeskapi/request/$1/approval" | jq -r '.values[] | select(.finalDecision == "pending") | .id' | head -1; }

echo "== Clean state"
"$HERE/demo-state.sh" "$KEY" > /dev/null 2>&1 || { echo "demo-state failed"; exit 1; }
echo "== Night backup from Robot B (film-backup.sh 1)"
r="$("$HERE/film-backup.sh" 1 | tail -1)"
check "night backup reply" "$r" "safety configuration and programs differ from sign-off"
sleep 25
S="$(key_with 'safety configuration differs')"; P="$(key_with 'program pulley_v3 changed')"
check "safety record opened" "$S" "$KEY-"; check "program record opened" "$P" "$KEY-"
[[ -z "$S" || -z "$P" ]] && { echo "RESULT: records not found, stopping ($PASS passed, $FAIL failed)"; exit 1; }
wait_status "$S" "Waiting for approval" "safety record waits for approval"
echo "== Safety engineer declines $S"
J POST "/rest/servicedeskapi/request/$S/approval/$(approval_id "$S")" '{"decision":"decline"}' > /dev/null
wait_status "$S" "Restore required" "decline requires a restore"
check "restore kit attached" "$(J GET "/rest/api/3/issue/$S?fields=attachment" | jq -r '[.fields.attachment[].filename] | join(",")')" "default.installation"
echo "== Owner accepts the program change $P with a reason"
r="$(J POST "/rest/api/3/issue/$P/transitions" '{"transition":{"id":"11"}}')"
check "validator blocks accepting without a reason" "$r" "Record why this change is acceptable"
J PUT "/rest/api/3/issue/$P/properties/mcl-decision" '{"decision":"accept","reason":"Faster pulley moves trialled on day shift; cycle time OK, no collisions."}' > /dev/null
J POST "/rest/api/3/issue/$P/transitions" '{"transition":{"id":"11"}}' > /dev/null
wait_status "$P" "Accepted into baseline" "accepting with a reason works"
sleep 10
echo "== Technician restores; next backup (film-backup.sh 2)"
r="$("$HERE/film-backup.sh" 2 | tail -1)"
check "restore backup reply says the machine matches" "$r" "The machine matches its signed-off configuration"
wait_status "$S" "Restored" "the restore backup closes the safety record"
check "no further record opened (2 in the project)" "$(J GET "/rest/api/3/search/jql?jql=project%3D$KEY&maxResults=50&fields=summary" | jq -r '.issues | length')" "2"
echo "RESULT: $PASS passed, $FAIL failed"
