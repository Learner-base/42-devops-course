# Plan 04 — Browser JavaScript

Read `plans/00-index.md` first, especially "Page DOM used by JavaScript" and "Search index". This plan writes the three browser scripts. The build (plan 05) concatenates them, in the order `nav.js`, `note.js`, `search.js`, into one file loaded with `defer`.

## Files

| File | Purpose |
| --- | --- |
| `src/assets/js/nav.js` | mobile drawer, platform shortcut label |
| `src/assets/js/note.js` | TOC scroll spy, copy buttons |
| `src/assets/js/search.js` | search dialog, index loading, matching, rendering, keyboard |

## Rules

- Plain ES2020, no modules (`import`/`export`), no libraries. Each file is wrapped in its own IIFE: `(() => { 'use strict'; … })();`.
- Never use `innerHTML`, `outerHTML` or `insertAdjacentHTML` with data. Build nodes with `document.createElement`, `textContent`, `append`. (Clearing with `el.replaceChildren()` is fine.)
- Every script must do nothing (and throw nothing) when the elements it needs are missing.
- No `console.log` left in the code. No timers that run forever.
- The page works without JavaScript: links, toggles (`<details>`), sidebar, TOC links all work; only search, drawer, scroll spy and copy need JS.

## 1. `nav.js`

1. **Shortcut label:** if `navigator.platform` or `navigator.userAgentData?.platform` does not contain `Mac`/`iPhone`/`iPad`, set the text of every `.search-kbd` to `Ctrl K`.
2. **Drawer:** elements: `.menu-btn`, `#sidebar`, `.drawer-backdrop`, `.drawer-close`.
   - `open()`: add `is-open` to `#sidebar`, remove `hidden` from the backdrop, add `drawer-open` to `<body>`, set `aria-expanded="true"` on `.menu-btn`, move focus to `.drawer-close`.
   - `close()`: reverse all of the above, return focus to `.menu-btn`.
   - Menu button click → open. Backdrop click, close button click, `Escape` (when the drawer is open) → close.
   - Clicking any link inside `#sidebar` while it is open → close (the browser then follows the link).
   - When the viewport becomes ≥ 900px (`matchMedia('(min-width: 900px)')` change event) while open → close without moving focus.
   - Focus trap while open: `Tab` / `Shift+Tab` cycle among focusable elements inside `#sidebar`.

## 2. `note.js`

1. **Code copy:** for each `.code-copy`, on click copy the `textContent` of the sibling `pre` inside the same `.code-block` with `navigator.clipboard.writeText`. On success: add `is-copied`, set text to `Copied`, after 1500 ms restore `Copy` and remove the class. On failure: set text `Press ⌘C` for 1500 ms after selecting the `pre` content with a `Range`.
2. **Copy link:** `.copy-link` copies `location.origin + location.pathname` (no hash). Same feedback: add `is-copied`, replace the button's last text node with `Copied` for 1500 ms, then restore `Copy link`.
3. **Scroll spy:** only when `[data-toc-link]` exists.
   - Targets: for each unique `href` (`#id`) among `[data-toc-link]`, the element `document.getElementById(id)`.
   - Active heading = the last target whose `getBoundingClientRect().top` ≤ `header height + 24` (header height = `.site-header` `offsetHeight`); if none, the first target.
   - Compute on `scroll` (throttled with `requestAnimationFrame`, passive listener), on `resize`, on load and on `hashchange`.
   - Mark: add `is-active` and `aria-current="true"` to every `[data-toc-link]` whose `href` is the active id (desktop and mobile lists); remove from the others.
   - Keep the active desktop link visible: if it is outside the `.toc` scroll box, set `.toc.scrollTop` so it is centred (do not call `scrollIntoView`, which would scroll the page).
4. **Mobile TOC:** clicking a link inside `.toc-mobile` closes that `<details>` (remove `open`).
5. **Open details for a hash:** on load and on `hashchange`, if the target element is inside one or more closed `details.toggle`, open them, then scroll the target into view.

## 3. `search.js`

### Opening and closing

- Elements: `#search`, `#search-input`, `#search-results`, `.search-filters [data-filter]`, `.search-total`, every `[data-search-open]`, every `[data-search-close]`.
- `open(initialText = '')`: remember `document.activeElement`; remove `hidden` from `#search`; add `search-open` to `<body>`; if `initialText` is not empty set it as the input value; focus the input and select its text; start loading the index (below); render.
- `close()`: set `hidden`; remove `search-open`; restore focus to the remembered element.
- Triggers: click on `[data-search-open]`; `⌘K` / `Ctrl+K` anywhere (prevent default; toggles open/close); `/` when the focused element is not an `input`, `textarea`, `select` or `[contenteditable]` (prevent default). Close: `Escape`, click on `[data-search-close]`.
- Focus trap inside `.search-panel` while open (`Tab` order: input → filter buttons → results → esc button → input), except that `Tab`/`Shift+Tab` **while the input has focus** switch filters (see Keyboard).
- The filter and the query are kept while the page stays open; reopening shows the last state.

### Loading the index

