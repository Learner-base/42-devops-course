# Plan 08 — Final testing

Read `plans/00-index.md` first. Plans 01–07 must be finished (pull `main-draft`). This plan tests the whole site end to end, fixes what is broken, and records nothing in the repo except the fixes.

The hooks from plan 07 are active now: creating files or touching `notes/` / `publish.json` triggers a permission prompt for the owner. This plan creates no new files in the repo and never touches `notes/` or `publish.json`. Fixes go only into existing files under `scripts/`, `src/`, `tests/`, `vercel.json`, `.claude/`.

## 1. Automated checks

```bash
git checkout main-draft && git pull --ff-only origin main-draft
npm test
npm run build
npm run check
git status --porcelain     # must be empty: build output is ignored, nothing else changed
```

All must pass. Fix any failure in the responsible file, re-run, and commit the fix (see Commits).

## 2. Start the preview

Start `node scripts/serve.mjs --watch --port 4321` (in the desktop app: the `site` configuration in `.claude/launch.json`). Use a browser tool to open `http://127.0.0.1:4321`. Test every viewport below: **1440×900**, **1024×768**, **768×1024**, **390×844**, **360×740**.

## 3. Checklist

Mark each item pass/fail. Every fail must be fixed before this plan is done.

### Home `/`
- [ ] Header: brand "42 DevOps course", search box with `⌘K` (`Ctrl K` on non-Mac), Notes (active) · Tags · Dev. At 390px: menu button, brand, search icon; nav links hidden.
- [ ] Hero with blue gradient, "COURSE NOTES", title, description, big search button, stats `20 notes · 5 folders` (no tags part while there are no tags).
- [ ] Folders card: Start here, Linux basics (5), Processes and systemd (3), Network and server (2), Archive (9, collapsed). Folders open/close. Every file row opens its note.
- [ ] Latest added: 5 rows. Tags card hidden (no tags yet).
- [ ] Footer: "Built and maintained by Muxsinjon Maxsudovich · Software Engineer, Tashkent, Uzbekistan", © year, links muxsinjon.uz, GitHub, Telegram, LinkedIn, X, Email — each correct.
- [ ] Page content never wider than 1520px (at 1920px wide window it is centred).

### Note page — test `/notes/08-systemd-va-service-fayllar`, `/notes/06-protsesslar-va-signallar`, `/notes/03-fayl-mazmuni-pipe-va-redirection`, `/notes/arxiv-linux`, `/notes/00-index`
- [ ] Three columns at 1440: sidebar (current note highlighted, its group open, Archive collapsed unless current), note, "On this page".
- [ ] Breadcrumb `Folder / Title`, title, meta `Added 13 Dec 2026 · N min read`.
- [ ] Text is exactly the file's text (spot-check 5 paragraphs, 2 tables, 2 code blocks against the source). Uzbek apostrophes and symbols (`·`, `→`, `≠`) show correctly.
- [ ] Quote at the top (`Nega kerak`) shows with a left bar.
- [ ] Tables: header row shaded, borders, inline code red; `\|` shows as `|` (03: the `a | b` row); wide tables scroll sideways at 390px without widening the page.
- [ ] Code blocks: grey background, language label, Copy works and shows "Copied"; bash comments grey; `#` lines inside code are not headings.
- [ ] Mashq: each `Yechim` toggle is inside its numbered item, opens and closes, contains its code block; numbering continues 1, 2, 3 … (06 and 07).
- [ ] Recall toggles work; summaries with inline code render the code.
- [ ] `<defunct>` (06) and `Salom, <ism>!` (07) show literally.
- [ ] Bold references like **06 · Protsesslar va signallar** are links to that note; Manbalar links to archive notes work; external links open in a new tab with ↗.
- [ ] Second `#` heading in `arxiv-linux` shows as a large section heading and appears in "On this page".
- [ ] "On this page": all `##`/`###` headings; clicking scrolls with the heading visible below the sticky header; the active item follows scrolling. Copy link copies the URL without `#`. Back to top works.
- [ ] Bottom: Related notes, Linked from (e.g. 08 is linked from notes that reference it), Previous/Next follow the publish order across folders (00-index has no Previous; arxiv-2-jonli-dars has no Next).
- [ ] 1024px: two columns, "On this page" box above the note. 390px and 360px: one column, menu button opens the drawer (focus moves into it, Esc / backdrop / × close it, Tab stays inside), no horizontal page scroll.

