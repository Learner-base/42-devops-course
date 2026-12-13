# Plan 03 — Templates, CSS and static assets

Read `plans/00-index.md` first. This plan writes the HTML templates, all CSS and the two images. It follows the design the owner approved on 2026-12-14 (home, note page, search dialog, dev page, phone view). No JavaScript here (plan 04), no build (plan 05).

## Files

| File | Purpose |
| --- | --- |
| `src/assets/css/tokens.css` | variables, reset, base typography |
| `src/assets/css/layout.css` | header, footer, containers, sidebar, drawer, home, tags, dev, 404, TOC |
| `src/assets/css/note.css` | Notion-style note content (`.prose`) and the note page end section |
| `src/assets/css/search.css` | search dialog |
| `src/templates/partials.mjs` | helpers and shared markup |
| `src/templates/layout.mjs` | the HTML document shell and `<head>` |
| `src/templates/home.mjs`, `note.mjs`, `tags.mjs`, `dev.mjs`, `not-found.mjs` | pages |
| `src/assets/img/favicon.svg` | favicon |
| `src/assets/img/og.html` | source of the social image (not deployed) |
| `src/assets/img/og.png` | 1200×630 social image |

The build (plan 05) concatenates the CSS files in this order: `tokens.css`, `layout.css`, `note.css`, `search.css`. Do not use `@import`.

## Design rules

- Light only: `<meta name="color-scheme" content="light">`, no `prefers-color-scheme` rules.
- Fonts: system only. No web fonts, no icon fonts. Icons are inline SVG (stroke style).
- The blue gradient appears only in the home hero (and the social image).
- No emoji anywhere in the UI.
- No inline `style` attributes, no inline scripts (CSP). Everything is styled by class.
- Touch targets ≥ 44px on phones. Visible focus ring: `outline: 2px solid var(--blue); outline-offset: 2px` on `:focus-visible`.
- Text contrast ≥ 4.5:1 (the token colours below already pass).

## 1. `tokens.css`

```css
:root{
  --bg:#f5f8fd; --surface:#ffffff; --ink:#0f172a; --ink-2:#334155; --muted:#475569; --subtle:#64748b;
  --line:#e6eaf1; --line-2:#eef2f8;
  --blue:#1e6de6; --blue-dark:#0f2f66; --blue-soft:#eff6ff; --blue-mark:#dbeafe;
  --hero:linear-gradient(135deg,#0f2f66,#1e6de6);
  --n-text:#37352f; --n-code-bg:rgba(135,131,120,.15); --n-code-ink:#eb5757; --n-block:#f7f6f3;
  --n-line:#e9e9e7; --n-hover:rgba(55,53,47,.06); --tok-comment:#6b6b66; --tok-string:#0b7a3e;
  --sans:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;
  --mono:ui-monospace,"SF Mono",Menlo,Consolas,"Liberation Mono",monospace;
  --header-h:64px; --max:1520px; --gutter:24px;
  --r-sm:8px; --r:12px; --r-lg:16px; --r-xl:20px;
  --shadow-pop:0 24px 60px rgba(15,23,42,.25);
}
@media (max-width:640px){ :root{ --gutter:16px; } }
```

Reset/base: `*,*::before,*::after{box-sizing:border-box}`; `html{-webkit-text-size-adjust:100%;scroll-padding-top:calc(var(--header-h) + 16px)}`; `body{margin:0;font-family:var(--sans);font-size:16px;line-height:1.55;color:var(--ink);background:var(--surface);-webkit-font-smoothing:antialiased;text-rendering:optimizeLegibility}`; `body.page-home{background:var(--bg)}`; `img,svg{display:block;max-width:100%}`; `svg` inside text keeps `flex:none`; `a{color:var(--blue);text-decoration:none}` `a:hover{color:var(--blue-dark)}`; `button{font:inherit;color:inherit}`; `::selection{background:rgba(30,109,230,.18)}`; `:focus-visible` ring as above; `.visually-hidden` (clip pattern); `.skip-link` hidden until focused, then fixed top-left 8px, white, blue text, radius 8, padding 8px 12px, z-index 200; `[hidden]{display:none!important}`; `kbd{font-family:var(--mono);font-size:11px;border:1px solid var(--line);border-radius:6px;padding:1px 6px;background:var(--surface);color:var(--muted)}`; `@media (prefers-reduced-motion:reduce){*{transition:none!important;scroll-behavior:auto!important}}`; `html{scroll-behavior:smooth}` only inside `@media (prefers-reduced-motion:no-preference)`.

## 2. Shared markup (`partials.mjs`)

Exports (exact names):

```js
export function esc(text)                          // escapeHtml: & < > " '
export function icon(name, size = 16)              // inline SVG string, aria-hidden="true"
export function siteHeader({ site, active })       // active: 'notes' | 'tags' | 'dev' | null
export function siteFooter({ site })
export function sidebar({ folders, currentSlug = null, drawerOnly = false })
export function searchDialog()
export function tagChip(tag, { count = null, small = false } = {})
export function noteRow(ref)                       // file row used in lists
export function formatDate(iso)                    // '13 Dec 2026' (en-GB, day numeric, month short, year numeric, timeZone 'Asia/Tashkent')
```

Icons (`viewBox="0 0 24 24"`, `fill="none"`, `stroke="currentColor"`, `stroke-width="2"`, `stroke-linecap="round"`, `stroke-linejoin="round"`):
`search` = `<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>`; `menu` = `<path d="M4 7h16M4 12h16M4 17h16"/>`; `close` = `<path d="M6 6l12 12M18 6 6 18"/>`; `folder` = `<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>`; `file` = `<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/>`; `chevron` = `<path d="m9 6 6 6-6 6"/>`; `text` = `<path d="M4 6h16M4 12h16M4 18h10"/>`; `hash` = `<path d="M5 9h14M5 15h14M10 4 8 20M16 4l-2 16"/>`; `copy` = `<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>`.

