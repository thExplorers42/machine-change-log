// Film privacy mask, injected into the shared Safari window's page before and during each take (page view only;
// nothing is saved). It never edits Jira's own DOM nodes (React keeps working): it draws blur boxes in a fixed layer
// over (1) the signed-in person's name, initials and avatar, (2) other apps' projects in the sidebar, and it hides
// the cookie banner and Jira's floating Rovo button. Boxes follow scrolling and layout on every frame.
(() => {
  if (window.__filmMask) return 'already';
  const st = { names: [], initials: [], boxes: 0, ticks: 0 };
  window.__filmMask = st;
  try {
    const x = new XMLHttpRequest(); x.open('GET', '/rest/api/3/myself', false); x.send();
    const full = x.status === 200 ? (JSON.parse(x.responseText).displayName || '') : '';
    const words = full.split(/\s+/).filter(Boolean);
    st.names = [full, words[0], words.length > 1 ? words[words.length - 1] : ''].filter((s) => s && s.length >= 3);
    st.initials = [words.map((w) => w[0]).join(''), words.length > 1 ? words[0][0] + words[words.length - 1][0] : '']
      .map((s) => s.toUpperCase()).filter((s) => s.length >= 2);
  } catch (e) { st.err = String(e); }
  // The person's own avatar image (same URL wherever it shows: top bar, comments, approvers).
  const prof = document.querySelector('[data-testid="atlassian-navigation--secondary-actions--profile--trigger"] img');
  const am = prof && (prof.getAttribute('src') || '').match(/\/avatar\/[0-9a-f]{16,}/);
  st.avatar = am ? am[0] : '';
  const layer = document.createElement('div');
  layer.id = '__film_mask_layer';
  layer.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;z-index:2147483647;pointer-events:none;';
  document.documentElement.appendChild(layer);
  const pool = [];
  const box = (i) => {
    let b = pool[i];
    if (!b) {
      b = document.createElement('div');
      b.style.cssText = 'position:fixed;pointer-events:none;border-radius:4px;-webkit-backdrop-filter:blur(7px);backdrop-filter:blur(7px);background:rgba(235,236,240,0.35);';
      layer.appendChild(b); pool[i] = b;
    }
    return b;
  };
  const isMine = (el) => el && (el.id === '__film_mask_layer' || (el.closest && el.closest('#__film_mask_layer')));
  const nameRe = () => st.names.length ? new RegExp(st.names.map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).sort((a, b) => b.length - a.length).join('|'), 'g') : null;
  let re = nameRe();
  let textNodes = new Set();
  const scanText = (root) => {
    if (!re || !root) return;
    const w = document.createTreeWalker(root.nodeType === 3 ? root.parentNode || document.body : root, NodeFilter.SHOW_TEXT);
    while (w.nextNode()) {
      const t = w.currentNode; re.lastIndex = 0;
      if (t.nodeValue && re.test(t.nodeValue) && !isMine(t.parentElement)) textNodes.add(t);
    }
  };
  const fullScan = () => { textNodes = new Set(); scanText(document.body); };
  fullScan();
  const mo = new MutationObserver((ms) => {
    for (const m of ms) {
      if (m.type === 'characterData') { scanText(m.target); continue; }
      for (const n of m.addedNodes) if (n.nodeType === 1 || n.nodeType === 3) scanText(n.nodeType === 3 ? n.parentNode : n);
    }
  });
  mo.observe(document.body, { childList: true, subtree: true, characterData: true });
  setInterval(fullScan, 1500);
  const visible = (r) => r.width > 0 && r.height > 0 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth;
  const otherProject = (a) => {
    const h = a.getAttribute('href') || '';
    if (/\/apps\//.test(h) && !h.includes('9c4d3b00-b07c-45c7-ae09-b188f42527d3')) return true;  // other apps' pages
    const m = h.match(/\/projects\/([A-Z][A-Z0-9_]*)/i) || h.match(/\/(?:browse)\/([A-Z][A-Z0-9_]*)-/);
    return m && m[1].toUpperCase() !== 'MCL';
  };
  const tick = () => {
    st.ticks++;
    const rects = [];
    // 1. the person's name in text
    for (const t of textNodes) {
      if (!t.isConnected) { textNodes.delete(t); continue; }
      re.lastIndex = 0; let m;
      const v = t.nodeValue || '';
      while ((m = re.exec(v))) {
        const rg = document.createRange();
        rg.setStart(t, m.index); rg.setEnd(t, m.index + m[0].length);
        for (const r of rg.getClientRects()) if (visible(r)) rects.push([r.left - 3, r.top - 2, r.width + 6, r.height + 4]);
      }
    }
    // 2. avatars and labels naming the person; initials avatars
    for (const el of document.querySelectorAll('img, [aria-label], [title], [role=img]')) {
      if (isMine(el)) continue;
      const label = `${el.getAttribute('alt') || ''} ${el.getAttribute('aria-label') || ''} ${el.getAttribute('title') || ''}`;
      let src = el.tagName === 'IMG' ? (el.getAttribute('src') || '') : '';
      try { src = decodeURIComponent(src); } catch (e) { /* keep raw */ }
      const hit = st.names.some((nm) => label.includes(nm)) || (src && (st.initials.some((s) => src.includes(`/initials/${s}-`)) || (st.avatar && src.includes(st.avatar))));
      if (hit) { const r = el.getBoundingClientRect(); if (visible(r) && r.width < 120 && r.height < 120) rects.push([r.left - 2, r.top - 2, r.width + 4, r.height + 4]); }
    }
    for (const el of document.querySelectorAll('span, div')) {
      if (el.children.length === 0 && st.initials.includes((el.textContent || '').trim()) && !isMine(el)) {
        const r = el.getBoundingClientRect(); if (visible(r) && r.width <= 48 && r.height <= 48) rects.push([r.left - 4, r.top - 4, r.width + 8, r.height + 8]);
      }
    }
    // 3. other apps' projects in the left sidebar
    const pt = document.querySelector('[data-testid="atlassian-navigation--secondary-actions--profile--trigger"]');
    if (pt) { const r = pt.getBoundingClientRect(); if (visible(r)) rects.push([r.left, r.top, r.width, r.height]); }
    for (const b of document.querySelectorAll('[data-testid^="NAV4_proj_"]')) {
      const k = (b.getAttribute('data-testid').match(/^NAV4_proj_([A-Za-z0-9_]+)(-container)?$/) || [])[1];
      if (k && k.toUpperCase() !== 'MCL') { const r = b.getBoundingClientRect(); if (visible(r) && r.left < 330) rects.push([r.left, r.top, r.width, r.height]); }
    }
    for (const a of document.querySelectorAll('a[href]')) {
      const r = a.getBoundingClientRect();
      if (r.left < 330 && r.width < 340 && visible(r) && otherProject(a)) rects.push([r.left, r.top, r.width, r.height]);
    }
    let i = 0;
    for (const [x, y, w, h] of rects) { const b = box(i++); b.style.left = x + 'px'; b.style.top = y + 'px'; b.style.width = w + 'px'; b.style.height = h + 'px'; b.style.display = 'block'; }
    for (; i < pool.length; i++) pool[i].style.display = 'none';
    st.boxes = rects.length;
    // 4. cookie banner and the floating Rovo button
    if (st.ticks % 10 === 1) {
      const cookie = [...document.querySelectorAll('div, section')].find((d) => d.children.length && /Atlassian uses cookies/.test(d.textContent) && d.getBoundingClientRect().width >= innerWidth - 4 && d.getBoundingClientRect().height < 220);
      if (cookie) { cookie.style.visibility = 'hidden'; st.banner = true; }
      for (const el of document.elementsFromPoint(innerWidth - 48, innerHeight - 50)) {
        let n = el; while (n && n !== document.body && getComputedStyle(n).position !== 'fixed') n = n.parentElement;
        if (n && n !== document.body && !isMine(n)) { const r = n.getBoundingClientRect(); if (r.width < 140 && r.height < 140) { n.style.visibility = 'hidden'; st.fab = true; } break; }
      }
    }
  };
  const loop = () => { try { tick(); } catch (e) { st.err = String(e); } requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
  setInterval(() => { try { tick(); } catch (e) { st.err = String(e); } }, 250); // in case frames are throttled
  return 'installed names=' + st.names.length + ' initials=' + st.initials.length;
})()
