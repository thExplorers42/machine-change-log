#!/bin/bash
# Run with ../tools/with-browser: narrow.sh <out-prefix>
# Screenshots the Machines page at 1024 and 800 px wide and the settings page at 800 px, by resizing the dedicated
# window (window.resizeTo is ignored by Safari). The window's usual bounds are restored on exit.
T="$(cd "$(dirname "$0")/../../../tools" && pwd)"; p="$1"
W=$(cat "$T/.safari-window-id")
APP=9c4d3b00-b07c-45c7-ae09-b188f42527d3; ENV=4e70527d-81d1-419b-a799-dbc0e84b7b53
bounds() { osascript -e "tell application \"Safari\" to set bounds of window id $W to {0, 25, $1, 900}"; sleep 2; }
trap 'bounds 1440' EXIT
snap() { "$T/shot" "$1" >/dev/null 2>&1 || echo "  (no screenshot: $(basename "$1"))"; }
bounds 1024
"$T/look" "/jira/servicedesk/projects/MCL/apps/$APP/$ENV" "$p-machines-1024.png" 14 >/dev/null 2>&1; [ $? -eq 3 ] && exit 3
echo "1024: innerWidth=$("$T/js" 'window.innerWidth')"
bounds 800; snap "$p-machines-800.png"
echo "800: innerWidth=$("$T/js" 'window.innerWidth')"
"$T/look" "/jira/settings/apps/$APP/$ENV" "$p-settings-800.png" 14 >/dev/null 2>&1; [ $? -eq 3 ] && exit 3
"$T/js" '(() => { const m = document.getElementById("jira-page-layout-main") || document.scrollingElement; m.scrollTop = 900; return m.scrollTop; })()' >/dev/null
sleep 1; snap "$p-settings-800-b.png"
echo done