### Header (every page)

```html
<header class="site-header">
  <div class="container header-inner">
    <button class="menu-btn" type="button" aria-controls="sidebar" aria-expanded="false" aria-label="Open notes menu">ICON menu 22</button>
    <a class="brand" href="/" aria-label="42 DevOps course, home"><span class="brand-mark" aria-hidden="true">42</span><span class="brand-name">42 DevOps course</span></a>
    <button class="search-trigger" type="button" data-search-open aria-label="Search notes">ICON search<span class="search-trigger-text">Search notes…</span><kbd class="search-kbd">⌘K</kbd></button>
    <nav class="top-nav" aria-label="Main">
      <a href="/" [aria-current="page" when active==='notes']>Notes</a>
      <a href="/tags" [aria-current="page" when active==='tags']>Tags</a>
      <a href="/dev" [aria-current="page" when active==='dev']>Dev</a>
    </nav>
  </div>
</header>
```

CSS: `.site-header{position:sticky;top:0;z-index:30;height:var(--header-h);background:rgba(255,255,255,.92);backdrop-filter:saturate(180%) blur(8px);border-bottom:1px solid var(--line)}`; `.container{max-width:var(--max);margin:0 auto;padding:0 var(--gutter)}`; `.header-inner{height:100%;display:flex;align-items:center;gap:20px}`; `.brand{display:flex;align-items:center;gap:10px;color:var(--ink);font-weight:700;font-size:16px;white-space:nowrap}`; `.brand-mark{width:30px;height:30px;border-radius:8px;background:var(--blue);color:#fff;font-size:12px;font-weight:800;display:grid;place-items:center}`; `.search-trigger{flex:1 1 240px;max-width:440px;height:40px;display:flex;align-items:center;gap:8px;padding:0 12px;border:1px solid var(--line);border-radius:10px;background:var(--bg);color:var(--subtle);font-size:14px;cursor:pointer;text-align:left}` hover border `#d5dce8`; `.search-kbd{margin-left:auto}`; `.top-nav{margin-left:auto;display:flex;gap:4px}`; `.top-nav a{padding:8px 12px;border-radius:999px;font-size:14px;font-weight:600;color:var(--muted)}` hover `background:var(--line-2);color:var(--ink)`; `[aria-current=page]{background:var(--blue-soft);color:var(--blue)}`; `.menu-btn{display:none;width:44px;height:44px;margin-left:-10px;border:0;background:none;border-radius:10px;align-items:center;justify-content:center;cursor:pointer;color:var(--ink)}`.

Breakpoints: `@media (max-width:899px)` → `.menu-btn{display:inline-flex}`. `@media (max-width:640px)` → `.header-inner{gap:8px}`, `.top-nav{display:none}`, `.search-trigger{flex:none;width:44px;height:44px;margin-left:auto;padding:0;justify-content:center;border:0;background:none;color:var(--ink)}`, `.search-trigger-text,.search-kbd{display:none}`, `.brand-name{font-size:15px}`.

### Footer (every page except dev)

```html
<footer class="site-footer">
  <div class="container footer-inner">
    <div class="footer-owner">
      <p>Built and maintained by <a href="https://www.muxsinjon.uz" rel="author">Muxsinjon Maxsudovich</a> · Software Engineer, Tashkent, Uzbekistan</p>
      <p class="footer-copy">© {site.year} Muxsinjon Maxsudovich. Notes are written in Uzbek.</p>
    </div>
    <nav class="footer-links" aria-label="Muxsinjon Maxsudovich online">
      <!-- one <a> per site.owner.links, label text; http links get target="_blank" rel="me noopener noreferrer"; mailto gets no target -->
    </nav>
  </div>
</footer>
```

All values come from `site.owner` (no hard-coded strings except the sentence pieces). CSS: `.site-footer{background:var(--surface);border-top:1px solid var(--line);margin-top:auto}`; `.footer-inner{padding-top:20px;padding-bottom:24px;display:flex;flex-wrap:wrap;gap:12px 32px;justify-content:space-between;align-items:center;font-size:13px;color:var(--muted)}`; `.footer-inner p{margin:0}`; `.footer-copy{color:var(--subtle);margin-top:2px}`; `.footer-links{display:flex;flex-wrap:wrap;gap:6px 16px}`; `.footer-links a{color:var(--muted)}` hover blue; owner link `font-weight:600`.

Body shell: `body` children are `<div id="top"></div>`, skip link, header, `<div class="page">…</div>`, footer, drawer backdrop, search dialog. `.page{flex:1}`; `body{min-height:100vh;display:flex;flex-direction:column}`.

### Sidebar

```html
<nav id="sidebar" class="sidebar[ sidebar-drawer-only]" aria-label="Notes">
  <div class="drawer-head"><span>Notes</span><button class="drawer-close" type="button" aria-label="Close notes menu">ICON close 20</button></div>
  <!-- per folder with ≥1 note -->
  <details class="nav-group" [open] id="nav-FOLDERID">
    <summary>ICON chevron 12 <span>FOLDER TITLE</span></summary>
    <a class="nav-link" href="/notes/SLUG" [aria-current="page"]>NOTE TITLE</a>
  </details>
  <div class="drawer-nav"><a href="/">Notes</a><a href="/tags">Tags</a><a href="/dev">Dev</a></div>
</nav>
```

A group is `open` when `collapsed` is false or when it contains `currentSlug`.

