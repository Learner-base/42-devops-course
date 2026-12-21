# Codebase map

One line per file. Keep it in sync: `npm run check` fails if a file is missing here or listed but gone. A path ending in `/` covers the whole folder.

## Root

- `CLAUDE.md` — instructions for Claude Code: commands, layout, short rules
- `README.md` — project overview and quick start
- `package.json` — npm scripts (build, check, dev, serve, test); no dependencies
- `publish.json` — the only list of notes shown on the site, grouped in folders
- `vercel.json` — Vercel build, clean URLs, CSP and cache headers
- `.gitignore` — ignores `dist/`, `node_modules/`, `.vercel/`, local Claude settings

## Notes

- `notes/` — the course notes (Uzbek Markdown); read-only, shown only if listed in `publish.json`

## Scripts

- `scripts/build.mjs` — builds `dist/` from `publish.json`; exports `build`, `loadPublishList`, `validatePublishList`, `validateQuiz`, `validatePractice`, `extractRecall`
- `scripts/markdown.mjs` — Markdown → Notion-style HTML, frontmatter, TOC, tags, note links
- `scripts/check.mjs` — `npm run check`: publish list, links, meta, search index, codebase map
- `scripts/serve.mjs` — local server on 127.0.0.1:4321; `--watch` rebuilds on change

## Source

- `src/site.json` — site and owner metadata (name, description, links, devUrl)
- `src/quiz/` — quiz questions, one JSON file per note (`<note-slug>.json`), written only from that note
- `src/practice.json` — one-line practice task per note (from its Mashq), optional lab.42.uz link; shown as "Amaliyot"
- `src/templates/layout.mjs` — page shell: head, SEO meta, JSON-LD, header, sidebar, footer
- `src/templates/partials.mjs` — HTML escaping, icons, date formatting
- `src/templates/home.mjs` — home page: hero, folders, latest notes, tags
- `src/templates/note.mjs` — note page: content, On this page, tags, related, linked from, prev/next
- `src/templates/tags.mjs` — tags index and single tag pages
- `src/templates/quiz.mjs` — `/quiz` pages, Amaliyot and Test yourself blocks on notes
- `src/templates/dev.mjs` — `/dev` page that frames `devUrl`
- `src/templates/not-found.mjs` — 404 page
- `src/assets/css/tokens.css` — colour, spacing and font variables; base styles
- `src/assets/css/layout.css` — header, sidebar, page grids, home, responsive layout
- `src/assets/css/note.css` — Notion-style note content
- `src/assets/css/search.css` — search dialog
- `src/assets/css/quiz.css` — quiz pages and the note blocks
- `src/assets/js/nav.js` — sidebar drawer and shortcut labels
- `src/assets/js/note.js` — code Copy, heading links, On this page highlight, toggles by hash
- `src/assets/js/search.js` — search dialog over `search-index.json`
- `src/assets/js/quiz.js` — runs quizzes from `quiz/data.json`; results last until the page is reloaded
- `src/assets/img/favicon.svg` — site icon
- `src/assets/img/og.html` — source page for the social image
- `src/assets/img/og.png` — social image (Open Graph)

## Tests

- `tests/build.test.mjs` — build output, publish list, hidden notes, codebase map check
- `tests/markdown.test.mjs` — Markdown converter
- `tests/quiz.test.mjs` — quiz validation, Recall cards, quiz pages and note blocks

## Docs

- `docs/architecture.md` — build pipeline, publish.json format, URLs, deploy
- `docs/workflow.md` — branches, commits, file rules, publishing, checks
- `docs/claude-harness.md` — Claude Code rules, skills, commands, hooks, permissions
- `docs/codebase-map.md` — this file

## Claude Code

- `.claude/settings.json` — denied commands and hook wiring
- `.claude/launch.json` — `site` preview configuration for the desktop app
- `.claude/rules/git.md` — branch, commit and push rules
- `.claude/rules/publishing.md` — what the site shows and how to change it
- `.claude/rules/content-protection.md` — owner's yes before file changes; notes read-only
- `.claude/rules/design.md` — design rules
- `.claude/rules/code.md` — code rules
- `.claude/skills/add-note/SKILL.md` — skill: add a note or folder
- `.claude/skills/build-site/SKILL.md` — skill: change build, templates, SEO, Vercel
- `.claude/skills/design-system/SKILL.md` — skill: change the look
- `.claude/skills/sync-notion-drafts/SKILL.md` — skill: Notion drafts → notes, quizzes, push, PR, Notion update
- `.claude/commands/check-site.md` — `/check-site`
- `.claude/commands/preview.md` — `/preview`
- `.claude/commands/publish-file.md` — `/publish-file`
- `.claude/commands/hide-file.md` — `/hide-file`
- `.claude/commands/push-draft.md` — `/push-draft`
- `.claude/commands/release.md` — `/release` (owner only)
- `.claude/hooks/report-unpublished.mjs` — SessionStart: branch, hidden notes, pending work
- `.claude/hooks/confirm-protected.mjs` — PreToolUse: asks before protected changes
- `.claude/hooks/require-draft-push.mjs` — Stop: blocks unfinished commits or pushes
