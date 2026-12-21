# Shared by walk.sh and gallery.sh: clicks and screenshots in the shared Safari window. Source it after setting "out".
T="$(cd "$(dirname "${BASH_SOURCE[0]}")/../../../tools" && pwd)"; HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP=9c4d3b00-b07c-45c7-ae09-b188f42527d3; ENV="${MCL_ENV:-660d4df4-ccc4-40d3-9f86-5b99f7a52305}"   # production
SETTINGS="/jira/settings/apps/$APP/$ENV"; MACHINES="/jira/servicedesk/projects/MCL/apps/$APP/$ENV"
EXPECT=""

# Other threads use the same window: act only while it still shows the page this step opened.
on_page() { [ "$("$T/js" "location.pathname.startsWith('$EXPECT')")" = true ]; }
guard() { on_page || { echo "  STOP: the shared window shows another page than $EXPECT" >&2; kill -TERM $$; exit 4; }; }
go() {  # go <path> <name> [seconds]
  EXPECT="$1"; "$T/look" "$1" "$out/raw-$2.png" "${3:-16}" >/dev/null 2>&1
  [ $? -eq 3 ] && { echo "human check"; exit 3; }
  guard; return 0
}
snap() {
  # No picture without a mask: when the page is too busy to run it, wait and try again.
  local m="" i; sleep 1
  for i in 1 2 3 4 5 6; do guard; m="$("$T/js" -f "$HERE/mask.js")"; case "$m" in *'"names"'*) break ;; esac; m=""; sleep 5; done
  [ -n "$m" ] || { echo "  (not masked, no screenshot: $1)"; return 0; }
  echo "  mask: $m"; sleep 1
  "$T/shot" "$out/$1.png" >/dev/null 2>&1 || { echo "  (no screenshot: $1)"; return 0; }
  # A minimized window gives a blank grey frame of 84,102 bytes.
  if [ "$(wc -c < "$out/$1.png" | tr -d ' ')" = 84102 ]; then rm -f "$out/$1.png"; echo "  (blank capture dropped: $1)"; fi
}
click() {  # click <exact text of a button, link or menu item>
  guard
  "$T/js" "(() => { const b = [...document.querySelectorAll('button,a,[role=button],[role=menuitem],[role=option]')].filter(x => x.textContent.trim() === '$1').pop(); if (!b) return 'not found: $1'; b.scrollIntoView({ block: 'center' }); b.click(); return 'clicked $1'; })()"
}
tab() {  # select the tab whose text is <text>
  guard
  "$T/js" "(() => { const t = [...document.querySelectorAll('[role=tab]')].find(x => x.textContent.trim() === '$1'); if (!t) return 'no tab $1'; t.click(); return 'tab $1'; })()"
}
await() { wait_text "${2:-60}" "$1" || echo "  (still missing: $1)"; sleep 2; }  # wait until the page shows <text>
has() { "$T/js" "document.body.innerText.includes('$1')"; }
skip_tour() {  # the first-run tour: capture its first two steps, then skip it
  [ "$("$T/js" "[...document.querySelectorAll('button')].some(b => b.textContent.trim() === 'Skip')")" = true ] || return 0
  TOURS=$((${TOURS:-0} + 1)); local n="tour-$(basename "$0" .sh)-${step:-$stage}-$TOURS"
  snap "$n-1"; echo "  tour: $(click Next)"; sleep 2; snap "$n-2"; echo "  tour: $(click Skip)"; sleep 2
}
wait_text() {  # wait_text <seconds> <text>
  local t=0; while [ "$t" -lt "$1" ]; do [ "$(has "$2")" = true ] && return 0; sleep 3; t=$((t + 3)); done; return 1
}
run_js() { local f="$out/.step.js"; cat > "$f"; "$T/js" -f "$f"; rm -f "$f"; }
to_text() {  # to_text <exact text> [px above]: scroll so that text sits <px> below the top of its scroll area.
  # Headings win over other elements, so a status button with the same words is not picked.
  "$T/js" "(() => {
    const own = (sel) => [...document.querySelectorAll(sel)].filter((x) => x.children.length === 0 && x.textContent.trim() === '$1');
    const e = own('h1,h2,h3,h4,h5,h6')[0] || own('span,div,strong,p')[0];
    if (!e) return 'not found: $1';
    e.scrollIntoView({ block: 'start' });
    let p = e.parentElement;
    while (p && !(p.scrollHeight > p.clientHeight + 4 && /(auto|scroll)/.test(getComputedStyle(p).overflowY))) p = p.parentElement;
    (p || document.scrollingElement).scrollBy(0, -(${2:-0}));
    return 'at $1';
  })()"
}
