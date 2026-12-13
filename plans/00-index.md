# Implementation plans — 42 DevOps course site

This folder holds every plan needed to build the site. Each plan is complete: an agent executes it without asking questions. When a plan and this index disagree, this index wins.

## The product

A static website that publishes the owner's Markdown notes (Uzbek) like wiki.42.uz, styled with the colors of the owner's earlier app (evlt.vercel.app), rendered like Notion.

- Owner and developer: **Muxsinjon Maxsudovich** (details in "Owner data" below).
- Site name in the header: **42 DevOps course**.
- Light mode only. Container max width **1520px**. Minimal, no distractions, focused on learning.
- UI language: English. Note text: shown exactly as written in the files (Uzbek). The build never changes a note file.
- No framework, no library, no npm dependency. Node.js ≥ 20 built-ins only, plain HTML, CSS, JavaScript.
- Only files listed in `publish.json` appear on the site. Nothing else is copied to `dist/`.
- Works on phones (from 360px wide).
- The owner deploys to Vercel themselves. Never run `vercel` commands or create a Vercel project.

## Execution order

| Plan | Title | Starts after | Can run in parallel with |
| --- | --- | --- | --- |
| 01 | Repo setup | — | — |
| 02 | Markdown converter | 01 | 03, 04 |
| 03 | Templates, CSS and static assets | 01 | 02, 04 |
| 04 | Browser JavaScript | 01 | 02, 03 |
| 05 | Build script | 02, 03, 04 | — |
| 06 | Dev tools, checks and Vercel config | 05 | — |
| 07 | Claude Code setup | 06 | — |
| 08 | Final testing | 07 | — |
| 09 | Cleanup | 08 | — |

Plan 07 comes late on purpose: its hooks ask the owner before new files are created, which would interrupt plans 02–06.

## Rules for every agent

