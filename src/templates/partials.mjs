export function esc(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const ICONS = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  close: '<path d="M6 6l12 12M18 6 6 18"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  text: '<path d="M4 6h16M4 12h16M4 18h10"/>',
  hash: '<path d="M5 9h14M5 15h14M10 4 8 20M16 4l-2 16"/>',
  quiz: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6V14M12 17h.01"/>',
  terminal: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3M13 15h4"/>',
  external: '<path d="M14 4h6v6M20 4l-9 9M19 14v6H4V5h6"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  shuffle: '<path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
  cards: '<rect x="3" y="6" width="14" height="14" rx="2"/><path d="M7 2h12a2 2 0 0 1 2 2v12"/>',
  retry: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
};

export function icon(name, size = 16) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${ICONS[name] || ''}</svg>`;
}

const DATE_FMT = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Tashkent' });

export function formatDate(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return DATE_FMT.format(d);
}

export function siteHeader({ site, active }) {
  const cur = (key) => (active === key ? ' aria-current="page"' : '');
  return `<header class="site-header">
<div class="container header-inner">
<button class="menu-btn" type="button" aria-controls="sidebar" aria-expanded="false" aria-label="Open notes menu">${icon('menu', 22)}</button>
<a class="brand" href="/" aria-label="${esc(site.name)}, home"><span class="brand-mark" aria-hidden="true">42</span><span class="brand-name">${esc(site.name)}</span></a>
<button class="search-trigger" type="button" data-search-open aria-label="Search notes">${icon('search')}<span class="search-trigger-text">Search notes…</span><kbd class="search-kbd">⌘K</kbd></button>
<nav class="top-nav" aria-label="Main"><a href="/"${cur('notes')}>Notes</a><a href="/quiz"${cur('quiz')}>Quiz</a><a href="/tags"${cur('tags')}>Tags</a><a href="/dev"${cur('dev')}>Dev</a></nav>
</div>
</header>`;
}

export function siteFooter({ site }) {
  const o = site.owner;
  const links = o.links
    .map((l) =>
      /^https?:/i.test(l.url)
        ? `<a href="${esc(l.url)}" target="_blank" rel="me noopener noreferrer">${esc(l.label)}</a>`
        : `<a href="${esc(l.url)}">${esc(l.label)}</a>`,
    )
    .join('');
  return `<footer class="site-footer">
<div class="container footer-inner">
<div class="footer-owner">
<p>Built and maintained by <a href="${esc(o.website)}" rel="author">${esc(o.name)}</a> · ${esc(o.jobTitle)}, ${esc(o.location)}</p>
<p class="footer-copy">© ${esc(site.year)} ${esc(o.name)}. Notes are written in Uzbek.</p>
</div>
<nav class="footer-links" aria-label="${esc(o.name)} online">${links}</nav>
</div>
</footer>`;
}

export function sidebar({ folders, currentSlug = null, drawerOnly = false }) {
  const groups = folders
    .filter((f) => f.notes.length)
    .map((f) => {
      const hasCurrent = f.notes.some((n) => n.slug === currentSlug);
      const open = !f.collapsed || hasCurrent ? ' open' : '';
      const links = f.notes
        .map((n) => `<a class="nav-link" href="${esc(n.url)}"${n.slug === currentSlug ? ' aria-current="page"' : ''}>${esc(n.title)}</a>`)
        .join('');
      return `<details class="nav-group"${open} id="nav-${esc(f.id)}"><summary>${icon('chevron', 12)}<span>${esc(f.title)}</span></summary>${links}</details>`;
    })
    .join('\n');
  return `<nav id="sidebar" class="sidebar${drawerOnly ? ' sidebar-drawer-only' : ''}" aria-label="Notes">
<div class="drawer-head"><span>Notes</span><button class="drawer-close" type="button" aria-label="Close notes menu">${icon('close', 20)}</button></div>
${groups}
<div class="drawer-nav"><a href="/">Notes</a><a href="/quiz">Quiz</a><a href="/tags">Tags</a><a href="/dev">Dev</a></div>
</nav>`;
}

export function searchDialog() {
  return `<div class="search" id="search" role="dialog" aria-modal="true" aria-labelledby="search-label" hidden>
<div class="search-backdrop" data-search-close></div>
<div class="search-panel">
<div class="search-bar">
${icon('search', 20)}
<label id="search-label" for="search-input" class="visually-hidden">Search notes</label>
<input id="search-input" type="search" placeholder="Search file names, content and tags…" autocomplete="off" spellcheck="false" aria-controls="search-results">
<button class="search-esc" type="button" data-search-close>esc</button>
</div>
<div class="search-filters" role="tablist" aria-label="Search in">
<button type="button" role="tab" data-filter="all" aria-selected="true">All <span class="count"></span></button>
<button type="button" role="tab" data-filter="files" aria-selected="false">Files <span class="count"></span></button>
<button type="button" role="tab" data-filter="content" aria-selected="false">Content <span class="count"></span></button>
<button type="button" role="tab" data-filter="tags" aria-selected="false">Tags <span class="count"></span></button>
</div>
<div class="search-results" id="search-results" role="listbox" aria-label="Results"></div>
<div class="search-foot"><span><kbd>↑</kbd><kbd>↓</kbd> select</span><span><kbd>↵</kbd> open</span><span><kbd>tab</kbd> filter</span><span><kbd>esc</kbd> close</span><span class="search-total"></span></div>
</div>
</div>`;
}

export function tagChip(tag, { count = null, small = false } = {}) {
  const c = count !== null && count !== undefined ? ` <span class="tag-count">${esc(count)}</span>` : '';
  return `<a class="tag-chip${small ? ' tag-chip-sm' : ''}" href="${esc(tag.url)}">#${esc(tag.name)}${c}</a>`;
}

export function noteRow(ref) {
  return `<a class="note-row" href="${esc(ref.url)}">${icon('file')}<span class="note-row-body"><span class="note-row-title">${esc(ref.title)}</span><span class="note-row-meta">${esc(ref.folderTitle)} · ${esc(ref.addedLabel)}</span></span></a>`;
}
