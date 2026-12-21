#!/bin/bash
# Signs the shared MCP client (apps/tools/mcp-client) in to this app's MCP endpoint and lists its tools.
# Safe with other threads signing in at the same time: it waits until the callback port is free, and it presses
# Accept only when the consent page names Machine Change Log and this run's client is the one listening.
# Prints no page text (the consent page shows the account's email).
# Usage: scripts/live/mcp-signin.sh <out.json>
set -u
TOOLS="$(cd "$(dirname "$0")/../../../tools" && pwd)"
URL="https://mcp.atlassian.com/forge/9c4d3b00-b07c-45c7-ae09-b188f42527d3"
PORT=33418; OUT="$1"
export PATH="/Users/saurabh/.local/share/mise/installs/node/24/bin:$PATH"
W=$(cat "$TOOLS/.safari-window-id")
listener() { lsof -nP -iTCP:$PORT -sTCP:LISTEN -t 2>/dev/null | head -1; }

for i in $(seq 1 150); do [ -z "$(listener)" ] && break; sleep 4; done
[ -n "$(listener)" ] && { echo "port $PORT still busy after 10 min"; exit 2; }

(cd "$TOOLS/mcp-client" && exec node client.mjs "$URL" list > "$OUT" 2> "$OUT.err") &
PID=$!
for i in $(seq 1 30); do
  sleep 2
  kill -0 $PID 2>/dev/null || { echo "client exited early:"; tail -3 "$OUT.err"; exit 3; }
  [ "$(listener)" = "$PID" ] || continue
  page=$(osascript -e "tell application \"Safari\" to do JavaScript \"(() => { const t = document.body.innerText; const b = [...document.querySelectorAll('button')].find(x => x.innerText.trim() === 'Accept'); return (location.host === 'auth.atlassian.com' && t.includes('Machine Change Log') && b) ? 'ready' : 'wait'; })()\" in last tab of window id $W" 2>/dev/null)
  [ "$page" = "ready" ] && break
done
[ "$page" = "ready" ] || { echo "consent page for Machine Change Log not found"; kill $PID; exit 4; }
osascript -e "tell application \"Safari\" to do JavaScript \"[...document.querySelectorAll('button')].find(x => x.innerText.trim() === 'Accept').click()\" in last tab of window id $W" >/dev/null
echo "accepted"
wait $PID; rc=$?
# Close the spent callback tab ("Connected. You can close this tab.").
osascript -e "tell application \"Safari\" to if URL of last tab of window id $W starts with \"http://localhost:$PORT/callback\" then close last tab of window id $W" >/dev/null 2>&1
echo "client exit $rc"; exit $rc
