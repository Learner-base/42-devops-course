# Architecture

A static site built by plain Node.js (≥ 20, built-ins only, no dependencies). Every file is listed in [codebase-map.md](codebase-map.md).

## Build pipeline

```text
publish.json ──► scripts/build.mjs ──► scripts/markdown.mjs ──► src/templates/*.mjs ──► dist/
 (what to show)   reads listed notes    Markdown → Notion-style    page HTML              static site
                                        HTML, TOC, tags, links
```

1. `loadPublishList` / `validatePublishList` in `scripts/build.mjs` read and validate `publish.json`. An invalid list stops the build.
2. Each listed note is read from `notes/`, its frontmatter parsed, and rendered by `renderMarkdown` in `scripts/markdown.mjs`.
3. Templates write the pages; CSS and JS from `src/assets/` are bundled into hashed files `assets/site.<hash>.css|js`.
4. Also written: `search-index.json`, `assets/favicon.svg`, `assets/og.png`, and `robots.txt` and `sitemap.xml` when `SITE_URL` or `VERCEL_PROJECT_PRODUCTION_URL` is set.
5. The build fails if `dist/` would contain a `.md` file, an unexpected file or an inline `style` attribute.

Only notes listed in `publish.json` are read. Links to unlisted notes render as plain text and appear as warnings in `npm run check`.

## publish.json

```json
{
  "folders": [
    {
      "id": "linux-basics",
      "title": "Linux basics",
      "collapsed": false,
      "files": [
        { "path": "notes/01-linux-falsafasi-va-fayl-tizimi.md", "added": "2026-12-13T23:36:09+05:00" }
      ]
    }
  ]
}
```

- `folders` become the sidebar groups, in order; `files` are listed one by one.
- `added` is ISO 8601 with `+05:00` and drives "latest notes" on the home page.
- The note slug comes from the file name; two published files with the same slug fail the build.

## Notes

- Uzbek Markdown in `notes/`, shown exactly as written.
- Optional frontmatter: `tags: [tag-one, tag-two]`; inline `#tag` also works.
- First `# ` heading is the title; `##` and `###` build "On this page".
- `<details><summary>…</summary>…</details>` renders as a Notion toggle.
- Relative links `[text](other-note.md)` become site links; bold text that matches another published note's title becomes a link.

## Pages and URLs

| URL | Template |
|---|---|
| `/` | `home.mjs` |
| `/notes/<slug>` | `note.mjs` |
| `/tags`, `/tags/<tag>` | `tags.mjs` |
| `/quiz`, `/quiz/<slug>`, `/quiz/type/<type>`, `/quiz/mix`, `/quiz/mistakes`, `/quiz/recall` | `quiz.mjs` |
| `/dev` | `dev.mjs` (embeds `devUrl` from `src/site.json`) |
| 404 | `not-found.mjs` |

All pages share `layout.mjs` (header, sidebar, SEO meta, JSON-LD) and `partials.mjs` (escaping, icons, dates).

## Browser code

Plain IIFEs, no modules, no `innerHTML` from data:

- `nav.js` — sidebar drawer, keyboard shortcut labels.
- `note.js` — code Copy buttons, heading link copy, "On this page" highlighting, toggles opened by `#hash`.
- `search.js` — search dialog over `search-index.json`.

## Deploy

Vercel runs `node scripts/build.mjs` and serves `dist/` (`vercel.json`): clean URLs, a strict Content-Security-Policy (no inline styles or scripts, only `muxsinjon.uz` may be framed), security headers and long caching for hashed assets. Production deploys from `main`.

## Quiz

- `src/quiz/<note-slug>.json` holds the questions of one note: `{ "note": "notes/<slug>.md", "questions": [...] }`. Only published notes get a quiz; others are skipped with a warning.
- Each question has `id`, `type` (`does`, `output`, `error`, `calc`, `type`), `section` (a heading id of the note), `q`, optional `code`, `why`, optional `example` (a short terminal or config snippet shown under the explanation), and either 2 (true/false) or 4 `options` with an `answer` index or, for `type`, the accepted commands in `answers`. The build fails on invalid data.
- Questions come only from the note they belong to. Recall cards are taken from the note's `## Recall` toggles at build time.
- `src/practice.json` maps a note slug to a one-line `task` taken from the note's Mashq. An optional lab.42.uz lesson (`title`, `url`) is linked; without it the block links to the note's `#mashq` section.
- The build writes the quiz pages and `quiz/data.json`, and adds the "Amaliyot" and "Test yourself" blocks before a note's Recall section.
- `quiz.js` keeps answers in `sessionStorage` and clears them when the page is reloaded, so results last until reload and nothing is saved anywhere else.
