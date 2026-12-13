# 42 DevOps course — notes site

Static site that publishes Muxsinjon Maxsudovich's notes from the 42.uz DevOps course, styled like wiki.42.uz and rendered like Notion. Owner and developer: Muxsinjon Maxsudovich (https://www.muxsinjon.uz).

## Commands

- `npm run build` — build `dist/` from the notes listed in `publish.json`
- `npm run dev` — build, serve on http://127.0.0.1:4321 and rebuild on change
- `npm run check` — validate `publish.json`, links and the built output
- `npm test` — run the tests (`node --test`)

## Layout

- `notes/` — the notes (Uzbek Markdown). Read-only for Claude.
- `publish.json` — the only list of what the site shows, grouped in folders.
- `src/site.json` — site and owner metadata.
- `src/templates/` — HTML templates (`*.mjs`), `src/assets/` — CSS, JS, images.
- `scripts/` — `markdown.mjs` (converter), `build.mjs`, `check.mjs`, `serve.mjs`.
- `tests/` — `node:test` tests. `dist/` — build output (git-ignored).

## Rules

The rules in `.claude/rules/` always apply: `git.md`, `publishing.md`, `content-protection.md`, `design.md`, `code.md`. In short:

- Work on `main-draft`; after every finished change, make small split commits and push `main-draft`. Never touch `main` unless the owner runs `/release`.
- Never create, edit, move, rename or delete a file or folder without the owner's explicit yes in chat; never change anything in `notes/` without it.
- A new file is hidden from the site until the owner confirms adding it to `publish.json`.
- No AI attribution anywhere.