CSS (desktop ≥ 900px): `.sidebar{position:sticky;top:var(--header-h);align-self:start;max-height:calc(100vh - var(--header-h));overflow-y:auto;padding:24px 4px 40px 0;font-size:14px;scrollbar-width:thin}`; `.sidebar-drawer-only,.drawer-head,.drawer-nav{display:none}`; `.nav-group{margin-bottom:14px}`; `.nav-group>summary{list-style:none;display:flex;align-items:center;gap:6px;padding:6px 10px;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--subtle);cursor:pointer;border-radius:6px}` (hide `::-webkit-details-marker`); chevron `transition:transform .15s` and `.nav-group[open]>summary svg{transform:rotate(90deg)}`; `.nav-link{display:block;padding:7px 10px;border-radius:8px;color:var(--ink-2);line-height:1.4}` hover `background:var(--line-2)`; `.nav-link[aria-current=page]{background:var(--blue-soft);color:var(--blue);font-weight:600}`.

Drawer (`@media (max-width:899px)`), for `.sidebar` and `.sidebar-drawer-only`: `display:block;position:fixed;top:0;left:0;bottom:0;width:min(320px,86vw);max-height:none;z-index:50;background:var(--surface);padding:8px 12px 24px;box-shadow:0 0 40px rgba(15,23,42,.18);transform:translateX(-100%);transition:transform .2s ease;visibility:hidden`; `.sidebar.is-open{transform:none;visibility:visible}`; `.drawer-head{display:flex;justify-content:space-between;align-items:center;height:52px;padding-left:10px;font-weight:700}`; `.drawer-close{width:44px;height:44px;border:0;background:none;border-radius:10px;display:grid;place-items:center;cursor:pointer;color:var(--muted)}`; `.nav-link{padding:11px 10px}`; `.drawer-nav{display:flex;flex-direction:column;border-top:1px solid var(--line);margin-top:12px;padding-top:8px}` with links `padding:11px 10px;color:var(--ink-2)`. `.drawer-backdrop{position:fixed;inset:0;z-index:45;background:rgba(15,23,42,.38)}`. `body.drawer-open{overflow:hidden}`.

### Search dialog

Exactly the markup in `plans/00-index.md` → "Page DOM used by JavaScript", with `ICON_SEARCH` = `icon('search', 20)`.

### Small pieces

- `tagChip(tag,{count,small})` → `<a class="tag-chip[ tag-chip-sm]" href="TAG.url">#NAME[ <span class="tag-count">COUNT</span>]</a>`. CSS: `.tag-chip{display:inline-flex;align-items:center;gap:6px;font-size:13px;padding:5px 11px;border-radius:999px;background:var(--blue-soft);color:var(--blue);line-height:1.3}` hover `background:var(--blue-mark)`; `.tag-chip-sm{padding:3px 10px}`; `.tag-count{color:var(--subtle)}`; `.chip-row{display:flex;flex-wrap:wrap;gap:8px}`.
- `noteRow(ref)` → `<a class="note-row" href="URL">ICON file<span class="note-row-body"><span class="note-row-title">TITLE</span><span class="note-row-meta">FOLDER · DATE</span></span></a>`. CSS: `.note-row{display:flex;gap:10px;padding:10px 0;border-top:1px solid var(--line-2);color:var(--ink)}` icon `color:var(--subtle);margin-top:3px`; `.note-row-body{display:flex;flex-direction:column;min-width:0}`; `.note-row-meta{font-family:var(--mono);font-size:12px;color:var(--subtle)}`; hover title `color:var(--blue)`.
- `.card{background:var(--surface);border:1px solid var(--line);border-radius:var(--r-lg)}`; `.card-title{margin:0;font-size:17px;line-height:1.3}`; `.card-sub{margin:2px 0 8px;font-size:13px;color:var(--subtle)}`.

## 3. `layout.mjs`

```js
export function layout({ site, assets, folders, page, body, sidebarMode = 'none', currentSlug = null })
// page = { title, description, path, type: 'website'|'article', bodyClass, active, robots: 'index,follow'|'noindex,follow',
//          jsonLd: object, article?: { published, section, tags: string[] } }
// sidebarMode: 'none' (no sidebar markup), 'drawer' (sidebar-drawer-only), 'column' (the page body already contains the sidebar)
```

