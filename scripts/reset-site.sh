#!/usr/bin/env bash
# Starts the demo site over without uninstalling the app (uninstalling would also turn off the site's
# MCP-tools switch): forgets everything the app stored, then removes the project it set up.
# Afterwards run scripts/e2e.sh KEY (full journey) or scripts/demo-state.sh KEY (ready to film).
#
# Usage: MCL_SECRETS=<private dir> scripts/reset-site.sh KEY
set -euo pipefail
: "${MCL_SECRETS:?Set MCL_SECRETS to the private folder with the test secrets}"
HERE="$(cd "$(dirname "$0")" && pwd)"
KEY="${1:?project key, for example MCL}"
"$HERE/harness.sh" wipe-storage '{"confirm":"wipe"}'
"$HERE/clean-site.sh" --yes "$KEY"
