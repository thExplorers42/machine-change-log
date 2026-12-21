// Page helpers for the film's takes (window.__film), injected with film-mask.js after each page load. They find
// elements by their visible text, scroll smoothly the way a person would, click, and type one key at a time.
(() => {
  if (window.__film) return 'helpers already';
  const vis = (e) => { if (!e) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const txt = (e) => (e.textContent || '').replace(/\s+/g, ' ').trim();
  const leafs = (sel, pred) => [...document.querySelectorAll(sel)].filter((e) => vis(e) && pred(e));
  const chat = () => document.querySelector('[data-testid="conversation-assistant.ui.conversation-assistant"]');
  const smallest = (els) => els.sort((a, b) => txt(a).length - txt(b).length)[0];
  const F = {
    typing: false,
    find(kind, arg) {
      switch (kind) {
        case 'link': return leafs('a, [role=link], button, [role=button]', (e) => txt(e) === arg)[0] || smallest(leafs('a, [role=link]', (e) => txt(e).includes(arg)));
        case 'button': return leafs('button, [role=button], a', (e) => txt(e) === arg).pop();
        case 'heading': return leafs('h1,h2,h3,h4,h5,h6', (e) => txt(e) === arg)[0] || leafs('span,div,strong,p,th,td', (e) => e.children.length === 0 && txt(e) === arg)[0];
        case 'text': return smallest(leafs('p,span,div,strong,li,td,h1,h2,h3,h4,h5,h6', (e) => txt(e).includes(arg) && txt(e).length < arg.length + 400));
        case 'cell': return smallest(leafs('td,th,[role=cell],[role=gridcell]', (e) => txt(e).includes(arg)));
        case 'status': return leafs('button', (e) => txt(e).startsWith(arg) && e.getBoundingClientRect().left > 900)[0] || document.querySelector('button[data-testid*="status-button"], [data-testid*="status-button"] button');
        case 'menuitem': return leafs('[role=menuitem],[role=option],button,[role=button]', (e) => txt(e).startsWith(arg) && txt(e).includes('Accepted into baseline')).pop();
        case 'textarea': return [...document.querySelectorAll('textarea')].find((e) => (e.getAttribute('placeholder') || '').startsWith(arg));
        case 'composer': return document.querySelector('[data-testid="chat-input-wrapper"] [contenteditable="true"]');
        case 'submit': return [...document.querySelectorAll('button')].find((x) => (x.getAttribute('aria-label') || x.textContent || '').trim() === 'Submit');
        case 'chatbutton': { const c = chat(); return c && [...c.querySelectorAll('button')].find((x) => txt(x) === arg); }
        case 'tab': return leafs('[role=tab]', (e) => txt(e) === arg)[0];
        default: return null;
      }
    },
    rect(kind, arg, scroll) {
      const e = F.find(kind, arg);
      if (!e) return 'none';
      if (scroll) e.scrollIntoView({ block: 'center' });
      const r = e.getBoundingClientRect();
      return JSON.stringify([Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]);
    },
    click(kind, arg) {
      const e = F.find(kind, arg);
      if (!e) return 'none';
      e.click();
      return 'clicked';
    },
    scroller(e) {
      let p = e && e.parentElement;
      while (p && !(p.scrollHeight > p.clientHeight + 4 && /(auto|scroll)/.test(getComputedStyle(p).overflowY))) p = p.parentElement;
      return p || document.scrollingElement;
    },
    mainScroller() {
      const c = [...document.querySelectorAll('div, main, section')].filter((p) => p.scrollHeight > p.clientHeight + 4 && /(auto|scroll)/.test(getComputedStyle(p).overflowY))
        .filter((p) => { const r = p.getBoundingClientRect(); return r.left > 250 && r.width > 500 && r.height > 300 && !(chat() && chat().contains(p)); })
        .sort((a, b) => b.clientHeight * b.clientWidth - a.clientHeight * a.clientWidth);
      return c[0] || document.scrollingElement;
    },
    animate(sc, to, ms) {
      const from = sc.scrollTop; const t0 = performance.now(); const d = to - from;
      if (Math.abs(d) < 2) return 'no scroll needed';
      const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
      const step = () => {
        const k = Math.min(1, (performance.now() - t0) / ms);
        sc.scrollTop = from + d * ease(k);
        if (k < 1) setTimeout(step, 16);
      };
      step();
      return `scroll ${Math.round(from)} -> ${Math.round(to)}`;
    },
    scrollTo(kind, arg, offset, ms) {
      if (kind === 'top') { const sc = F.mainScroller(); return F.animate(sc, 0, ms); }
      if (kind === 'bottom') { const sc = F.mainScroller(); return F.animate(sc, sc.scrollHeight - sc.clientHeight, ms); }
      const e = F.find(kind, arg);
      if (!e) return 'none';
      const sc = F.scroller(e);
      const top = sc === document.scrollingElement ? 0 : sc.getBoundingClientRect().top;
      const to = Math.max(0, Math.min(sc.scrollHeight - sc.clientHeight, sc.scrollTop + e.getBoundingClientRect().top - top - offset));
      return F.animate(sc, to, ms);
    },
    type(kind, arg, text, cps) {
      const e = F.find(kind, arg);
      if (!e) return 'none';
      F.typing = true;
      e.focus();
      const chars = [...text]; let i = 0;
      const setter = e.tagName === 'TEXTAREA' ? Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set : null;
      const next = () => {
        if (i >= chars.length) { F.typing = false; return; }
        const ch = chars[i++];
        if (setter) { setter.call(e, e.value + ch); e.dispatchEvent(new Event('input', { bubbles: true })); }
        else { e.focus(); document.execCommand('insertText', false, ch); }
        setTimeout(next, (1000 / cps) * (0.55 + Math.random() * 0.9) + (ch === ' ' ? 25 : 0));
      };
      next();
      return 'typing ' + chars.length;
    },
    goodResponses() { const c = chat(); return c ? [...c.querySelectorAll('button')].filter((b) => (b.getAttribute('aria-label') || b.textContent).trim() === 'Good response').length : 0; },
    chatButton(text) { const c = chat(); return !!(c && [...c.querySelectorAll('button')].some((b) => txt(b) === text)); },
    chatScroll(where, ms) {
      const c = chat(); if (!c) return 'no chat';
      const sc = [...c.querySelectorAll('div')].filter((p) => p.scrollHeight > p.clientHeight + 4 && /(auto|scroll)/.test(getComputedStyle(p).overflowY)).sort((a, b) => b.scrollHeight - a.scrollHeight)[0];
      if (!sc) return 'no chat scroller';
      return F.animate(sc, where === 'top' ? 0 : sc.scrollHeight - sc.clientHeight, ms);
    },
    closeRovo() {
      const c = chat(); if (!c || !vis(c)) return 'no chat';
      const cr = c.getBoundingClientRect();
      const b = [...document.querySelectorAll('button')].find((x) => /^close$/i.test((x.getAttribute('aria-label') || x.textContent || '').trim()) && vis(x) && x.getBoundingClientRect().left > cr.left - 40 && x.getBoundingClientRect().top < cr.top + 120);
      if (!b) return 'no close button';
      b.click(); return 'closed';
    },
    confirmDialog(text) {
      const d = [...document.querySelectorAll('[role=dialog]')].find((x) => [...x.querySelectorAll('button')].some((b) => txt(b) === text));
      if (!d) return 'none';
      [...d.querySelectorAll('button')].find((b) => txt(b) === text).click();
      return 'confirmed';
    },
    escape() { document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); return 'esc'; },
  };
  window.__film = F;
  return 'helpers installed';
})()
