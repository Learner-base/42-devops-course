# Plan 05 — Build script

Read `plans/00-index.md` first. Plans 02, 03 and 04 must be finished (pull `main-draft` first). This plan writes `scripts/build.mjs`, which turns the published notes into the static site in `dist/`, and `tests/build.test.mjs`.

## Files

| File | Purpose |
| --- | --- |
| `scripts/build.mjs` | the build (ES module, Node built-ins only: `fs`, `path`, `crypto`, `url`) |
| `tests/build.test.mjs` | tests with `node:test` |

## Exports and CLI

```js
export function loadPublishList(root)                 // reads root/publish.json -> object (throws on invalid JSON)
export function validatePublishList(list, root)       // -> string[] errors (empty when valid)
export async function build({ root, outDir, siteUrl }) // -> { notes, tags, folders, warnings, files }
```

- `root`: folder that holds `publish.json`, `notes/` and `src/site.json`. Default `process.cwd()`.
- `outDir`: output folder. Default `path.join(root, 'dist')`. Absolute or relative to `root`.
- `siteUrl`: default = `process.env.SITE_URL`, else `'https://' + process.env.VERCEL_PROJECT_PRODUCTION_URL` when that variable is set, else `''`. Strip a trailing `/`.
- Templates (`src/templates/*.mjs`), CSS, JS and images are always taken from the repo that contains `build.mjs` (resolve with `new URL('../src/…', import.meta.url)`), not from `root`. This lets tests build a fixture folder with the real templates.
- `files`: sorted list of every path written, relative to `outDir`.
- CLI: when run directly (`node scripts/build.mjs`), call `build()`, print `Built N notes, M tags → dist/ (T ms)`, then each warning on its own line prefixed `warning: `. Exit code 1 (and print `error: …` lines) when validation fails or anything throws; nothing is left half-written in that case (build into `outDir + '.tmp'`, then replace `outDir` by renaming at the end).

## Validation (`validatePublishList`)

Errors (each a readable English sentence naming the folder or path):

- root is not an object, or `folders` is not an array;
- a folder without a valid `id` (`^[a-z0-9-]+$`), duplicate folder ids, empty `title`, `collapsed` not boolean, `files` not an array;
- a file entry whose `path` does not start with `notes/`, does not end with `.md`, contains `..` or `\`, does not exist, or appears twice;
- `added` missing or not parseable by `Date.parse`.

## Build steps

1. **Load:** `publish.json` (validate; stop on errors), `src/site.json` from `root`. Build `site` exactly as in the contract (`year` = current year in `Asia/Tashkent`, `url` = siteUrl).
2. **Collect notes** in publish order: for each folder (skip folders with no files) and each file: `sourcePath`, `fileName`, `slug` (contract rule), `folder {id, title}`, `added`, `addedLabel` (`formatDate` from `src/templates/partials.mjs`), `url = '/notes/' + slug`. Two files with the same slug → error.
3. **First pass (titles):** read each file as UTF-8, `parseFrontmatter`, then `renderMarkdown(body, { resolveLink: () => null, titleToSlug: new Map(), currentSlug: slug, tagUrl: () => '#' })` only to read `title`. Title fallback: the slug. Build `titleToSlug` (title → slug; if two notes share a title, keep the first and add a warning).
4. **Second pass (render):** `renderMarkdown(body, options)` with:
   - `resolveLink(href)`:
     - return `null` when `href` has a URL scheme (`/^[a-z][a-z0-9+.-]*:/i`), starts with `//`, or starts with `#`;
     - split off `#hash`; `decodeURIComponent` the path (on failure use it raw); strip a leading `./`; if it starts with `/`, resolve from `root`, otherwise from the note's folder; normalise with `path.posix`;
     - if the resolved path is a published note → `{ url: '/notes/' + slug + (hash ? '#' + hash : ''), slug }`;
     - otherwise → `{ hidden: true }` and add a warning: `NOTE_PATH: link "HREF" points to an unpublished or missing file` (say "missing" when the file does not exist).
   - `titleToSlug`, `currentSlug: slug`, `tagUrl: name => '/tags/' + encodeURIComponent(tagSlug(name))`.
5. **Tags:** note tags = frontmatter tags ∪ inline tags, lowercased, unique, sorted by name. Each tag `{ name, slug: tagSlug(name), url }`. Global tags: one entry per slug (`count` = number of notes, `notes` in publish order). Two different names with the same slug merge into the first name seen.
6. **Graph:**
   - `outgoing` from step 4, published slugs only, without the note itself.
   - `backlinks` = notes whose `outgoing` contains this slug, publish order.
   - `related` = outgoing targets in order, then notes sharing ≥ 1 tag sorted by number of shared tags desc then publish order; unique; never the note itself; max 8.
   - `prev` / `next` = neighbours in the flattened publish order (across folders); `null` at the ends.
