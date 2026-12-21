#!/usr/bin/env bash
# Run the Forge CLI (Node 24) with credentials from the context pack .env. Masks the site host in output.
# Write @SITE@ in an argument to stand for the demo site (e.g. --site @SITE@).
set -euo pipefail
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# FORGE_EMAIL, FORGE_API_TOKEN and FORGE_TEST_SITE come from an env file outside the repository.
set -a; source "${MCL_ENV_FILE:-$HERE/../../../codegeist-context/.env}"; set +a
export PATH="${NODE24_BIN:-$HOME/.local/share/mise/installs/node/24/bin}:$PATH"
export FORGE_DISABLE_ANALYTICS=1
cd "$HERE/../app"
args=(); for a in "$@"; do args+=("${a//@SITE@/$FORGE_TEST_SITE}"); done
forge "${args[@]}" 2>&1 | sed -e "s/${FORGE_TEST_SITE}/<site>/g" -e "s/${FORGE_EMAIL}/<forge-email>/g"
