#!/usr/bin/env bash
# End-to-end test of the golden journey on a real Jira site.
# Admin-page steps (set up, sample cell) go through the development test harness (app/src/harness.js);
# everything a person does in Jira (approve, decline, accept with a reason) goes through Jira REST as the user;
# the backup address is called with curl, exactly as a plant script would.
#
# Usage: MCL_SECRETS=<private dir> scripts/e2e.sh [PROJECT_KEY]
# MCL_SECRETS must hold: harness.key, intake.token, me (your account id), url-test-harness, url-backup-intake.
set -uo pipefail
: "${MCL_SECRETS:?Set MCL_SECRETS to the private folder with the test secrets}"
HERE="$(cd "$(dirname "$0")" && pwd)"
APP="$HERE/../app"
KEY="${1:-MCL}"
ME="$(cat "$MCL_SECRETS/me")"
TOKEN="$(cat "$MCL_SECRETS/intake.token")"
INTAKE="$(cat "$MCL_SECRETS/url-backup-intake")"
WORK="$(mktemp -d)"; trap 'rm -rf "$WORK"' EXIT
export PATH="${NODE24_BIN:-$HOME/.local/share/mise/installs/node/24/bin}:$PATH"

PASS=0; FAIL=0
ok()  { echo "PASS  $*"; PASS=$((PASS + 1)); }
bad() { echo "FAIL  $*"; FAIL=$((FAIL + 1)); }
J() { "$HERE/jcurl.sh" "$@"; }
# Harness call; prints the JSON result only.
H() { "$HERE/harness.sh" "$@" | sed -E 's/^[a-z-]+ (OK|FAILED) //'; }
check() { if [[ "$2" == "$3" ]]; then ok "$1"; else bad "$1 (got '$2', want '$3')"; fi; }
contains() { if [[ "$2" == *"$3"* ]]; then ok "$1"; else bad "$1 (got '${2:0:200}', want it to contain '$3')"; fi; }
status_of() { J GET "/rest/api/3/issue/$1?fields=status" | jq -r '.fields.status.name'; }
wait_status() { # issue, wanted status, label
  local got=""
  for _ in $(seq 1 24); do got="$(status_of "$1")"; [[ "$got" == "$2" ]] && { ok "$3: $1 is '$2'"; return 0; }; sleep 5; done
  bad "$3: $1 is '$got', want '$2'"; return 1
}
attachments_of() { J GET "/rest/api/3/issue/$1?fields=attachment" | jq -r '[.fields.attachment[].filename] | sort | join(",")'; }
newest_key() { J GET "/rest/api/3/search/jql?jql=project%3D$KEY%20ORDER%20BY%20created%20DESC&maxResults=1&fields=summary" | jq -r '.issues[0].key // "none"'; }
find_new() { # label, after-number: prints the newest key with that label created after the given issue number
  J GET "/rest/api/3/search/jql?jql=project%3D$KEY%20AND%20labels%3D$1%20ORDER%20BY%20created%20DESC&maxResults=1&fields=summary" \
    | jq -r --argjson n "$2" '.issues[0].key // "" | select(. != "" and ((split("-")[1] | tonumber) > $n))'
}
wait_new() { # label, after-number
  local k=""
  for _ in $(seq 1 24); do k="$(find_new "$1" "$2")"; [[ -n "$k" ]] && { echo "$k"; return 0; }; sleep 5; done
  return 1
}
# With E2E_CAPTURE=<dir>, saves what each screen's resolver returns at each step (for scripts/render-ui.mjs).
CAPDIR="${E2E_CAPTURE:-}"
[[ -n "$CAPDIR" ]] && mkdir -p "$CAPDIR"
cap() { # name, resolver, [payload json]
  [[ -z "$CAPDIR" ]] && return 0
  H resolver "$(jq -nc --arg n "$2" --argjson p "${3:-}" '{name: $n, payload: $p}' 2>/dev/null || jq -nc --arg n "$2" '{name: $n, payload: {}}')" > "$CAPDIR/$1.json"
}
approval_id() { J GET "/rest/servicedeskapi/request/$1/approval" | jq -r '.values[] | select(.finalDecision == "pending") | .id' | head -1; }
intake() { # file, name, [machine], [token] -> "HTTP body"
  # Built with printf, not jq --arg: a 4 MB argument is too long for the shell.
  { printf '{"name":"%s","machine":"%s","base64":"' "$2" "${3:-}"; base64 -i "$1" | tr -d '\n'; printf '"}'; } > "$WORK/body.json"
  curl -sS -o "$WORK/resp.txt" -w '%{http_code}' -X POST -H "X-MCL-Token: ${4:-$TOKEN}" -H 'Content-Type: application/json' \
    --data-binary @"$WORK/body.json" "$INTAKE"
  printf ' %s' "$(tr '\n' ' ' < "$WORK/resp.txt")"
}

