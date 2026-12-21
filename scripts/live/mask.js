// Run with tools/js -f before a screenshot meant for the submission. In this page view only (nothing is saved):
// covers the signed-in person's name wherever it shows (text, avatars, labels), replaces the backup address and
// the site host with placeholders, hides the cookie banner without answering it, and hides Jira's floating Rovo
// button. Prints counts only. (The gallery is taken on the production install, so there is no DEV badge to hide.)
(() => {
  const x = new XMLHttpRequest();
  x.open('GET', '/rest/api/3/myself', false);
  x.send();
  const full = x.status === 200 ? JSON.parse(x.responseText).displayName || '' : '';
  const names = [full, full.split(' ')[0]].filter((s) => s && s.length >= 3);
  const words = full.split(/\s+/).filter(Boolean);
  const initials = [words.map((w) => w[0]).join(''), words.length > 1 ? words[0][0] + words[words.length - 1][0] : '']
    .map((s) => s.toUpperCase()).filter((s) => s.length >= 2);
  const host = location.host;
  // Web trigger addresses: *.webtrigger.atlassian.app today, *.atlassian-dev.net on older installs. The query
  // string (?name=...) is kept, so the command still reads naturally.
  const trigger = /https:\/\/[a-z0-9.-]+\.(?:webtrigger\.atlassian\.app|atlassian-dev\.net)\/[^\s"'`?]*/g;
  const placeholder = 'https://4f1c9a2e-example.webtrigger.atlassian.app/public/backup-intake';
  const out = { names: 0, avatars: 0, addresses: 0, hosts: 0, banner: false, fab: false };

  const texts = [];
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (w.nextNode()) texts.push(w.currentNode);
  for (const t of texts) {
    let v = t.nodeValue;
    if (trigger.test(v)) { v = v.replace(trigger, placeholder); out.addresses++; }
    trigger.lastIndex = 0;
    if (host && v.includes(host)) { v = v.split(host).join('<site>'); out.hosts++; }
    if (v !== t.nodeValue) t.nodeValue = v;
    for (const nm of names) {
      let node = t;
      let i;
      while (node && node.nodeValue && (i = node.nodeValue.indexOf(nm)) >= 0) {
        const mid = node.splitText(i);
        const rest = mid.splitText(nm.length);
        const s = document.createElement('span');
        // A solid grey bar: a light blur still shows the shape of the name.
        s.style.cssText = 'background:#DCDFE4;color:transparent;border-radius:3px;-webkit-text-fill-color:transparent';
        s.textContent = mid.nodeValue;
        mid.replaceWith(s);
        out.names++;
        node = rest;
      }
    }
  }
  for (const el of document.querySelectorAll('img[alt], [aria-label], [title]')) {
    const label = `${el.getAttribute('alt') || ''} ${el.getAttribute('aria-label') || ''} ${el.getAttribute('title') || ''}`;
    if (names.some((nm) => label.includes(nm))) { el.style.filter = 'blur(12px)'; out.avatars++; }
  }
  if (initials.length) {
    // A person with no photo gets an initials image (.../initials/AB-5.png), often with an empty alt text.
    for (const el of document.querySelectorAll('img[src*="/initials/"]')) {
      if (initials.some((s) => el.src.includes(`/initials/${s}-`))) { el.style.filter = 'blur(12px)'; out.avatars++; }
    }
    for (const el of document.querySelectorAll('span, div')) {
      if (el.children.length === 0 && initials.includes(el.textContent.trim())) {
        const r = el.getBoundingClientRect();
        if (r.width <= 48 && r.height <= 48) { el.style.filter = 'blur(12px)'; out.avatars++; }
      }
    }
  }
  const cookie = [...document.querySelectorAll('div, section')].find((d) => d.children.length && /Atlassian uses cookies/.test(d.textContent) && d.getBoundingClientRect().width >= window.innerWidth - 4 && d.getBoundingClientRect().height < 200);
  if (cookie) { cookie.style.display = 'none'; out.banner = true; }
  // Jira's floating Rovo button sits over the bottom-right corner of every page; hide it for still images.
  for (const el of document.elementsFromPoint(window.innerWidth - 48, window.innerHeight - 50)) {
    let n = el;
    while (n && n !== document.body && getComputedStyle(n).position !== 'fixed') n = n.parentElement;
    if (n && n !== document.body) {
      const r = n.getBoundingClientRect();
      if (r.width < 140 && r.height < 140) { n.style.visibility = 'hidden'; out.fab = true; }
      break;
    }
  }
  return JSON.stringify(out);
})()
