#!/bin/bash
# Run with ../tools/with-browser: ui-batch.sh <other-issue-key> <other-project-key> <out-prefix>
# One locked pass over the checks left from the UI pass:
#   1. another app's work item and project show nothing from Machine Change Log;
#   2. the Machines page and its upload dialog at 800 px wide;
#   3. the settings page at 800 px wide.
T="$(cd "$(dirname "$0")/../../../tools" && pwd)"
other="$1"; otherProject="$2"; p="$3"
APP=9c4d3b00-b07c-45c7-ae09-b188f42527d3; ENV=4e70527d-81d1-419b-a799-dbc0e84b7b53
snap() { "$T/shot" "$1" >/dev/null 2>&1 || echo "  (no screenshot: $(basename "$1"))"; }
go() { "$T/look" "$1" "$2" "${3:-14}" >/dev/null 2>&1; local rc=$?; [ $rc -eq 3 ] && { echo "human check"; exit 3; }; return 0; }
width() { "$T/js" "window.resizeTo($1, 900); window.innerWidth" >/dev/null; sleep 2; }
mention='(() => { const t = document.body.innerText; const labels = [...document.querySelectorAll("button,[role=button],a")].map(b => (b.getAttribute("aria-label") || b.textContent || "").trim()); return JSON.stringify({ text: /Machine change|Machine Change Log/.test(t), control: labels.some(l => /Machine change|Machine Change Log/.test(l)), machinesLink: labels.includes("Machines") }); })()'

go "/browse/$other" "$p-1-other-issue.png" 15
echo "1 $other: $("$T/js" "$mention")"
go "/jira/servicedesk/projects/$otherProject" "$p-1-other-project.png" 12
echo "1 project $otherProject: $("$T/js" "$mention")"

go "/jira/servicedesk/projects/MCL" "$p-2-mcl.png" 12
echo "2 open Machines: $("$T/js" '(() => { const a = [...document.querySelectorAll("a")].find(x => x.textContent.trim() === "Machines"); if (!a) return "no link"; a.click(); return "clicked"; })()')"
sleep 10
echo "2 at: $("$T/js" 'location.pathname.replace(/[0-9a-f-]{36}/g, "<id>")')"
width 800; snap "$p-2-machines-800.png"
echo "2 upload: $("$T/js" '(() => { const b = [...document.querySelectorAll("button")].find(x => x.textContent.trim() === "Upload a backup"); if (!b) return "no button"; b.click(); return "clicked"; })()')"
sleep 4; snap "$p-2-upload-800.png"
echo "2 dialog: $("$T/js" '(() => { const d = document.querySelector("[role=dialog]"); return d ? d.innerText.replace(/\s+/g, " ").slice(0, 300) : "no dialog"; })()')"
"$T/js" '(() => { const b = [...document.querySelectorAll("[role=dialog] button")].find(x => x.textContent.trim() === "Cancel"); if (b) b.click(); return !!b; })()' >/dev/null
sleep 2; width 1440

go "/jira/settings/apps/$APP/$ENV" "$p-3-settings.png" 14
width 800; snap "$p-3-settings-800.png"
"$T/js" '(() => { const m = document.getElementById("jira-page-layout-main") || document.scrollingElement; m.scrollTop = 700; return m.scrollTop; })()' >/dev/null
sleep 1; snap "$p-3-settings-800-b.png"
width 1440
echo done