7. **Other note fields:** `toc = headings`, `description`, `readingMinutes = max(1, ceil(wordCount / 200))`.
8. **Home data:** `latest` = 5 notes sorted by `added` desc, ties broken by later publish position first. `tags` for home = by `count` desc, then name, max 12. `stats = { notes, folders (non-empty folders), tags }`.
9. **Assets:**
   - CSS = contents of `tokens.css`, `layout.css`, `note.css`, `search.css` joined with `\n`. JS = `nav.js`, `note.js`, `search.js` joined with `\n;\n`.
   - Hash = first 8 hex chars of SHA-256 of the content. Write `assets/site.HASH.css` and `assets/site.HASH.js`.
   - Copy `favicon.svg` and `og.png` to `assets/`. Never copy `og.html`.
   - `assets = { css, js, favicon: '/assets/favicon.svg', og: '/assets/og.png' }`.
10. **Pages:** write with the template functions from plan 03:
    - `index.html` ← `home(...)`
    - `notes/SLUG.html` ← `notePage(...)` for every note
    - `tags.html` ← `tagsIndex(...)` (tags sorted by name)
    - `tags/SLUG.html` ← `tagPage(...)` for every tag
    - `dev.html` ← `devPage(...)`
    - `404.html` ← `notFoundPage(...)`
11. **Search index:** `search-index.json` exactly as in the contract (`v: 1`, notes in publish order, `sec` from `sections`), written with `JSON.stringify` (no spaces).
12. **robots.txt:** `User-agent: *\nAllow: /\n` plus `\nSitemap: SITEURL/sitemap.xml\n` when `site.url` is set.
13. **sitemap.xml** (only when `site.url` is set): `<?xml version="1.0" encoding="UTF-8"?>` + `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">` with `<url><loc>…</loc>[<lastmod>YYYY-MM-DD</lastmod>]</url>` for `/` (lastmod = newest `added`), every note (lastmod = its `added` date), `/tags`, every tag page. Not `/dev`, not `/404`. Escape `&` in URLs.
14. **Safety checks before the final rename** (throw if any fails):
    - no file in the output ends with `.md`;
    - the output contains exactly: `index.html`, `404.html`, `tags.html`, `dev.html`, `notes/*.html` (one per published note), `tags/*.html`, `assets/*`, `search-index.json`, `robots.txt`, and `sitemap.xml` when a site URL is set — nothing else;
    - no HTML file contains `style="`.

## Tests (`tests/build.test.mjs`)

Use `node:test`, `node:assert/strict`, `fs.mkdtempSync(path.join(os.tmpdir(), 'devops-site-'))` for fixtures, and remove temp folders in `after()`.

1. **Fixture site:** create a temp root with `src/site.json` (copy of the real one), `notes/a.md`, `notes/b.md`, `notes/secret.md` and a `publish.json` listing only `a` and `b` in one folder.
   - `a.md`: frontmatter `tags: [linux, shell]`, title `# A note`, a link `[to b](b.md)`, a link `[to secret](secret.md)`, `**B note**`, an inline `#systemd` tag.
   - `b.md`: `# B note`, frontmatter `tags: [linux]`.
   - `secret.md`: `# Secret` and the text `SECRET-MARKER-7f3a`.
   Assertions after `build({ root, outDir: tmpOut, siteUrl: '' })`:
   - `notes/a.html` and `notes/b.html` exist; `notes/secret.html` does not;
   - no file in the output contains `SECRET-MARKER-7f3a` (read every file);
   - `a.html` contains `href="/notes/b"` and `class="note-link-hidden"`;
   - `tags/linux.html`, `tags/shell.html`, `tags/systemd.html` exist; `tags.html` lists 3 tags;
   - `b.html` lists `A note` under "Linked from";
   - `search-index.json` has 2 notes;
   - no `sitemap.xml`; `robots.txt` has no `Sitemap:` line;
   - the CSS and JS paths referenced in `index.html` exist in the output;
   - no `.md` file and no `style="` in the output.
2. **Site URL:** same fixture with `siteUrl: 'https://example.test'` → `sitemap.xml` exists with 2 note URLs, `robots.txt` has the Sitemap line, `a.html` has `<link rel="canonical" href="https://example.test/notes/a">`.
3. **Validation:** missing file, duplicate path, path outside `notes/`, bad folder id → `validatePublishList` returns errors; `build` rejects.
4. **Real repo:** `build({ root: repoRoot, outDir: tmpOut })` succeeds, writes 20 note pages, `notes/08-systemd-va-service-fayllar.html` contains `<h1 class="note-title">08 · Systemd va service fayllar</h1>`, and no output file contains the text of `README.md`'s only line as a page (there is no `README.html`).

## Commits

1. `Add publish list loading and validation to build` — `scripts/build.mjs`
2. `Render published notes with links, tags and backlinks` — `scripts/build.mjs`
3. `Write pages, hashed assets and search index` — `scripts/build.mjs`
4. `Add sitemap, robots and output safety checks` — `scripts/build.mjs`
5. `Add build tests` — `tests/build.test.mjs`

Then `git pull --rebase origin main-draft && git push origin main-draft`.

## Done when

- `node scripts/build.mjs` prints `Built 20 notes, 0 tags → dist/ …` (0 tags while the notes have none) and exits 0.
- `node --test tests/` passes (markdown and build tests).
- `ls dist` shows only the allowed entries; `find dist -name '*.md'` prints nothing.
- `git status --porcelain` shows nothing under `dist/` (it is git-ignored) and nothing under `notes/`.
