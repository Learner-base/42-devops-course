(() => {
  'use strict';

  const dialog = document.getElementById('search');
  const input = document.getElementById('search-input');
  const results = document.getElementById('search-results');
  if (!dialog || !input || !results) return;

  const panel = dialog.querySelector('.search-panel');
  const filterBtns = Array.from(dialog.querySelectorAll('.search-filters [data-filter]'));
  const totalEl = dialog.querySelector('.search-total');
  const FILTERS = ['all', 'files', 'content', 'tags'];
  const LIMITS = { files: 20, content: 50, tags: 20 };
  const ALL_LIMITS = { files: 5, content: 8, tags: 10 };
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const ICON_PATHS = {
    file: ['M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z', 'M14 3v5h5'],
    text: ['M4 6h16M4 12h16M4 18h10'],
  };

  let state = 'idle';
  let notes = [];
  let tagList = [];
  let filter = 'all';
  let lastFocus = null;
  let options = [];
  let active = -1;
  let timer = null;

  const fold = (s) => String(s || '').normalize('NFC').replace(/[ʻʼ’‘`´]/g, "'");
  const norm = (s) => fold(s).toLowerCase();
  const tagSlug = (name) =>
    String(name)
      .toLowerCase()
      .trim()
      .replace(/[^\p{L}\p{N}_-]+/gu, '-')
      .replace(/^-+|-+$/g, '');

  const el = (tag, cls, text) => {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  const svgIcon = (name) => {
    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('width', '16');
    svg.setAttribute('height', '16');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    for (const d of ICON_PATHS[name]) {
      const p = document.createElementNS(SVG_NS, 'path');
      p.setAttribute('d', d);
      svg.append(p);
    }
    const wrap = el('span', 'result-icon');
    wrap.append(svg);
    return wrap;
  };

  const isOpen = () => !dialog.hidden;

  const load = () => {
    if (state !== 'idle' && state !== 'error') return;
    state = 'loading';
    fetch('/search-index.json')
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.json();
      })
      .then((data) => {
        const counts = new Map();
        notes = (data.notes || []).map((n, i) => {
          for (const t of n.tags || []) counts.set(t, (counts.get(t) || 0) + 1);
          return {
            ...n,
            i,
            nt: norm(n.t),
            nf: norm(n.f),
            nd: norm(n.d),
            sec: (n.sec || []).map((s, j) => ({ ...s, j, nh: norm(s.h), nx: norm(s.x) })),
          };
        });
        tagList = Array.from(counts, ([name, count]) => ({ name, count, n: norm(name) }));
        state = 'ready';
        render();
      })
      .catch(() => {
        state = 'error';
        render();
      });
  };

  const hasAll = (target, terms) => terms.every((t) => target.includes(t));

  const search = (q) => {
    const nq = norm(q).replace(/\s+/g, ' ');
    const terms = nq.split(' ').filter(Boolean).slice(0, 8);
    const files = [];
    const content = [];
    for (const n of notes) {
      if (hasAll(`${n.nt} ${n.nf} ${n.nd}`, terms)) {
        let score = 3;
        if (n.nt.startsWith(nq)) score = 0;
        else if (n.nt.includes(nq)) score = 1;
        else if (n.nf.includes(nq)) score = 2;
        files.push({ n, score });
      }
      for (const s of n.sec) {
        if (hasAll(`${s.nh} ${s.nx}`, terms)) content.push({ n, s, head: s.nh !== '' && hasAll(s.nh, terms) });
      }
    }
    files.sort((a, b) => a.score - b.score || a.n.i - b.n.i);
    content.sort((a, b) => (b.head ? 1 : 0) - (a.head ? 1 : 0) || a.n.i - b.n.i || a.s.j - b.s.j);
    const tags = tagList.filter((t) => hasAll(t.n, terms));
    const rank = (t) => (t.n === nq ? 0 : t.n.startsWith(nq) ? 1 : 2);
    tags.sort((a, b) => rank(a) - rank(b) || b.count - a.count || a.name.localeCompare(b.name));
    return { terms, files, content, tags };
  };

  const highlight = (text, terms) => {
    const shown = fold(text);
    const lower = shown.toLowerCase();
    const ranges = [];
    for (const t of terms) {
      if (!t) continue;
      let from = 0;
      let idx;
      while ((idx = lower.indexOf(t, from)) !== -1) {
        ranges.push([idx, idx + t.length]);
        from = idx + t.length;
      }
    }
    ranges.sort((a, b) => a[0] - b[0]);
    const merged = [];
    for (const r of ranges) {
      const last = merged[merged.length - 1];
      if (last && r[0] <= last[1]) last[1] = Math.max(last[1], r[1]);
      else merged.push(r.slice());
    }
    const frag = document.createDocumentFragment();
    let pos = 0;
    for (const [a, b] of merged) {
      if (a > pos) frag.append(document.createTextNode(shown.slice(pos, a)));
      frag.append(el('mark', '', shown.slice(a, b)));
      pos = b;
    }
    if (pos < shown.length) frag.append(document.createTextNode(shown.slice(pos)));
    return frag;
  };

  const snippet = (x, terms) => {
    const text = fold(x);
    const lower = text.toLowerCase();
    let pos = -1;
    for (const t of terms) {
      const i = lower.indexOf(t);
      if (i !== -1 && (pos === -1 || i < pos)) pos = i;
    }
    if (pos === -1) return text.length > 140 ? `${text.slice(0, 140)}…` : text;
    let start = Math.max(0, pos - 50);
    let end = Math.min(text.length, pos + 90);
    for (let k = 0; k < 20 && start > 0 && !/\s/.test(text[start - 1]); k++) start--;
    for (let k = 0; k < 20 && end < text.length && !/\s/.test(text[end]); k++) end++;
    return (start > 0 ? '…' : '') + text.slice(start, end).trim() + (end < text.length ? '…' : '');
  };

  const fmtCount = (n) => (n > 99 ? '99+' : String(n));

  const setCounts = (r) => {
    const c = r ? { files: r.files.length, content: r.content.length, tags: r.tags.length } : null;
    if (c) c.all = c.files + c.content + c.tags;
    filterBtns.forEach((b) => {
      const span = b.querySelector('.count');
      if (span) span.textContent = c ? fmtCount(c[b.dataset.filter]) : '';
    });
    return c;
  };

  const setFilter = (f) => {
    filter = f;
    filterBtns.forEach((b) => b.setAttribute('aria-selected', b.dataset.filter === f ? 'true' : 'false'));
    render();
  };

  const message = (text) => {
    const box = el('div', 'result-empty', text);
    results.append(box);
    return box;
  };

  const fileResult = (n, terms) => {
    const a = el('a', 'result');
    a.href = n.u;
    const body = el('span', 'result-body');
    const title = el('span', 'result-title');
    title.append(highlight(n.t, terms));
    const meta = el('span', 'result-meta');
    meta.append(highlight(`${n.d} / ${n.f}`, terms));
    body.append(title, meta);
    a.append(svgIcon('file'), body);
    return a;
  };

  const contentResult = ({ n, s }, terms) => {
    const a = el('a', 'result');
    a.href = n.u + (s.id ? `#${s.id}` : '');
    const body = el('span', 'result-body');
    const meta = el('span', 'result-meta');
    meta.append(highlight(n.t + (s.h ? ` › ${s.h}` : ''), terms));
    const snip = el('span', 'result-snippet');
    snip.append(highlight(snippet(s.x, terms), terms));
    body.append(meta, snip);
    a.append(svgIcon('text'), body);
    return a;
  };

  const tagsBox = (tags, terms) => {
    const box = el('div', 'result-tags');
    for (const t of tags) {
      const a = el('a', 'result-tag');
      a.href = `/tags/${encodeURIComponent(tagSlug(t.name))}`;
      a.append(document.createTextNode('#'), highlight(t.name, terms), el('span', 'tag-count', String(t.count)));
      box.append(a);
    }
    return box;
  };

  const moreBtn = (count, f) => {
    const b = el('button', 'result-more', `Show all ${count}`);
    b.type = 'button';
    b.addEventListener('click', () => {
      setFilter(f);
      input.focus();
    });
    return b;
  };

  const render = () => {
    results.replaceChildren();
    options = [];
    active = -1;
    input.removeAttribute('aria-activedescendant');
    const q = input.value.trim();
    if (!q) {
      setCounts(null);
      if (totalEl) totalEl.textContent = '';
      message('Type to search file names, content and tags.');
      return;
    }
    if (state === 'loading' || state === 'idle') {
      message('Loading…');
      return;
    }
    if (state === 'error') {
      setCounts(null);
      message('Search is unavailable right now.');
      return;
    }
    const r = search(q);
    const c = setCounts(r);
    const total = c[filter];
    if (totalEl) totalEl.textContent = `${total} ${total === 1 ? 'result' : 'results'}`;

    if (!total) {
      const box = message(`No results for “${q}”.`);
      if (filter !== 'all' && c.all > 0) {
        box.append(document.createElement('br'));
        const b = el('button', '', 'Search everywhere');
        b.type = 'button';
        b.addEventListener('click', () => {
          setFilter('all');
          input.focus();
        });
        box.append(b);
      }
      return;
    }

    const groups = filter === 'all' ? ['files', 'content', 'tags'] : [filter];
    for (const g of groups) {
      const list = r[g];
      if (!list.length) continue;
      const limit = filter === 'all' ? ALL_LIMITS[g] : LIMITS[g];
      const items = list.slice(0, limit);
      const section = el('div', 'result-group');
      if (filter === 'all') section.append(el('p', 'result-group-title', g === 'files' ? 'Files' : g === 'content' ? 'Content' : 'Tags'));
      if (g === 'tags') section.append(tagsBox(items, r.terms));
      else for (const item of items) section.append(g === 'files' ? fileResult(item.n, r.terms) : contentResult(item, r.terms));
      if (filter === 'all' && list.length > limit) section.append(moreBtn(list.length, g));
      results.append(section);
    }

    options = Array.from(results.querySelectorAll('.result, .result-tag'));
    options.forEach((a, i) => {
      a.id = `r-${i}`;
      a.setAttribute('role', 'option');
      a.setAttribute('aria-selected', 'false');
      a.addEventListener('mouseenter', () => setActive(i, false));
    });
    if (options.length) setActive(0, false);
  };

  const setActive = (i, scroll = true) => {
    if (!options.length) return;
    if (active >= 0 && options[active]) {
      options[active].classList.remove('is-active');
      options[active].setAttribute('aria-selected', 'false');
    }
    active = (i + options.length) % options.length;
    const a = options[active];
    a.classList.add('is-active');
    a.setAttribute('aria-selected', 'true');
    input.setAttribute('aria-activedescendant', a.id);
    if (scroll) a.scrollIntoView({ block: 'nearest' });
  };

  const samePage = (href) => {
    const u = new URL(href, location.href);
    return u.pathname === location.pathname && u.hash !== '';
  };

  const go = (a, newTab) => {
    if (newTab) {
      window.open(a.href, '_blank', 'noopener');
      return;
    }
    const same = samePage(a.href);
    location.href = a.href;
    if (same) close(false);
  };

  const open = (initial = '') => {
    if (isOpen()) return;
    lastFocus = document.activeElement;
    dialog.hidden = false;
    document.body.classList.add('search-open');
    if (initial) input.value = initial;
    input.focus();
    input.select();
    load();
    render();
  };

  const close = (restore = true) => {
    if (!isOpen()) return;
    dialog.hidden = true;
    document.body.classList.remove('search-open');
    if (restore && lastFocus && typeof lastFocus.focus === 'function') lastFocus.focus({ preventScroll: true });
  };

  document.querySelectorAll('[data-search-open]').forEach((b) =>
    b.addEventListener('click', (e) => {
      e.preventDefault();
      open();
    }),
  );
  dialog.querySelectorAll('[data-search-close]').forEach((b) => b.addEventListener('click', () => close()));
  filterBtns.forEach((b) =>
    b.addEventListener('click', () => {
      setFilter(b.dataset.filter);
    }),
  );

  results.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (a && samePage(a.href) && !e.metaKey && !e.ctrlKey) close(false);
  });

  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(render, 60);
  });

  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (options.length) setActive(active + (e.key === 'ArrowDown' ? 1 : -1));
    } else if (e.key === 'Enter') {
      if (e.isComposing) return;
      e.preventDefault();
      clearTimeout(timer);
      if (input.value.trim() && !options.length) render();
      const a = options[active >= 0 ? active : 0];
      if (a) go(a, e.metaKey || e.ctrlKey);
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const i = FILTERS.indexOf(filter);
      setFilter(FILTERS[(i + (e.shiftKey ? -1 : 1) + FILTERS.length) % FILTERS.length]);
    }
  });

  const focusables = () =>
    Array.from(panel.querySelectorAll('input, button, a[href]')).filter((n) => n.offsetParent !== null);

  document.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (k === 'k' && (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey) {
      e.preventDefault();
      if (isOpen()) close();
      else open();
      return;
    }
    if (!isOpen()) {
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const t = e.target;
        const typing = t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));
        if (!typing) {
          e.preventDefault();
          open();
        }
      }
      return;
    }
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
      return;
    }
    if (e.key === 'Tab' && document.activeElement !== input) {
      const items = focusables();
      if (!items.length) return;
      const idx = items.indexOf(document.activeElement);
      if (idx === -1) {
        e.preventDefault();
        input.focus();
      } else if (e.shiftKey && idx === 0) {
        e.preventDefault();
        items[items.length - 1].focus();
      } else if (!e.shiftKey && idx === items.length - 1) {
        e.preventDefault();
        input.focus();
      }
    }
  });
})();