echo "== Set up ($KEY)"
r="$(H setup "$(jq -nc --arg k "$KEY" --arg a "$ME" '{projectKey: $k, accountId: $a}')")"
check "setup finished" "$(jq -r '.cfg.ready' <<< "$r" 2>/dev/null)" "true"
check "setup used project $KEY" "$(jq -r '.cfg.projectKey' <<< "$r" 2>/dev/null)" "$KEY"
H set-token "$(jq -nc --arg t "$TOKEN" '{token: $t}')" > /dev/null
WF="$(J POST /rest/api/3/workflows "$(jq -nc --arg n "Machine Change Log ($KEY)" '{workflowNames: [$n]}')")"
check "workflow has the decision validator" "$(jq -r '[.workflows[0].transitions[] | select(.id == "11") | .validators[].ruleKey] | join(",")' <<< "$WF")" "forge:expression-validator"
check "workflow has the approval step" "$(jq -r '[.workflows[0].statuses[] | select(.approvalConfiguration != null)] | length' <<< "$WF")" "1"

echo "== Sample cell"
H reset-sample > /dev/null
cap overview-empty overview; cap setup-empty setup-status; cap activity-empty activity
r="$(H add-sample "$(jq -nc --arg a "$ME" '{accountId: $a}')")"
check "both sample robots signed off" "$(jq -r '[.[].outcome] | join(",")' <<< "$r")" "first-backup,first-backup"
sleep 8
r="$(H overview)"
check "both machines match sign-off" "$(jq -r '[.machines[] | select(.sample) | .state] | join(",")' <<< "$r")" "matches,matches"
cap overview-matching overview; cap machine-b-matching machine '{"id":"robot-b"}'
BASE="$(newest_key)"; BASE_N="${BASE##*-}"; [[ "$BASE" == "none" ]] && BASE_N=0

echo "== Night backup from Robot B"
r="$(H next-sample "$(jq -nc --arg a "$ME" '{accountId: $a}')")"
check "night backup differs in safety and program" "$(jq -r '.result.outcome' <<< "$r")" "differs-both"
check "6 safety and 3 program differences" "$(jq -r '"\(.result.counts.safety)/\(.result.counts.behaviour)"' <<< "$r")" "6/3"
S1="$(wait_new mcl-safety "$BASE_N")" && ok "safety record opened: $S1" || bad "no safety record"
B1="$(wait_new mcl-behaviour "$BASE_N")" && ok "program record opened: $B1" || bad "no program record"
wait_status "$S1" "Waiting for approval" "safety record goes to approval"
check "safety record has the found file attached" "$(attachments_of "$S1")" "found-default.installation"
check "program record is under review" "$(status_of "$B1")" "Under review"
priority_of() { J GET "/rest/api/3/issue/$1?fields=priority" | jq -r '.fields.priority.name // "none"'; }
check "safety record has priority High" "$(priority_of "$S1")" "High"
check "program record has priority Medium" "$(priority_of "$B1")" "Medium"
# New records carry the issue property that makes Jira show the "Machine change" panel without a click.
PANEL_KEY="$(J GET "/rest/api/3/issue/$B1/properties" | jq -r '[.keys[].key | select(endswith("/static/change-panel"))] | length')"
check "the Machine change panel is shown on a new record" "$PANEL_KEY" "1"
cap overview-night overview; cap machine-b-night machine '{"id":"robot-b"}'
cap record-s1-waiting record "{\"issueKey\":\"$S1\"}"; cap record-b1-review record "{\"issueKey\":\"$B1\"}"
cap setup-night setup-status; cap activity-night activity

echo "== Safety engineer declines"
J POST "/rest/servicedeskapi/request/$S1/approval/$(approval_id "$S1")" '{"decision":"decline"}' > /dev/null
wait_status "$S1" "Restore required" "decline requires a restore"
sleep 5
contains "restore kit attached" "$(attachments_of "$S1")" "default.installation,found-default.installation"
cap record-s1-restore record "{\"issueKey\":\"$S1\"}"

echo "== Next backup: safety configuration restored"
r="$(H next-sample "$(jq -nc --arg a "$ME" '{accountId: $a}')")"
check "next backup differs only in the program" "$(jq -r '.result.outcome' <<< "$r")" "differs-program"
wait_status "$S1" "Restored" "backup verifies the restore"
sleep 3; cap record-s1-restored record "{\"issueKey\":\"$S1\"}"