Output:

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>TITLE</title>
<meta name="description" content="DESC">
<meta name="author" content="Muxsinjon Maxsudovich">
<meta name="creator" content="Muxsinjon Maxsudovich">
<meta name="publisher" content="Muxsinjon Maxsudovich">
<link rel="author" href="https://www.muxsinjon.uz">
<meta name="robots" content="ROBOTS">
<meta name="theme-color" content="#1e6de6">
<meta name="color-scheme" content="light">
[<link rel="canonical" href="SITEURL+PATH"> only when site.url]
<link rel="icon" href="ASSETS.favicon" type="image/svg+xml">
<link rel="stylesheet" href="ASSETS.css">
<script src="ASSETS.js" defer></script>
<meta property="og:site_name" content="42 DevOps course">
<meta property="og:type" content="TYPE">
<meta property="og:title" content="TITLE">
<meta property="og:description" content="DESC">
[<meta property="og:url" content="SITEURL+PATH">]
<meta property="og:image" content="(SITEURL or '')+ASSETS.og">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="42 DevOps course — notes by Muxsinjon Maxsudovich">
<meta property="og:locale" content="en_US">
[article only: article:author = https://www.muxsinjon.uz, article:published_time, article:section, one article:tag per tag]
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="@mxsn_m"><meta name="twitter:creator" content="@mxsn_m">
<meta name="twitter:title" content="TITLE"><meta name="twitter:description" content="DESC">
<meta name="twitter:image" content="(SITEURL or '')+ASSETS.og">
<script type="application/ld+json">JSONLD</script>
</head>
<body class="BODYCLASS">
<div id="top"></div>
<a class="skip-link" href="#main">Skip to content</a>
HEADER
<div class="page">BODY</div>
FOOTER (omitted when bodyClass is page-dev)
[sidebar(drawerOnly) when sidebarMode==='drawer']
<div class="drawer-backdrop" hidden></div>
SEARCH DIALOG
</body>
</html>
```

All attribute values go through `esc()`. JSON-LD: `JSON.stringify(obj).replace(/</g,'\\u003c')`.

JSON-LD objects (`P` = the Person node, reused by `@id`):

```js
P = { '@type':'Person', '@id':'https://www.muxsinjon.uz/#person', name, url: website, jobTitle,
      email: 'mailto:'+email, image: undefined,
      address: { '@type':'PostalAddress', addressLocality:'Tashkent', addressCountry:'UZ' },
      sameAs: [github, telegram, linkedin, x] }
// home:  { '@context':'https://schema.org', '@graph':[ WebSite, P ] }
WebSite = { '@type':'WebSite', name:'42 DevOps course', description, inLanguage:'en', [url: site.url+'/'],
            author:{'@id':P['@id']}, creator:{'@id':P['@id']}, publisher:{'@id':P['@id']}, copyrightHolder:{'@id':P['@id']} }
// note:  { '@context':'https://schema.org', '@graph':[ TechArticle, P, [BreadcrumbList when site.url] ] }
TechArticle = { '@type':'TechArticle', headline:title, description, inLanguage:'uz', datePublished:added,
                author:{'@id'}, publisher:{'@id'}, keywords: tags.join(', ') (omit when none),
                articleSection: folder title, isPartOf:{ '@type':'WebSite', name:'42 DevOps course' },
                [mainEntityOfPage: site.url+path] }
BreadcrumbList items: 1 '42 DevOps course' → site.url+'/', 2 folder title → site.url+'/#folder-ID', 3 title → site.url+path
// other pages: { '@context':'https://schema.org', '@graph':[ { '@type':'WebPage', name:title, description, inLanguage:'en', author:{'@id'} }, P ] }
```

Omit keys whose value is `undefined` (use `JSON.stringify`, which drops them).

## 4. Pages

### Home — `home({ site, assets, folders, latest, tags, stats })`

`page = { title:'42 DevOps course — notes by Muxsinjon Maxsudovich', description: site.description, path:'/', type:'website', bodyClass:'page-home', active:'notes', robots:'index,follow' }`, `sidebarMode:'drawer'`.

```html
<main id="main" class="container home">
  <section class="hero" aria-labelledby="hero-title">
    <p class="hero-eyebrow">COURSE NOTES</p>
    <h1 id="hero-title">42 DevOps course</h1>
    <p class="hero-text">SITE.DESCRIPTION</p>
    <button class="hero-search" type="button" data-search-open>ICON search 18<span>Search file names, content and tags…</span><kbd class="search-kbd">⌘K</kbd></button>
    <p class="hero-stats">N notes · N folders[ · N tags (only when > 0)]</p>
  </section>
  <div class="home-grid">
    <section class="card folders-card" aria-labelledby="folders-title">
      <div class="folders-head"><h2 id="folders-title" class="card-title">Folders</h2><span class="folders-count">N files</span></div>
      <!-- per folder with ≥1 note -->
      <details class="folder" id="folder-ID" [open unless collapsed]>
        <summary class="folder-row">ICON chevron 14 ICON folder 18 <span class="folder-name">TITLE</span><span class="folder-count">N notes|1 note</span></summary>
        <div class="folder-files"><a class="file-row" href="URL">ICON file<span>TITLE</span></a>…</div>
      </details>
    </section>
    <aside class="home-aside">
      <section class="card latest-card"><h2 class="card-title">Latest added</h2><p class="card-sub">The 5 most recently added notes.</p>NOTEROWS</section>
      [<section class="card tags-card"><div class="tags-card-head"><h2 class="card-title">Tags</h2><a href="/tags">All tags →</a></div><div class="chip-row">CHIPS with count</div></section> only when tags.length]
    </aside>
  </div>
</main>
```

CSS: `.home{padding-top:28px;padding-bottom:56px;display:flex;flex-direction:column;gap:24px}`; `.hero{background:var(--hero);color:#fff;border-radius:var(--r-xl);padding:36px 40px;box-shadow:0 14px 36px rgba(30,109,230,.24)}`; `.hero-eyebrow{margin:0;font-family:var(--mono);font-size:12px;letter-spacing:.14em;color:#dbeafe}`; `.hero h1{margin:8px 0 6px;font-size:36px;line-height:1.15}`; `.hero-text{margin:0 0 24px;max-width:640px;color:#dbeafe}`; `.hero-search{display:flex;align-items:center;gap:10px;width:100%;max-width:720px;height:52px;padding:0 16px;border:0;border-radius:12px;background:#fff;color:var(--subtle);font-size:15px;cursor:pointer;text-align:left;box-shadow:0 1px 0 rgba(15,23,42,.04)}`; `.hero-stats{margin:18px 0 0;font-size:13px;color:#dbeafe}`; `.home-grid{display:flex;flex-wrap:wrap;gap:24px;align-items:flex-start}`; `.folders-card{flex:999 1 560px;min-width:0;padding:8px}`; `.home-aside{flex:1 1 320px;min-width:0;display:flex;flex-direction:column;gap:24px}`; `.latest-card,.tags-card{padding:18px 18px 10px}`; `.tags-card{padding-bottom:18px}`; `.tags-card-head{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:12px}` link 13px 600; `.folders-head{display:flex;justify-content:space-between;align-items:baseline;padding:12px 14px 8px}`; `.folders-count{font-family:var(--mono);font-size:12px;color:var(--subtle)}`; `.folder-row{list-style:none;min-height:44px;display:flex;align-items:center;gap:10px;padding:0 14px;border-radius:10px;cursor:pointer;color:var(--ink)}` (hide marker) hover `background:var(--line-2)`; first svg `color:var(--subtle);transition:transform .15s`, `.folder[open]>.folder-row>svg:first-child{transform:rotate(90deg)}`; folder icon `color:var(--blue)`; `.folder-name{font-weight:600}`; `.folder-count{margin-left:auto;font-size:12px;color:var(--subtle)}`; `.folder-files{margin:0 0 6px 38px;padding-left:8px;border-left:1px solid var(--line)}`; `.file-row{min-height:40px;display:flex;align-items:center;gap:10px;padding:0 10px;border-radius:8px;color:var(--ink)}` icon `color:var(--subtle)` hover `background:var(--line-2)`. `@media (max-width:640px){.home{padding-top:16px}.hero{padding:28px 20px;border-radius:var(--r-lg)}.hero h1{font-size:28px}.hero-search .search-kbd{display:none}.folder-files{margin-left:20px}}`.

### Note — `notePage({ site, assets, folders, note })`

`page = { title: NOTE.title+' · 42 DevOps course', description: note.description || NOTE.title+' — notes from the 42 DevOps course by Muxsinjon Maxsudovich.', path: note.url, type:'article', bodyClass:'page-note', active:'notes', robots:'index,follow', article:{ published: note.added, section: note.folder.title, tags: tag names } }`, `sidebarMode:'column'`, `currentSlug: note.slug`.

```html
<div class="container note-layout">
  SIDEBAR(folders, currentSlug)
  <main id="main" class="note-main">
    <nav class="breadcrumb" aria-label="Breadcrumb"><a href="/#folder-FOLDERID">FOLDER TITLE</a><span aria-hidden="true">/</span><span aria-current="page">NOTE TITLE</span></nav>
    <h1 class="note-title">NOTE TITLE</h1>
    <div class="note-meta">[CHIPS small]<span class="note-meta-text">Added DATE · N min read</span></div>
    [<details class="toc-mobile"><summary>On this page ICON chevron 14</summary><ol class="toc-list">TOC</ol></details> when toc non-empty]
    <article class="prose" lang="uz">NOTE.HTML</article>
    <footer class="note-end">
      [<section class="note-end-tags"><h2>Tags</h2><div class="chip-row">CHIPS</div></section>]
      <div class="note-end-links">
        [<section><h2>Related notes <span>N</span></h2><ul class="link-list"><li><a href="URL">TITLE</a> <span class="link-folder">FOLDER</span></li>…</ul></section>]
        [<section><h2>Linked from <span>N</span></h2><ul class="link-list">…</ul></section>]
      </div>
      <nav class="pager" aria-label="Previous and next notes">
        [<a class="pager-prev" href="URL"><span>← Previous</span><strong>TITLE</strong></a> or <span class="pager-spacer"></span>]
        [<a class="pager-next" href="URL"><span>Next →</span><strong>TITLE</strong></a> or <span class="pager-spacer"></span>]
      </nav>
    </footer>
  </main>
  <aside class="toc" aria-label="On this page">
    [<p class="toc-title">On this page</p><ol class="toc-list">TOC</ol> when toc non-empty]
    <div class="toc-actions"><button class="copy-link" type="button">ICON copy 14 Copy link</button><a class="back-top" href="#top">Back to top ↑</a></div>
  </aside>
</div>
```

TOC item: `<li class="toc-l2|toc-l3"><a href="#ID" data-toc-link>TEXT</a></li>` (text escaped).

CSS (layout.css for the grid, note.css for the rest):
- `.note-layout{display:grid;grid-template-columns:260px minmax(0,1fr) 220px;gap:0 48px;align-items:start}`; `@media (max-width:1199px){.note-layout{grid-template-columns:240px minmax(0,1fr)}.toc{display:none}}`; `@media (max-width:899px){.note-layout{display:block}}`.
- `.note-main{min-width:0;max-width:780px;padding:28px 0 64px}`.
- `.toc{position:sticky;top:var(--header-h);max-height:calc(100vh - var(--header-h));overflow-y:auto;padding:28px 0 40px;font-size:14px}`; `.toc-title{margin:0 0 10px;font-weight:700;color:var(--ink)}`; `.toc-list{list-style:none;margin:0;padding:0;border-left:1px solid var(--line)}`; `.toc-list a{display:block;padding:5px 0 5px 14px;margin-left:-1px;border-left:2px solid transparent;color:var(--muted);line-height:1.4}` hover `color:var(--ink)`; `.toc-l3 a{padding-left:28px;font-size:13px}`; `.toc-list a.is-active{color:var(--blue);font-weight:600;border-left-color:var(--blue)}`; `.toc-actions{margin-top:20px;padding-top:16px;border-top:1px solid var(--line);display:flex;flex-direction:column;align-items:flex-start;gap:10px}`; `.copy-link{display:inline-flex;gap:6px;align-items:center;border:0;background:none;padding:0;color:var(--muted);cursor:pointer}`; `.copy-link.is-copied{color:var(--blue)}`; `.back-top{color:var(--muted)}`.
- `.toc-mobile{display:none;margin:20px 0 0;border:1px solid var(--line);border-radius:var(--r)}`; `@media (max-width:1199px){.toc-mobile{display:block}}`; `.toc-mobile>summary{list-style:none;min-height:46px;display:flex;align-items:center;justify-content:space-between;padding:0 14px;font-size:14px;font-weight:600;cursor:pointer}`, chevron rotates 90° when open; `.toc-mobile .toc-list{border-left:0;padding:0 14px 10px}`; `.toc-mobile .toc-list a{padding-left:0;border-left:0}` (`toc-l3` → `padding-left:14px`).
- `.breadcrumb{display:flex;flex-wrap:wrap;gap:6px;font-size:14px;color:var(--subtle)}`, link `color:var(--subtle)` hover blue, current `color:var(--ink)`.
- `.note-title{margin:10px 0 12px;font-size:40px;line-height:1.15;letter-spacing:-.01em;font-weight:700;color:var(--ink)}`; `.note-meta{display:flex;flex-wrap:wrap;align-items:center;gap:8px;font-size:13px;color:var(--subtle)}`; `.note-meta-text{margin-left:4px}`.
- `.note-end{margin-top:48px;padding-top:28px;border-top:1px solid var(--line);display:flex;flex-direction:column;gap:28px}`; `.note-end h2{margin:0 0 10px;font-size:15px;color:var(--muted);font-weight:600}`; `.note-end h2 span{color:var(--subtle);font-weight:400}`; `.note-end-links{display:flex;flex-wrap:wrap;gap:28px}` children `flex:1 1 300px`; `.link-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px;font-size:15px}`; `.link-folder{font-size:12px;color:var(--subtle);margin-left:6px}`; `.pager{display:flex;flex-wrap:wrap;gap:12px}`; `.pager>*{flex:1 1 240px}`; `.pager a{border:1px solid var(--line);border-radius:var(--r);padding:14px 16px;color:var(--ink);display:flex;flex-direction:column;gap:2px}` hover `border-color:var(--blue)`; `.pager a span{font-size:13px;color:var(--subtle)}`; `.pager-next{text-align:right;align-items:flex-end}`.
- `@media (max-width:640px){.note-main{padding-top:18px}.note-title{font-size:30px}}`.

### Prose (Notion style) — in `note.css`

Use the classes from `plans/00-index.md` → "HTML produced by the Markdown converter".

- `.prose{color:var(--n-text);font-size:16px;line-height:1.7;margin-top:24px;overflow-wrap:break-word}`; `.prose>:first-child{margin-top:0}`.
- `.prose p{margin:0 0 12px}`.
- `.prose h2,.prose h3,.prose h4,.prose h5,.prose h6{color:var(--ink);font-weight:700;line-height:1.3;scroll-margin-top:calc(var(--header-h) + 16px)}`; `h2{font-size:26px;margin:40px 0 10px}`; `.md-h1{font-size:30px}`; `h3{font-size:20px;margin:28px 0 8px}`; `h4{font-size:17px;margin:20px 0 6px}`; `h5,h6{font-size:15px;margin:16px 0 4px}`; `@media (max-width:640px){.prose h2{font-size:22px;margin-top:32px}.prose .md-h1{font-size:24px}.prose h3{font-size:18px}}`.
- `.anchor{margin-left:8px;color:var(--subtle);font-weight:400;opacity:0;transition:opacity .15s}`; heading `:hover .anchor`, `.anchor:focus-visible` → `opacity:1`.
- Lists: `.md-list{margin:0 0 12px;padding-left:1.6em}`; `.md-list li{margin:4px 0}`; `.md-list li>p{margin:0 0 6px}`; `.md-list .md-list{margin:4px 0}`; `ul.md-list{list-style:disc}`, `ul.md-list ul.md-list{list-style:circle}`, third level `square`; `ol.md-list{list-style:decimal}`; `li::marker{color:var(--n-text)}`.
- `.md-quote{margin:16px 0;padding:2px 0 2px 16px;border-left:3px solid var(--n-text);font-size:1.0625em}`; `.md-quote>:last-child{margin-bottom:0}`.
- `.md-code{font-family:var(--mono);font-size:85%;background:var(--n-code-bg);color:var(--n-code-ink);border-radius:4px;padding:.2em .4em;overflow-wrap:anywhere}`; inside headings and links keep the same look.
- Code blocks: `.code-block{background:var(--n-block);border-radius:var(--r-sm);margin:12px 0 16px;overflow:hidden}`; `.code-head{display:flex;justify-content:space-between;align-items:center;padding:4px 6px 0 14px;font-size:12px;color:var(--subtle)}`; `.code-copy{border:0;background:none;color:var(--muted);font-size:12px;padding:6px 10px;border-radius:6px;cursor:pointer;min-height:32px}` hover `background:rgba(55,53,47,.08)`; `.code-copy.is-copied{color:var(--blue)}`; `.code-block pre{margin:0;padding:6px 16px 16px;overflow-x:auto;font-family:var(--mono);font-size:14px;line-height:1.65;color:var(--n-text);tab-size:4}`; `.tok-comment{color:var(--tok-comment)}`; `.tok-string{color:var(--tok-string)}`. On phones code font 13px.
- Tables: `.table-wrap{overflow-x:auto;border:1px solid var(--n-line);border-radius:var(--r-sm);margin:12px 0 16px}`; `.md-table{width:100%;border-collapse:collapse;font-size:14px;line-height:1.5}`; `.md-table th,.md-table td{padding:8px 12px;border-bottom:1px solid var(--n-line);border-left:1px solid var(--n-line);vertical-align:top;text-align:left}`; `th:first-child,td:first-child{border-left:0}`; `tbody tr:last-child td{border-bottom:0}`; `.md-table th{background:var(--n-block);font-weight:600;color:var(--ink)}`; `.align-center{text-align:center}`, `.align-right{text-align:right}`; `.md-table .md-code{white-space:nowrap}` (wide tables then scroll inside `.table-wrap`).
- Toggles: `.toggle{margin:4px 0}`; `.toggle>summary{list-style:none;display:flex;align-items:flex-start;gap:8px;padding:4px 6px;margin-left:-6px;border-radius:6px;cursor:pointer;min-height:36px}` (hide marker); `.toggle>summary::before{content:"";flex:none;width:0;height:0;margin-top:.6em;border-top:5px solid transparent;border-bottom:5px solid transparent;border-left:7px solid currentColor;transition:transform .15s}`; `.toggle[open]>summary::before{transform:rotate(90deg)}`; summary hover `background:var(--n-hover)`; `.toggle-body{padding:2px 0 4px 21px}`; `.toggle-body>:last-child{margin-bottom:0}`.
- Links: `.note-link,.ext-link{color:var(--blue);text-decoration:underline;text-decoration-color:rgba(30,109,230,.35);text-underline-offset:2px}` hover `text-decoration-color:var(--blue)`; `.ext-link::after{content:"↗";font-size:.8em;margin-left:2px}`; `.note-link-hidden{color:inherit}`.
- `.prose a.tag{color:var(--blue);background:var(--blue-soft);border-radius:4px;padding:0 4px;text-decoration:none}`.
- `.md-hr{border:0;border-top:1px solid var(--line);margin:24px 0}`; `.prose strong{font-weight:600;color:var(--ink)}`.

### Tags — `tagsIndex()` and `tagPage()`

Both use `sidebarMode:'column'`, `active:'tags'`, `bodyClass:'page-tags'`, layout grid `.container.list-layout` (`display:grid;grid-template-columns:260px minmax(0,1fr);gap:0 48px` ≥ 900px, block below), sidebar with `currentSlug:null`, `<main id="main" class="list-main">` (`max-width:780px;padding:28px 0 64px`).

- Index: `page.title='Tags · 42 DevOps course'`, description `All tags used in the 42 DevOps course notes.`, path `/tags`. Body: `<h1 class="note-title">Tags</h1><p class="list-sub">N tags</p><div class="chip-row">CHIPS (with counts)</div>`. When there are no tags: `<p class="empty">No tags yet.</p>`.
- Tag page: title `#NAME · 42 DevOps course`, description `Notes tagged #NAME in the 42 DevOps course.`, path `/tags/SLUG`. Body: breadcrumb `Tags / #NAME` (Tags links to `/tags`), `<h1 class="note-title">#NAME</h1><p class="list-sub">N notes|1 note</p><div class="note-rows">NOTEROWS</div>`.
- `.list-sub{margin:0 0 20px;color:var(--subtle);font-size:14px}`; `.empty{color:var(--muted)}`.

### Dev — `devPage()`

`page.title='Dev · 42 DevOps course'`, description `Muxsinjon Maxsudovich — dev page.`, path `/dev`, bodyClass `page-dev`, active `dev`, `sidebarMode:'drawer'`, no footer.

```html
<main id="main" class="dev-main"><iframe class="dev-frame" src="SITE.devUrl" title="Muxsinjon Maxsudovich — dev page" loading="eager" referrerpolicy="strict-origin-when-cross-origin" allow="clipboard-write; fullscreen" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms allow-downloads"></iframe></main>
```

CSS: `.page-dev .page{display:flex}`; `.dev-main{flex:1;display:flex}`; `.dev-frame{display:block;width:100%;height:calc(100vh - var(--header-h));height:calc(100dvh - var(--header-h));border:0;background:var(--surface)}`.

### 404 — `notFoundPage()`

title `Page not found · 42 DevOps course`, description `Page not found.`, path `/404`, bodyClass `page-404`, active `null`, robots `noindex,follow`, `sidebarMode:'column'` with the same `.list-layout` grid. Body: `<h1 class="note-title">Page not found</h1><p class="list-sub">The page you are looking for does not exist or is not published.</p><div class="actions"><a class="btn btn-primary" href="/">Go to home</a><button class="btn" type="button" data-search-open>Search notes</button></div>`. CSS: `.actions{display:flex;flex-wrap:wrap;gap:10px}`; `.btn{min-height:44px;display:inline-flex;align-items:center;padding:0 18px;border-radius:10px;border:1px solid var(--line);background:var(--surface);color:var(--ink);font-weight:600;cursor:pointer}`; `.btn-primary{background:var(--blue);border-color:var(--blue);color:#fff}` hover `background:var(--blue-dark);color:#fff`.

## 5. Search dialog CSS (`search.css`)

- `.search{position:fixed;inset:0;z-index:100}`; `.search-backdrop{position:absolute;inset:0;background:rgba(15,23,42,.38)}`; `.search-panel{position:relative;max-width:680px;margin:72px auto 0;background:var(--surface);border-radius:var(--r-lg);box-shadow:var(--shadow-pop);overflow:hidden;display:flex;flex-direction:column;max-height:calc(100vh - 144px)}`; `body.search-open{overflow:hidden}`.
- `.search-bar{display:flex;align-items:center;gap:12px;height:60px;padding:0 16px;border-bottom:1px solid var(--line);color:var(--blue)}`; `#search-input{flex:1;min-width:0;border:0;outline:none;background:none;font-size:18px;color:var(--ink)}`; `#search-input::-webkit-search-cancel-button{display:none}`; `.search-esc{border:1px solid var(--line);border-radius:6px;background:var(--surface);padding:2px 8px;font-size:12px;color:var(--muted);cursor:pointer;min-height:28px}`.
- `.search-filters{display:flex;flex-wrap:wrap;gap:6px;padding:10px 12px;border-bottom:1px solid var(--line)}`; `.search-filters button{min-height:34px;padding:0 12px;border-radius:999px;border:1px solid var(--line);background:var(--surface);color:var(--muted);font-size:13px;font-weight:600;cursor:pointer}`; `[aria-selected=true]{background:var(--blue);border-color:var(--blue);color:#fff}`; `.count{color:var(--subtle);font-weight:500}`; selected `.count{color:#dbeafe}`; empty `.count` shows nothing.
- `.search-results{flex:1;overflow-y:auto;padding:6px 8px 10px;overscroll-behavior:contain}`; `.result-group-title{font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--subtle);padding:12px 10px 4px;margin:0}`; `.result{display:flex;gap:12px;padding:10px;border-radius:10px;color:var(--ink);scroll-margin:8px}`; `.result.is-active,.result:hover{background:var(--blue-soft)}`; `.result-icon{flex:none;margin-top:2px;color:var(--subtle)}`; `.result.is-active .result-icon{color:var(--blue)}`; `.result-body{display:flex;flex-direction:column;min-width:0}`; `.result-title{font-size:15px}`; `.result-meta{font-family:var(--mono);font-size:12px;color:var(--subtle);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}`; `.result-snippet{font-size:14px;color:var(--muted);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}`; `.search mark{background:var(--blue-mark);color:var(--blue-dark);border-radius:3px;padding:0 2px}`; `.result-tags{display:flex;flex-wrap:wrap;gap:8px;padding:4px 10px 8px}`; `.result-tag` = tag-chip look, `.result-tag.is-active{outline:2px solid var(--blue)}`; `.result-empty{padding:28px 16px;text-align:center;color:var(--muted);font-size:14px}`.
- `.search-foot{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;padding:10px 16px;border-top:1px solid var(--line);background:#f8fafc;font-size:12px;color:var(--muted)}`; `.search-foot kbd{margin-right:2px}`; `.search-total{margin-left:auto}`.
- `@media (max-width:640px){.search-panel{margin:0;max-width:none;height:100%;max-height:none;border-radius:0}.search-foot span:not(.search-total){display:none}}`.

## 6. Images

### `favicon.svg` (exact)

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#1e6de6"/><text x="32" y="42" text-anchor="middle" font-family="-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial,sans-serif" font-size="28" font-weight="800" fill="#ffffff">42</text></svg>
```

### `og.html` and `og.png`

`og.html`: a standalone 1200×630 page (its own `<style>` block is allowed: this file is never deployed). Body margin 0, size 1200×630, `background:linear-gradient(135deg,#0f2f66,#1e6de6)`, padding 80px, white system font. Content top to bottom: eyebrow `COURSE NOTES` (mono 22px, letter-spacing .14em, #dbeafe); title `42 DevOps course` (88px, 800, line-height 1.05, margin-top 20px); subtitle `Linux · Shell · Processes · systemd · Networking · nginx` (32px, #dbeafe, margin-top 24px); bottom-left, absolutely positioned 80px from left and bottom: `by Muxsinjon Maxsudovich · muxsinjon.uz` (28px, #dbeafe); top-right, 80px from top and right: a 96px rounded square (radius 22px, white 15% background, 2px white 40% border) with `42` (40px, 800).

Render `og.png` with headless Chrome:

```bash
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
"$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 \
  --window-size=1200,630 --screenshot="$PWD/src/assets/img/og.png" "file://$PWD/src/assets/img/og.html"
```

If that binary does not exist, try in order: `/Applications/Chromium.app/Contents/MacOS/Chromium`, `/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge`, `google-chrome`, `chromium`. If none exists, write a Node script in `$TMPDIR` that creates a 1200×630 PNG with `zlib.deflateSync` (RGB, filter 0 per row, CRC32 computed in the script) filled with a diagonal gradient from `#0f2f66` (top-left) to `#1e6de6` (bottom-right), save it as `src/assets/img/og.png`, and note in the commit message body `og.png has no text: no headless browser was available`.

Verify: `file src/assets/img/og.png` reports `1200 x 630`.

## 7. Check your work (no build yet)

Write a throwaway script in `$TMPDIR` (not in the repo) that imports every template, calls it with fixture data shaped exactly like `plans/00-index.md` → "Data passed to templates" (2 folders, 3 notes, one note `html` containing a heading, a list, a code block, a table, a toggle and a quote; 2 tags), writes the pages and the concatenated CSS to `$TMPDIR/site-preview/`, and point the pages at `/assets/site.css` (copy the CSS there). Serve that folder with `python3 -m http.server 4399` run from inside it, open it in a browser at 1440px and 390px width, and compare with the design described above. Then delete the throwaway files.

Also run, for each generated page: no `style="` attribute (`grep -c 'style="'` → 0) and no `<script>` other than the `src=` one and the `ld+json` one.

## Commits

1. `Add design tokens and base styles` — `tokens.css`
2. `Add header, footer, sidebar and page layout styles` — `layout.css`
3. `Add Notion-style note content styles` — `note.css`
4. `Add search dialog styles` — `search.css`
5. `Add shared template partials` — `partials.mjs`
6. `Add HTML document layout with SEO metadata` — `layout.mjs`
7. `Add home page template` — `home.mjs`
8. `Add note page template` — `note.mjs`
9. `Add tags, dev and not-found templates` — `tags.mjs`, `dev.mjs`, `not-found.mjs`
10. `Add favicon and social image` — `favicon.svg`, `og.html`, `og.png`

Then `git pull --rebase origin main-draft && git push origin main-draft`.

## Done when

- Every template module imports without error: `node --input-type=module -e "for (const f of ['partials','layout','home','note','tags','dev','not-found']) await import('./src/templates/'+f+'.mjs')"` exits 0.
- The fixture render in step 7 produces 6 pages, none with `style="`.
- `og.png` is 1200×630; `favicon.svg` is valid XML.