- `fetch('/search-index.json')` once, on first open (lazy), cache the parsed result in memory. While loading show `.result-empty` with `Loading…`. On error show `Search is unavailable right now.`.
- Prepare once after loading: for each note, normalised copies of `t` (title), `f` (file name), `d` (folder), each `tags[i]`, each `sec[j].h` and `sec[j].x`.

### Normalisation

`norm(s)`: `s.normalize('NFC').toLowerCase()`, then replace each of `ʻ ʼ ’ ‘ ` ´` with `'`. Normalisation keeps string length unchanged for these characters, so match positions found on the normalised text are valid on the original text (apply the same replacement to the original before computing snippets).

### Query

- `q = input.value.trim()`; `terms = norm(q).split(/\s+/).filter(Boolean)`; at most 8 terms.
- Symbols are not stripped: `2>&1`, `|`, `$?`, `-rf`, `/etc` match literally.
- Empty query → show `.result-empty` with `Type to search file names, content and tags.` and clear counts and total.

### Matching (a target matches when it contains **every** term as a substring)

1. **Files** — target: `t + ' ' + f + ' ' + d`. Score: 0 if `norm(t)` starts with the full `norm(q)`; 1 if `norm(t)` contains it; 2 if `norm(f)` contains it; 3 otherwise. Sort by score, then by index order. Max 20.
2. **Content** — for each note, for each section, target: `h + ' ' + x`. One result per matching section. Sort: sections whose heading matches all terms first, then by note order, then section order. Max 50.
3. **Tags** — every distinct tag whose name contains every term. Each tag result shows the tag and the number of notes with it. Sort: tag equals the query first, then starts-with, then by count desc, then name. Max 20.

Counts per filter = number of results found before the max is applied (show `99+` above 99). "All" count = files + content + tags.

### Filters

- Buttons `data-filter`: `all`, `files`, `content`, `tags`. Exactly one has `aria-selected="true"`. Default `all`.
- `all` shows the groups in the order Files, Content, Tags, each with its title (`.result-group-title`: `Files`, `Content`, `Tags`), skipping empty groups. In `all`, show at most 5 files, 8 content results and 10 tags, followed by a `.result-more` button `Show all N` that switches to that filter.
- Any other filter shows only its group (no group title).
- `.search-total` text: `N results` / `1 result` for the visible filter's total.
- No results → `.result-empty`: `No results for “QUERY”.` and, when the filter is not `all` and `all` has results, a button `Search everywhere` that switches to `all`.

### Rendering

Rebuild `#search-results` on every input (debounce 60 ms) and filter change.

- File result: `<a class="result" href="u" role="option" id="r-N">` → `.result-icon` (file icon SVG built with `createElementNS`, same path as in plan 03), `.result-body` → `.result-title` (title with highlights) and `.result-meta` (`d + ' / ' + f` with highlights).
- Content result: `href = u + (id ? '#' + id : '')`; icon `text`; `.result-meta` = `t + (h ? ' › ' + h : '')`; `.result-snippet` = snippet of `x` (below). If the match is only in the heading, the snippet is the first 140 characters of `x`.
- Tag results (in a `.result-tags` container): `<a class="result-tag" href="/tags/ENCODED_SLUG" role="option">` with text `#name` (highlighted) and a `.tag-count` span. The tag slug is computed in JS exactly like `tagSlug` in plan 02.
- Highlight: wrap each occurrence of each term (on the normalised text, case-insensitive) in `<mark>`; merge overlapping ranges; build with text nodes and `mark` elements.
- Snippet: find the first occurrence of any term in `x`; take from 50 characters before to 90 characters after it, extended to word boundaries (stop at whitespace, max 20 extra characters); prefix `…` if not at the start, suffix `…` if not at the end.

### Keyboard inside the dialog

- `ArrowDown` / `ArrowUp`: move the active result (wraps). Active result gets `is-active` and `aria-selected="true"`; the input gets `aria-activedescendant` = its id; scroll it into view inside the results box (`block: 'nearest'`).
- `Enter`: open the active result (`location.href = a.href`); if none is active and there are results, open the first. Holding `⌘`/`Ctrl` opens it in a new tab (`window.open(href, '_blank', 'noopener')`).
- `Tab` / `Shift+Tab` while the input is focused: select the next / previous filter (wraps), prevent default, keep focus in the input.
- Mouse hover on a result makes it active. The first result is active after each render.
- After navigating to a content result on the same page (only the hash changes), close the dialog.

## Commits

1. `Add mobile drawer and shortcut label script` — `nav.js`
2. `Add note page scripts for TOC and copy buttons` — `note.js`
3. `Add search dialog with filters` — `search.js`

Then `git pull --rebase origin main-draft && git push origin main-draft`.

## Done when

- `node --check src/assets/js/nav.js`, `note.js`, `search.js` all pass.
- `grep -nE 'innerHTML|outerHTML|insertAdjacentHTML|console\.log' src/assets/js/*.js` prints nothing.
- Manual test after plan 05 exists is done in plan 08; here, test with a throwaway HTML page in `$TMPDIR` that contains the search dialog markup from `plans/00-index.md`, a tiny `search-index.json` with 3 notes, and the three scripts. Check: ⌘K opens, typing `linux` lists files/content/tags, filters switch with Tab, arrows and Enter work, Esc closes and restores focus. Delete the throwaway files afterwards.
