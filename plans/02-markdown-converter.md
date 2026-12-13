# Plan 02 — Markdown converter

Read `plans/00-index.md` first. This plan writes `scripts/markdown.mjs` (a small Markdown → HTML converter, no libraries) and `tests/markdown.test.mjs`.

The output must look like Notion when styled by plan 03: toggles, callout-like quotes, tables, code blocks, inline code. The converter never changes the source text; it only renders it.

## Files

| File | Purpose |
| --- | --- |
| `scripts/markdown.mjs` | the converter (ES module, Node built-ins only) |
| `tests/markdown.test.mjs` | tests with `node:test` and `node:assert/strict` |

## Exports (exact)

```js
export function escapeHtml(text)
export function tagSlug(name)
export function slugifyHeading(text, usedIds)
export function parseFrontmatter(source)
export function renderMarkdown(body, options)
```

Return shapes and `options` are defined in `plans/00-index.md` → "Markdown API". HTML shapes are in "HTML produced by the Markdown converter". Follow both exactly.

## Markdown features used by the notes

Surveyed from the real notes; all must work:

- ATX headings `#`, `##`, `###`; a second `#` heading exists in `notes/arxiv-linux.md`.
- Headings containing inline code (`## 4. Fayl Ruxsatlari (\`chmod\`)`).
- Fenced code with ```` ```bash ````, ```` ```shell ````, ```` ```txt ```` and no language; fences indented by 3 spaces inside ordered-list items (`notes/06-…`, `notes/07-…`).
- `#` lines inside code fences (bash comments) are NOT headings.
- `<details><summary>…</summary>` … `</details>`: 180 of them, many inside ordered-list items, with code fences inside; summaries contain Markdown inline code (`` <summary>`cd -` va …</summary> ``).
- GFM pipe tables (many), with escaped pipes `\|` inside cells and inline code in cells.
- Unordered lists with `-`, nested by 2 spaces (`notes/07-…` lines 13–16, `notes/arxiv-linux.md`, `notes/arxiv-systemd-…`).
- Ordered lists `1.` with multi-paragraph items.
- Blockquotes `> **Nega kerak:** …` (one per main note, several in archive notes).
- Bold `**…**`, inline code, links `[text](url)`, links to other notes `[x](arxiv-linux.md)`, bare URLs in archive notes (`link: https://…`, `video: https://…`).
- Literal angle-bracket words that are not HTML: `<defunct>`, `<ism>`, `<nomi>` (must show as text).
- Bold references to other notes: `**08 · Systemd va service fayllar**`.
- Unicode: `·`, `—`, `→`, `≠`, `⇒`, `ʻ`, `’`.

## Algorithm

### 1. `escapeHtml(text)`

Replace `&`→`&amp;`, `<`→`&lt;`, `>`→`&gt;`, `"`→`&quot;`, `'`→`&#39;`.

### 2. `parseFrontmatter(source)`

- Normalise line endings to `\n`. Strip a leading BOM.
- Frontmatter exists only when the first line is exactly `---` and a later line is exactly `---` (or `...`). The block between them is YAML-like; the body is everything after the closing line.
- Read only the `tags` key (also accept `tag`). Supported forms:
  - `tags: [linux, "systemd", 'nginx']`
  - `tags: linux, systemd` (comma-separated) and `tags: linux` (single)
  - block list:
    ```yaml
    tags:
      - linux
      - systemd
    ```
- For each tag: trim, strip surrounding quotes, strip a leading `#`, lowercase; drop empty; keep unique in first-seen order.
- No frontmatter → `{ tags: [], body: source }`. Ignore every other key. Never throw on odd YAML: unknown lines are skipped.

### 3. Block parsing

Write a recursive block parser `parseBlocks(lines, ctx)` → HTML string, where `lines` are already dedented for the current container.

Process lines top to bottom. At each position, test in this order:

