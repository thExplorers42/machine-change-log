#!/usr/bin/env bash
# Removes a service project that Robot Log set up on the demo site, with the workflow, workflow
# scheme and work type scheme that setup made for it. Only touches projects that carry the app's
# mcl-project property, and only schemes and workflows whose names start with "Robot Log" (or the earlier name, "Machine Change Log").
# The project is deleted permanently (no trash). App storage is not touched: see scripts/harness.sh wipe-storage.
#
# Usage: scripts/clean-site.sh [--yes] KEY [KEY...]   (without --yes it only lists what it would remove)
set -uo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
J() { "$HERE/jcurl.sh" "$@"; }
YES=0; [[ "${1:-}" == "--yes" ]] && { YES=1; shift; }
[[ $# -gt 0 ]] || { echo "usage: $0 [--yes] KEY [KEY...]" >&2; exit 2; }

for KEY in "$@"; do
  echo "== $KEY"
  P="$(J GET "/rest/api/3/project/$KEY")"
  ID="$(jq -r '.id // empty' <<< "$P")"
  [[ -n "$ID" ]] || { echo "no project $KEY"; continue; }
  if [[ -z "$(J GET "/rest/api/3/project/$KEY/properties/mcl-project" | jq -r '.key // empty')" ]]; then
    echo "skipped: $KEY was not set up by Robot Log"; continue
  fi
  WS="$(J GET "/rest/api/3/workflowscheme/project?projectId=$ID" | jq -c '.values[0].workflowScheme // {} | {id, name, defaultWorkflow}')"
  ITS="$(J GET "/rest/api/3/issuetypescheme/project?projectId=$ID" | jq -c '.values[0].issueTypeScheme // {} | {id, name}')"
  WF_NAME="$(jq -r '.defaultWorkflow // empty' <<< "$WS")"
  WF_ID=""
  [[ "$WF_NAME" == "Robot Log"* || "$WF_NAME" == "Machine Change Log"* ]] && WF_ID="$(J POST /rest/api/3/workflows "$(jq -nc --arg n "$WF_NAME" '{workflowNames: [$n]}')" | jq -r '.workflows[0].id // empty')"
  echo "project:            $KEY ($(jq -r .name <<< "$P"), id $ID)"
  echo "workflow scheme:    $WS"
  echo "workflow:           ${WF_NAME:-none} ${WF_ID:+($WF_ID)}"
  echo "work type scheme:   $ITS"
  [[ "$YES" == 1 ]] || { echo "(dry run: add --yes to remove)"; continue; }

  J DELETE "/rest/api/3/project/$KEY?enableUndo=false" > /dev/null
  # Check by reading the project back.
  for _ in 1 2 3 4 5 6; do
    [[ -z "$(J GET "/rest/api/3/project/$KEY" | jq -r '.id // empty')" ]] && break
    sleep 3
  done
  if [[ -n "$(J GET "/rest/api/3/project/$KEY" | jq -r '.id // empty')" ]]; then echo "FAILED: project $KEY still exists"; continue; fi
  echo "deleted project $KEY"
  WS_ID="$(jq -r '.id // empty' <<< "$WS")"; WS_N="$(jq -r '.name // empty' <<< "$WS")"
  if [[ -n "$WS_ID" && ( "$WS_N" == "Robot Log"* || "$WS_N" == "Machine Change Log"* ) ]]; then
    J DELETE "/rest/api/3/workflowscheme/$WS_ID" > /dev/null && echo "deleted workflow scheme $WS_N"
  fi
  if [[ -n "$WF_ID" ]]; then
    r="$(J DELETE "/rest/api/3/workflow/$WF_ID")"; [[ -z "$r" ]] && echo "deleted workflow $WF_NAME" || echo "workflow $WF_NAME: $r"
  fi
  ITS_ID="$(jq -r '.id // empty' <<< "$ITS")"; ITS_N="$(jq -r '.name // empty' <<< "$ITS")"
  # Setup's own scheme, or the one the project template made for this project ("MCL: ...").
  if [[ -n "$ITS_ID" && ( "$ITS_N" == "Robot Log"* || "$ITS_N" == "Machine Change Log"* || "$ITS_N" == "$KEY: "* ) ]]; then
    r="$(J DELETE "/rest/api/3/issuetypescheme/$ITS_ID")"; [[ -z "$r" ]] && echo "deleted work type scheme $ITS_N" || echo "work type scheme $ITS_N: $r"
  fi
done
