#!/usr/bin/env bash
# Run the Forge CLI (Node 24) with credentials from the context pack .env. Masks the site host in output.
set -euo pipefail
set -a; source /Users/saurabh/Documents/a/code.noindex/hackathons/codegeist/codegeist-context/.env; set +a
export PATH="/Users/saurabh/.local/share/mise/installs/node/24/bin:$PATH"
export FORGE_DISABLE_ANALYTICS=1
cd /Users/saurabh/Documents/a/code.noindex/hackathons/codegeist/apps/machine-change-log/app
forge "$@" 2>&1 | sed -e "s/${FORGE_TEST_SITE}/<site>/g" -e "s/${FORGE_EMAIL}/<forge-email>/g"