1. **Blank line** → ends the current paragraph.
2. **Fenced code**: `^( {0,3})(`{3,}|~{3,})\s*([\w+-]*)\s*$`. Collect lines until a line matching `^ {0,3}FENCE_CHAR{len,}\s*$` with the same character and length ≥ opening length; if none, the fence runs to the end of the container. Remove up to the opening indentation from each content line. Language: `bash`, `sh`, `shell`, `zsh` → highlight as shell; label shows the original word (`bash`, `shell`); `txt`, `text`, empty → label `text`, no highlighting; any other word → label = word, no highlighting. Code text is escaped. Output per the contract.
3. **ATX heading**: `^ {0,3}(#{1,6})\s+(.*?)\s*#*\s*$`. Heading inline content is rendered with the inline renderer; heading plain text (for the id and TOC) is the inline text with Markdown removed (code spans keep their content). Rules:
   - The first level-1 heading in the document (outside any container) becomes `title`, is not output, and gets no TOC entry.
   - Other level-1 headings → `<h2 class="md-h md-h1">`, TOC level 2.
   - `##` → `h2`, TOC level 2. `###` → `h3`, TOC level 3. `####`–`######` → `h4`–`h6`, no TOC entry.
   - Headings inside lists, blockquotes or details get ids but no TOC entry.
   - id via `slugifyHeading(plain, ctx.usedIds)`.
4. **Thematic break**: `^ {0,3}([-*_])( *\1){2,} *$` → `<hr class="md-hr">` (check before lists so `***` is not a list).
5. **Details block**: a line whose trimmed text starts with `<details>` (also `<details open>`). Find the matching `</details>` by counting nested `<details` / `</details>` occurrences across lines. Summary: the text between `<summary>` and `</summary>` (may sit on the same line as `<details>` or on the next non-blank line); render it with the inline renderer. Body: lines between the summary and the closing tag; text after `</summary>` on the same line, and text before `</details>` on the closing line, belong to the body. Dedent the body by its smallest common indentation, then parse it with `parseBlocks`. Output: `<details class="toggle"><summary>S</summary><div class="toggle-body">BODY</div></details>`. Keep `open` if present.
6. **Blockquote**: lines starting with `^ {0,3}>`. Collect consecutive such lines plus lazy continuation lines (non-blank lines that are not another block start). Strip `>` and one optional space, parse the result with `parseBlocks`. Output `<blockquote class="md-quote">…</blockquote>`.
7. **Table**: a line containing `|` followed by a delimiter line matching `^\s*\|?\s*:?-{1,}:?\s*(\|\s*:?-{1,}:?\s*)*\|?\s*$`. Split rows on unescaped `|` (a `|` preceded by `\` is a literal `|`; a `|` inside a code span still splits, exactly like GFM — notes escape pipes they want literal). Trim a leading and trailing empty cell. Alignment per column from the delimiter: `:-` left, `:-:` center, `-:` right, none → no class. The table continues while lines contain `|` and are not blank. Body rows with fewer cells are padded with empty cells; extra cells are dropped. Cells use the inline renderer, with `\|` turned into `|`.
8. **List**: `^( {0,3})([-*+]|\d{1,9}[.)])( +)(.*)$`. Content indent = indentation + marker length + spaces (if spaces > 4, use marker + 1). An item continues with following lines that are blank or indented ≥ content indent (dedent them by content indent); a non-blank line with smaller indent ends the item, unless it is a paragraph continuation (lazy line: the item's last block is a paragraph and the line is not a block start). The list continues with the next item when the next non-blank line is a marker of the same type (bullet vs ordered) at the same indentation; a blank line between items is allowed. Item content is parsed with `parseBlocks`. **Tight lists** (no blank line between items and no blank line inside any item): unwrap a lone leading `<p>…</p>` in each item. Ordered: `start` attribute from the first number when it is not 1.
9. **Paragraph**: everything else. Consecutive non-blank lines that are not block starts form one paragraph; join lines with `\n`, render inline, turn each `\n` into `<br>`. Trim each line's leading spaces (max 3) and trailing spaces.

"Block start" means: fence, heading, hr, details open, blockquote, table start (with its delimiter line), list marker.

Any other HTML in the source (e.g. `<defunct>`, `<b>`, `<div>`) is not interpreted: it is escaped and shown as text. Only `details` and `summary` are recognised.

### 4. Inline rendering `renderInline(text, ctx)` → `{ html, plain }`

Use placeholders so later steps cannot touch earlier output: store produced HTML in an array and insert `\u0000N\u0000` tokens; restore at the end.

Order:

1. **Code spans**: a run of N backticks, content up to the next run of exactly N backticks. Strip one leading and one trailing space if both exist. Content is escaped, no other processing. → `<code class="md-code">…</code>`. An unmatched backtick run is literal text.
2. **Backslash escapes**: `\` followed by one of ``\`*_{}[]()#+-.!|<>~`` → that character, literal (escaped later).
3. **Autolinks in angle brackets**: `<https://…>` / `<http://…>` → link.
4. **Links**: `[text](url)` or `[text](url "title")`. Text may contain code spans and emphasis (render it recursively). URL: trimmed, may be wrapped in `<…>`. Resolution:
   - starts with `#` → `<a href="#…">text</a>`;
   - call `options.resolveLink(url)`: `{url, slug}` → `<a class="note-link" href="URL">text</a>` and add slug to `outgoing`; `{hidden: true}` → `<span class="note-link-hidden">text</span>`; `null` → external link `<a class="ext-link" href="URL" target="_blank" rel="noopener noreferrer">text</a>`.
   - only `http:`, `https:`, `mailto:` and relative URLs are allowed in `href`; anything else (`javascript:` etc.) renders the text without a link.
   - `href` values are escaped with `escapeHtml`.
5. **Bare URLs**: `https?://[^\s<>"]+`, not already inside a placeholder. Trailing `.,;:!?` are excluded from the URL; a trailing `)` is excluded when the URL has more `)` than `(`. Rendered as external links (resolveLink is not called for bare URLs).
6. **Escape** the remaining text with `escapeHtml`.
7. **Strong**: `\*\*(?=\S)(.+?)(?<=\S)\*\*` and `(?<![\p{L}\p{N}_])__(?=\S)(.+?)(?<=\S)__(?![\p{L}\p{N}_])` (flag `u`) → `<strong>…</strong>`. If the strong's plain text, trimmed, exactly equals a key of `options.titleToSlug`, wrap: `<a class="note-link" href="/notes/SLUG"><strong>…</strong></a>` and add the slug to `outgoing` — but not when the slug is the current note (the build passes the current slug as `options.currentSlug`; skip linking when equal).
8. **Emphasis**: `(?<![\p{L}\p{N}*\\])\*(?=[^\s*])(.+?)(?<=[^\s*])\*(?![\p{L}\p{N}*])` and `(?<![\p{L}\p{N}_\\])_(?=\S)(.+?)(?<=\S)_(?![\p{L}\p{N}_])` → `<em>…</em>`.
9. **Strikethrough**: `~~(?=\S)(.+?)(?<=\S)~~` → `<del>…</del>`.
10. **Inline tags**: `(^|[\s(])#([\p{L}\p{N}_/-]*[\p{L}_/-][\p{L}\p{N}_/-]*)` (flag `u`) — the tag must contain at least one non-digit character, so `#1` is not a tag. Not applied inside placeholders (code, links, URLs). Render `$1<a class="tag" href="TAGURL">#tag</a>` with `TAGURL = options.tagUrl(name)`; add the lowercased name to `inlineTags`.
11. Restore placeholders.

`plain` = the same text with Markdown syntax removed: code span content kept, link text kept (URL dropped), bare URLs kept, emphasis markers dropped, escapes resolved, HTML not escaped.

### 5. Shell highlighting (`bash`, `sh`, `shell`, `zsh`)

Work on the raw code, line by line, escaping every piece you output:

- Track quote state across a line: `'…'` (no escapes inside) and `"…"` (`\"` escapes). A quote that is not closed on the line ends at the line end.
- Outside quotes, `#` starts a comment when it is the first non-space character of the line or is preceded by a space or tab; the rest of the line → `<span class="tok-comment">…</span>`.
- Quoted strings (including quotes) → `<span class="tok-string">…</span>`.
- Everything else plain. Heredoc bodies are not special.

### 6. Sections and plain text (for search)

- Section 0: id `""`, heading `""`, all content before the first TOC heading.
- A new section starts at every heading that has a TOC entry (level 2 or 3, or the extra level-1). Content of h4–h6 belongs to the current section.
- `text`: the plain text of every block in the section, including code, table cells, details summaries and bodies, list items; blocks joined by a single space; whitespace runs collapsed to one space; trimmed.
- Drop section 0 when its text is empty.

### 7. `description` and `wordCount`

- `description`: plain text of the first paragraph or blockquote after the title, whitespace collapsed; if longer than 155 characters, cut at the last space before character 153 and append `…`. Empty string if none.
- `wordCount`: number of `\S+` runs in the whole plain text, code excluded.

### 8. `tagSlug(name)` and `slugifyHeading(text, usedIds)`

Exactly as in `plans/00-index.md` → "URLs and output files". `slugifyHeading` adds the chosen id to `usedIds`.

## Tests (`tests/markdown.test.mjs`)

Use `import { test } from 'node:test'` and `assert/strict`. Run with `node --test tests/`. Cover at least:

1. Frontmatter: inline list, comma list, single value, block list, `#`-prefixed tags, no frontmatter, frontmatter with other keys.
2. First `#` becomes `title` and is not in `html`; a second `#` becomes `h2.md-h1` with a TOC entry.
3. `#` lines inside a ```` ```bash ```` fence are code, not headings; the comment gets `tok-comment`.
4. An ordered list item with a 3-space-indented `<details><summary>Yechim</summary>` containing a 3-space-indented fence: the output has one `<ol>`, the `<details class="toggle">` is inside the `<li>`, the code is inside `.toggle-body`, and the next `2.` item continues the same list.
5. Summary with inline code: `` <summary>`cd -` nima qiladi?</summary> `` → `<summary><code class="md-code">cd -</code> nima qiladi?</summary>`.
6. Table with `\|` in a cell and inline code in a cell; alignment classes.
7. Nested bullet list (2-space indent) produces a nested `<ul>`.
8. `<defunct>` and `Salom, <ism>!` render escaped.
9. Links: published note → `note-link` with `/notes/slug`; unpublished → `note-link-hidden` span; external → `ext-link` with `target="_blank"`; bare URL with trailing `.` excludes the dot; `javascript:` URL renders text only.
10. `**08 · Systemd va service fayllar**` becomes a note link when the title is in `titleToSlug`, and not when it is the current note.
11. Inline `#linux` becomes a tag link; `#1` does not; `#` inside code does not.
12. Heading ids: `Ko'p uchraydigan xatolar` → `kop-uchraydigan-xatolar`; duplicates get `-2`.
13. Blockquote with `**Nega kerak:**` → `blockquote.md-quote` containing `<strong>`.
14. `sections` and `description` for a small sample.
15. Real notes smoke test: for every file in `notes/`, `renderMarkdown(parseFrontmatter(src).body, opts)` does not throw, returns a non-null `title`, and the count of `<details class="toggle">` in `html` equals the count of `<details>` in the source.

## Commits

1. `Add Markdown block parser` — `scripts/markdown.mjs` with escapeHtml, slugs, frontmatter, block parsing.
2. `Add inline Markdown rendering and shell highlighting` — `scripts/markdown.mjs`.
3. `Add Markdown converter tests` — `tests/markdown.test.mjs`.

(If you write the file in one pass, still split it into these commits with `git add -p`, or commit after each stage.)

Then `git pull --rebase origin main-draft && git push origin main-draft`.

## Done when

- `node --test tests/markdown.test.mjs` passes.
- `node -e "import('./scripts/markdown.mjs').then(m=>console.log(Object.keys(m).sort().join(',')))"` prints `escapeHtml,parseFrontmatter,renderMarkdown,slugifyHeading,tagSlug`.
- No file under `notes/` changed (`git status --porcelain notes` is empty).