### Search
- [ ] `⌘K`/`Ctrl K` and `/` open it; Esc and the backdrop close it; focus returns to where it was.
- [ ] Query `linux`: All shows Files, Content (and Tags when tags exist) with counts; Files tab only file results (titles/file names containing "linux"); Content tab only section results with highlighted snippets; Tags tab shows "No results…" with "Search everywhere".
- [ ] Tab / Shift+Tab in the input switch filters; ↑/↓ move; Enter opens; content results open at the right section (inside a closed toggle → toggle opens).
- [ ] Symbols: `2>&1`, `$?`, `-rf`, `/etc`, `|` each find the notes that contain them.
- [ ] Apostrophes: `ko'p`, `koʻp` and `ko’p` give the same results.
- [ ] At 390px the dialog is full screen and usable.
- [ ] Network: `/search-index.json` is requested only after the first open.

### Tags `/tags`, Dev `/dev`, 404
- [ ] `/tags` shows "No tags yet." (no tags in the notes yet) with the sidebar.
- [ ] Temporary tag test without touching the notes: build a fixture copy (`mkdir -p $TMPDIR/tagtest && cp -R notes publish.json src $TMPDIR/tagtest/`, add `---\ntags: [linux, systemd]\n---` to the copy of 08 in `$TMPDIR`), run `node -e "import('./scripts/build.mjs').then(m=>m.build({root:process.env.TMPDIR+'/tagtest',outDir:process.env.TMPDIR+'/tagtest-out'}))"`, serve that output with `python3 -m http.server` from inside it, and check: chips under the title and at the bottom, `/tags`, `/tags/linux`, home Tags card, search Tags tab. Delete both temp folders afterwards.
- [ ] `/dev` shows the header and muxsinjon.uz/dev filling the rest of the window, no footer; it loads (no CSP or frame error in the console).
- [ ] `/does-not-exist` shows the 404 page with status 404.

### Quality
- [ ] Browser console: no errors or CSP violations on any page.
- [ ] Every page: one `<h1>`, `<title>` as specified, description, author meta, canonical/og:url only when a site URL is set (build once with `SITE_URL=https://example.test npm run build` and check `view-source`: canonical, og:url, absolute og:image, JSON-LD with the Person "Muxsinjon Maxsudovich" and sameAs links, `sitemap.xml`, `robots.txt` Sitemap line). Rebuild without `SITE_URL` afterwards.
- [ ] Keyboard only: skip link works, every control reachable, focus ring visible.
- [ ] Lighthouse (Chrome DevTools, mobile, on the local server): Performance ≥ 95, Accessibility ≥ 95, Best Practices ≥ 95, SEO ≥ 95. Fix any item below.
- [ ] Total transfer for a note page (HTML + CSS + JS, uncompressed) < 150 KB; no web fonts or third-party requests (except `/dev`).
- [ ] `find dist -type f | sort` contains only allowed files; `grep -rl "42 DevOps course notes" dist` (the README line) finds nothing.

## 4. Fixes

For each failure: find the cause, fix it in the responsible file (plan 02 → `scripts/markdown.mjs`, plan 03 → templates/CSS, plan 04 → JS, plan 05 → `scripts/build.mjs`, plan 06 → tools), add a test in `tests/` when the bug is in `scripts/`, re-run section 1, re-check the item.

## Commits

One commit per fix, message `Fix <what> on <where>` (e.g. `Fix table scroll on narrow screens`). If nothing needed fixing, make no commit. Then `git pull --rebase origin main-draft && git push origin main-draft`. Stop the preview server.

## Done when

- Every checklist item passes.
- `npm test` and `npm run check` pass; `git status --porcelain` is empty; `main-draft` is pushed.