echo "== Owner accepts the program change"
r="$(J POST "/rest/api/3/issue/$B1/transitions" '{"transition":{"id":"11"}}')"
contains "validator blocks accepting without a reason" "$r" "Record why this change is acceptable"
J PUT "/rest/api/3/issue/$B1/properties/mcl-decision" '{"decision":"accept","reason":"Faster pulley moves trialled on day shift; cycle time OK, no collisions."}' > /dev/null
J POST "/rest/api/3/issue/$B1/transitions" '{"transition":{"id":"11"}}' > /dev/null
wait_status "$B1" "Accepted into baseline" "accepting with a reason works"
sleep 15; cap record-b1-accepted record "{\"issueKey\":\"$B1\"}"

echo "== Robot A gripper change, approved"
r="$(H next-sample "$(jq -nc --arg a "$ME" '{accountId: $a}')")"
check "gripper backup differs in safety" "$(jq -r '.result.outcome' <<< "$r")" "differs-safety"
S2="$(wait_new mcl-safety "${S1##*-}")" && ok "safety record opened: $S2" || bad "no second safety record"
wait_status "$S2" "Waiting for approval" "second safety record goes to approval"
cap record-s2-waiting record "{\"issueKey\":\"$S2\"}"
J POST "/rest/servicedeskapi/request/$S2/approval/$(approval_id "$S2")" '{"decision":"approve"}' > /dev/null
wait_status "$S2" "Accepted into baseline" "approval accepts the change"
# The status trigger, queue and handler run after Jira shows the new status: wait for the machine to catch up.
for _ in $(seq 1 12); do
  r="$(H machine '{"id":"robot-a"}')"
  [[ "$(jq -r '.machine.checksum' <<< "$r" 2>/dev/null)" == "1475618907" ]] && break
  sleep 5
done
check "Robot A's signed-off checksum is the approved one" "$(jq -r '.machine.checksum' <<< "$r")" "1475618907"
check "Robot A's safety history has 2 versions" "$(jq -r '.safetyHistory | length' <<< "$r")" "2"
check "Robot A matches sign-off" "$(jq -r '.machine.state' <<< "$r")" "matches"
cap record-s2-accepted record "{\"issueKey\":\"$S2\"}"; cap machine-a-final machine '{"id":"robot-a"}'
cap overview-final overview; cap setup-final setup-status; cap activity-final activity

echo "== Backup address (web trigger)"
node "$APP/tools/sample-zip.mjs" "$WORK/zips" > /dev/null
r="$(intake "$WORK/zips/step-2-robot-b.zip" robot-b.zip)"
contains "a backup that matches sign-off" "$r" "200 Received. The machine matches"
r="$(intake "$WORK/zips/step-2-robot-b.zip" robot-b.zip "" "wrong-token-0000000000000000000000000")"
contains "wrong token is refused" "$r" "401"
r="$(curl -sS -o /dev/null -w '%{http_code}' "$INTAKE")"
check "GET is refused" "$r" "405"
printf 'not base64 at all !!!' > "$WORK/raw.txt"
r="$(curl -sS -o "$WORK/resp.txt" -w '%{http_code}' -X POST -H "X-MCL-Token: $TOKEN" --data-binary @"$WORK/raw.txt" "$INTAKE")"
check "a body that is not base64 is refused" "$r" "400"
printf 'shift notes\n' > "$WORK/notes.txt"
r="$(intake "$WORK/notes.txt" notes.txt)"
contains "an upload without robot files is refused" "$r" "422 Not accepted: no Universal Robots"
r="$(intake "$WORK/zips/step-2-robot-b.zip" robot-b.zip no-such-machine)"
contains "an unknown machine id is refused" "$r" "404"
r="$(intake "$WORK/zips/step-2-robot-b.zip" robot-b.zip robot-a)"
contains "files from another robot are refused" "$r" "409"
r="$(intake "$APP/../data/sources/ur-externalcontrol-urcap/default.installation" default.installation)"
contains "an installation without a serial needs a machine" "$r" "422 Not accepted: these files do not say"
head -c 3200000 /dev/urandom > "$WORK/big.bin"
r="$(intake "$WORK/big.bin" big.zip)"
contains "an upload over 3 MB is refused" "$r" "413"

echo "== Rovo actions (read-only implementations)"
for a in list-machines get-machine-status get-change-record get-safety-history search-changes; do
  payload="$(jq -nc --arg k "$S2" '{machine: "Robot B", issueKey: $k, days: 7}')"
  r="$(H action "$(jq -nc --arg n "$a" --argjson p "$payload" '{name: $n, payload: $p}')")"
  if [[ -n "$r" && "$(jq -r '.error // empty' <<< "$r" 2>/dev/null)" == "" ]]; then ok "action $a"; else bad "action $a: ${r:0:200}"; fi
done

echo
echo "$PASS passed, $FAIL failed"
[[ "$FAIL" == 0 ]]