1. **Branch:** work only on `main-draft`. Run `git checkout main-draft && git pull --ff-only origin main-draft` before starting. Never commit to `main`, never push `main`, never merge into `main`.
2. **Commits:** small and focused, one logical change per commit (for example: one file, or one feature across two files). A plan lists its commits; follow that list. Message: imperative, English, ≤ 72 characters, no trailing period, no prefix tags. **Never add any AI attribution**: no `Co-Authored-By` or other trailers, no "Generated with" lines.
3. **Push:** after the last commit of the plan, run `git pull --rebase origin main-draft` then `git push origin main-draft`. Never force-push. Never rewrite pushed history.
4. **Notes are read-only.** Never create, edit, move, rename or delete anything under `notes/` (plan 01 is the only exception: it moves the notes there once, with the owner's approval). Never edit `README.md`.
5. **Files:** the owner approved creating exactly the files each plan lists. Create no other file or folder in the repo. Temporary files go to the system temp dir (`os.tmpdir()` or `$TMPDIR`), never into the repo.
6. **No dependencies:** no `npm install`, no `node_modules`, no CDN links, no web fonts, no external requests from the site except the `/dev` iframe.
7. **Comments in code:** only when truly necessary.
8. **No inline `style=""` attributes and no inline `<script>` code** in generated HTML (the CSP in plan 06 forbids them). The only inline script allowed is `<script type="application/ld+json">` (data, not code).
9. Parallel agents share one working folder: touch only the files your plan lists; `git add` only those paths (never `git add -A` or `git add .`).
10. Before finishing, run the checks your plan's "Done when" section lists and make sure they pass.

## Final repository layout

```text
42-devops-course/
├── notes/                         the notes (moved here by plan 01)
├── publish.json                   what is shown on the site (plan 01)
├── package.json                   scripts only, no dependencies (plan 06)
├── vercel.json                    build + headers (plan 06)
├── .gitignore                     (plan 01)
├── README.md                      unchanged, never published
├── CLAUDE.md                      (plan 07)
├── src/
│   ├── site.json                  site + owner metadata (plan 01)
│   ├── templates/                 (plan 03)
│   │   ├── partials.mjs           escapeHtml, icons, header, footer, sidebar, search dialog
│   │   ├── layout.mjs
│   │   ├── home.mjs
│   │   ├── note.mjs
│   │   ├── tags.mjs
│   │   ├── dev.mjs
│   │   └── not-found.mjs
│   └── assets/
│       ├── css/  tokens.css  layout.css  note.css  search.css     (plan 03)
│       ├── js/   nav.js  note.js  search.js                        (plan 04)
│       └── img/  favicon.svg  og.png  og.html                      (plan 03)
├── scripts/
│   ├── markdown.mjs               (plan 02)
│   ├── build.mjs                  (plan 05)
│   ├── check.mjs                  (plan 06)
│   └── serve.mjs                  (plan 06)
├── tests/
│   ├── markdown.test.mjs          (plan 02)
│   └── build.test.mjs             (plan 05)
├── .claude/                       (plan 07)
└── dist/                          build output, git-ignored
```

## Owner data

Use exactly these values (source: muxsinjon.uz). They live in `src/site.json` (plan 01).

| Key | Value |
| --- | --- |
| Name | Muxsinjon Maxsudovich |
| Handle | @muxsinjon |
| Job title | Software Engineer |
| Location | Tashkent, Uzbekistan |
| Website | https://www.muxsinjon.uz |
| Email | mxsnjon@gmail.com |
| GitHub | https://github.com/muxsin |
| Telegram | https://t.me/muxsinjohn |
| LinkedIn | https://www.linkedin.com/in/muxsinjon/ |
| X | https://x.com/mxsn_m (handle `@mxsn_m`) |
| Dev page source | https://www.muxsinjon.uz/dev |

## Shared contract

Plans 02–06 build against this contract. Do not change names, shapes or classes.

### URLs and output files

| URL | File in `dist/` | Made by |
| --- | --- | --- |
| `/` | `index.html` | `home()` |
| `/notes/<slug>` | `notes/<slug>.html` | `notePage()` |
| `/tags` | `tags.html` | `tagsIndex()` |
| `/tags/<tagSlug>` | `tags/<tagSlug>.html` | `tagPage()` |
| `/dev` | `dev.html` | `devPage()` |
| (any missing URL) | `404.html` | `notFoundPage()` |
| `/search-index.json` | `search-index.json` | build |
| `/sitemap.xml` | `sitemap.xml` (only when a site URL is known) | build |
| `/robots.txt` | `robots.txt` | build |
| `/assets/site.<hash>.css` | concatenated CSS | build |
| `/assets/site.<hash>.js` | concatenated JS | build |
| `/assets/favicon.svg`, `/assets/og.png` | copied as-is | build |

Vercel `cleanUrls` serves `notes/<slug>.html` at `/notes/<slug>`. All internal links use the clean form, without `.html` and without a trailing slash.

- **Note slug:** the file name without `.md`. If it does not match `^[a-z0-9-]+$`, lowercase it, replace every run of other characters with `-`, trim `-`. (All current notes already match.)
- **Tag name:** the tag text without `#`, lowercased, trimmed. **Tag slug:** tag name with every run of characters outside `[\p{L}\p{N}_-]` replaced by `-`, trimmed of `-`. Tag URL: `/tags/<tagSlug>` (the slug is percent-encoded with `encodeURIComponent` inside `href`; the output file name uses the raw slug).
- **Heading id:** heading plain text → lowercase → remove `'`, `’`, `ʻ`, `‘`, `` ` `` → replace every run of characters outside `[\p{L}\p{N}]` with `-` → trim `-` → if empty use `section`. Duplicates in one note get `-2`, `-3`, … in order of appearance.

### Data passed to templates (built by plan 05)

```js
site = {
  name: '42 DevOps course',
  description: string,            // from src/site.json
  url: string,                    // absolute origin without trailing slash, or '' when unknown
  lang: 'en', contentLang: 'uz',
  year: number,                   // build year
  owner: { name, handle, jobTitle, location, website, email,
           links: [{ label, url }] }  // order: Website, GitHub, Telegram, LinkedIn, X, Email(mailto:)
  devUrl: 'https://www.muxsinjon.uz/dev'
}
assets = { css: '/assets/site.<hash>.css', js: '/assets/site.<hash>.js',
           favicon: '/assets/favicon.svg', og: '/assets/og.png' }
noteRef = { slug, title, url, folderTitle, added, addedLabel }   // addedLabel e.g. '13 Dec 2026'
folders = [{ id, title, collapsed: boolean, notes: [noteRef] }]   // publish.json order
note = {
  ...noteRef,
  fileName,                       // e.g. '08-systemd-va-service-fayllar.md'
  folder: { id, title },
  tags: [{ name, slug, url }],    // sorted by name
  html,                           // rendered body, without the title heading
  toc: [{ id, text, level }],     // level 2 or 3
  description,                    // ≤ 155 chars
  readingMinutes,                 // ceil(words / 200), min 1
  related: [noteRef],             // max 8
  backlinks: [noteRef],
  prev: noteRef | null, next: noteRef | null
}
tag = { name, slug, url, count, notes: [noteRef] }   // notes in publish order
```

### Template function signatures (plan 03)

All return a complete HTML document string starting with `<!doctype html>`.

```js
// src/templates/home.mjs
export function home({ site, assets, folders, latest, tags, stats })
//   latest: noteRef[] (max 5), tags: tag[] (max 12, by count desc then name),
//   stats: { notes, folders, tags }
// src/templates/note.mjs
export function notePage({ site, assets, folders, note })
// src/templates/tags.mjs
export function tagsIndex({ site, assets, folders, tags })   // all tags, by name
export function tagPage({ site, assets, folders, tag })
// src/templates/dev.mjs
export function devPage({ site, assets, folders })
// src/templates/not-found.mjs
export function notFoundPage({ site, assets, folders })
```

### Markdown API (plan 02)

```js
// scripts/markdown.mjs
export function parseFrontmatter(source) -> { tags: string[], body: string }
export function renderMarkdown(body, options) -> {
  title,          // text of the first level-1 heading, or null
  html,           // body HTML without that first level-1 heading
  headings,       // [{ level: 2|3, id, text }]  (TOC entries)
  sections,       // [{ id, heading, text }]  plain text per section, for search
  outgoing,       // slugs of published notes this note links to, in order, unique
  inlineTags,     // tag names found as #tags in the text, unique, in order
  description,    // plain text of the first paragraph or blockquote, ≤ 155 chars
  wordCount
}
options = {
  resolveLink(href) -> { url, slug } | { hidden: true } | null,
  //   url/slug: published note; hidden: an existing but unpublished or missing .md file;
  //   null: not a note link (render as normal link)
  titleToSlug: Map<string, string>,   // published note title -> slug
  currentSlug: string,                // slug of the note being rendered
  tagUrl(name) -> string
}
export function slugifyHeading(text, usedIds: Set<string>) -> string
export function tagSlug(name) -> string
export function escapeHtml(text) -> string
```

### HTML produced by the Markdown converter

| Markdown | HTML |
| --- | --- |
| `## Text` | `<h2 id="ID" class="md-h">Text<a class="anchor" href="#ID" aria-label="Link to this section">#</a></h2>` |
| `### Text` | same with `h3`; `####`–`######` → `h4`–`h6` with id, no TOC entry |
| a level-1 heading after the title | `<h2 id="ID" class="md-h md-h1">…</h2>` and a TOC entry with level 2 |
| paragraph | `<p>…</p>`, single newlines inside become `<br>` |
| `> …` | `<blockquote class="md-quote">…</blockquote>` (content parsed as blocks) |
| `- item` / `* item` / `+ item` | `<ul class="md-list"><li>…</li></ul>` |
| `3. item` | `<ol class="md-list" start="3">` (omit `start` when it is 1) |
| fenced code | `<div class="code-block"><div class="code-head"><span class="code-lang">LANG</span><button type="button" class="code-copy" aria-label="Copy code">Copy</button></div><pre><code class="language-LANG">…</code></pre></div>` |
| table | `<div class="table-wrap"><table class="md-table"><thead>…</thead><tbody>…</tbody></table></div>`; alignment classes `align-left`, `align-center`, `align-right` on `th`/`td` |
| `<details><summary>S</summary>…</details>` | `<details class="toggle"><summary>S</summary><div class="toggle-body">…</div></details>` |
| `` `code` `` | `<code class="md-code">code</code>` |
| link to a published note | `<a class="note-link" href="/notes/SLUG#hash">…</a>` |
| link to an unpublished or missing note | `<span class="note-link-hidden">…</span>` |
| other link | `<a class="ext-link" href="URL" target="_blank" rel="noopener noreferrer">…</a>`; links starting with `#` → `<a href="#…">` without target |
| `**Exact published note title**` | `<a class="note-link" href="/notes/SLUG"><strong>…</strong></a>` |
| `#tag` in text | `<a class="tag" href="TAGURL">#tag</a>` |
| `---` line | `<hr class="md-hr">` |
| bash comments / strings in code | `<span class="tok-comment">…</span>`, `<span class="tok-string">…</span>` |

### Page DOM used by JavaScript (plans 03 and 04)

- `<body class="page-home|page-note|page-tags|page-dev|page-404">`.
- Header: `<header class="site-header">` containing, in order: `<button class="menu-btn" type="button" aria-controls="sidebar" aria-expanded="false" aria-label="Open notes menu">` (present on every page; CSS shows it only below 900px), `<a class="brand" href="/">`, `<button class="search-trigger" type="button" data-search-open aria-label="Search notes">`, `<nav class="top-nav" aria-label="Main">`.
- Sidebar: `<nav id="sidebar" class="sidebar" aria-label="Notes">` on note, tag and 404 pages; on home and dev pages it exists only as the mobile drawer (class `sidebar sidebar-drawer-only`). Backdrop: `<div class="drawer-backdrop" hidden></div>`.
- TOC (desktop): `<nav class="toc" aria-label="On this page">` with `<ol class="toc-list">` of `<li class="toc-l2|toc-l3"><a href="#ID" data-toc-link>Text</a></li>`. TOC (narrow): `<details class="toc-mobile">` with the same list.
- `<button class="copy-link" type="button">Copy link</button>`, `<a class="back-top" href="#top">Back to top ↑</a>`; `<div id="top">` is the first element inside `<body>`.
- Every element with `data-search-open` opens the search dialog.
- Search dialog (static markup in every page, written by `partials.mjs`):

```html
<div class="search" id="search" role="dialog" aria-modal="true" aria-labelledby="search-label" hidden>
  <div class="search-backdrop" data-search-close></div>
  <div class="search-panel">
    <div class="search-bar">
      ICON_SEARCH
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
</div>
```

- Results created by JS (plan 04) use: `.result-group`, `.result-group-title`, `a.result` (with `.result-icon`, `.result-body`, `.result-title`, `.result-meta`, `.result-snippet`), `a.result-tag`, `.result-empty`, `mark`, `.is-active`.

### Search index (`/search-index.json`)

```json
{ "v": 1,
  "notes": [
    { "s": "slug", "t": "Title", "f": "file-name.md", "d": "Folder title", "u": "/notes/slug",
      "tags": ["linux"],
      "sec": [ { "id": "", "h": "", "x": "text before the first heading" },
               { "id": "tushunchalar", "h": "Tushunchalar", "x": "plain text…" } ] }
  ] }
```

## Order of plans in this folder

01-repo-setup · 02-markdown-converter · 03-templates-and-css · 04-browser-js · 05-build-script · 06-dev-tools-and-vercel · 07-claude-code-setup · 08-final-testing · 09-cleanup
