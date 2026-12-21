# Workflow and rules

The source of truth is [`.claude/rules/`](../.claude/rules/). This page summarises them for people.

## Branches

| Branch | Who writes | What it is |
|---|---|---|
| `main-draft` | everyone, every change | working branch |
| `main` | only the owner, with `/release` | production (Vercel) |

`/release` fast-forwards `main` to `main-draft` after the tests and checks pass. No merge commits, no force-push, no history rewrite.

## Commits

- One logical change per commit; stage explicit paths (`git add path…`).
- English, imperative, ≤ 72 characters, no trailing period.
- No AI attribution: no `Co-Authored-By`, no "Generated with".
- Before a commit: `npm test` and `npm run check` pass.
- Before a push: `git pull --rebase origin main-draft`.

## Files

- Creating, moving, renaming or deleting any file or folder needs the owner's yes.
- `notes/` is the owner's text: never edited, translated or reformatted without a yes for that file.
- Temporary files go to the system temp folder, never into the repo.

## Showing notes on the site

`publish.json` is the only list of what the site shows.

| Action | How |
|---|---|
| Add a note | `add-note` skill: create file → commit (still hidden) → ask → publish |
| Add notes from Notion Drafts | `sync-notion-drafts` skill: read drafts → ask once → notes, quizzes, publish → push, pull request → update Notion |
| Show a note | `/publish-file notes/x.md [folder]` — asks first, sets `added` |
| Hide a note | `/hide-file notes/x.md` — asks first, file stays in the repo |

## Checks

| Command | What it does |
|---|---|
| `npm test` | unit tests for the converter and build (`tests/`) |
| `npm run check` | validates `publish.json`, builds to a temp folder, checks links, meta, inline styles, the search index and that `docs/codebase-map.md` matches the repo |
| `npm run dev` | build, serve on http://127.0.0.1:4321, rebuild on change |

## Design and code

- Design: [`.claude/rules/design.md`](../.claude/rules/design.md) — light only, tokens from `tokens.css`, Notion-style notes, works from 360px, no inline styles or scripts.
- Code: [`.claude/rules/code.md`](../.claude/rules/code.md) — no dependencies, ES modules in Node, IIFEs in the browser, comments only when needed, tests for `scripts/` changes.
- New or removed files: update [codebase-map.md](codebase-map.md) in the same commit.
