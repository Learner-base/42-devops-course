# Claude Code harness

How Claude Code is set up to work on this repo. Everything lives in `CLAUDE.md` and `.claude/`.

## Instructions

| File | Loaded | Purpose |
|---|---|---|
| `CLAUDE.md` | every session | project summary, commands, layout, short rules |
| `.claude/rules/git.md` | every session | `main-draft` only, split commits, push each finished change |
| `.claude/rules/publishing.md` | every session | `publish.json` is the only list of what the site shows |
| `.claude/rules/content-protection.md` | every session | owner's yes before any file change; `notes/` read-only |
| `.claude/rules/design.md` | every session | look and accessibility rules |
| `.claude/rules/code.md` | every session | no dependencies, code style, tests |

## Skills

Loaded on demand when the task matches.

| Skill | Use for |
|---|---|
| `add-note` | adding a new note or folder of notes |
| `build-site` | converter, build, templates, search, SEO, Vercel config |
| `design-system` | colours, layout, components, Notion-style rendering |
| `sync-notion-drafts` | new notes from the Notion Drafts page: notes, quizzes, push, pull request, Notion update |

## Slash commands

| Command | Does |
|---|---|
| `/check-site` | `npm test` + `npm run check`, reports, changes nothing |
| `/preview` | starts `npm run dev` on port 4321 |
| `/publish-file <path> [folder]` | asks, adds the note to `publish.json`, commits, pushes |
| `/hide-file <path>` | asks, removes the note from `publish.json`, commits, pushes |
| `/push-draft` | checks, split commits, pushes `main-draft` |
| `/release` | owner only: fast-forwards `main` to `main-draft` |

## Hooks

Configured in `.claude/settings.json`; scripts in `.claude/hooks/`.

| Event | Script | Effect |
|---|---|---|
| SessionStart | `report-unpublished.mjs` | prints the branch, notes hidden from the site, missing files, uncommitted and unpushed work |
| PreToolUse (Write, Edit, Bash…) | `confirm-protected.mjs` | asks the owner before: editing `notes/` or `publish.json`, creating a new file, `rm`/`mv`/`cp`/`mkdir`… in the repo, touching `main`, merge or rebase, committing off `main-draft`; denies commits with AI attribution |
| Stop | `require-draft-push.mjs` | blocks ending a turn with uncommitted changes or unpushed commits on `main-draft` (`dist/` ignored) |

## Permissions

`.claude/settings.json` denies: force-push, `git reset --hard`, `git clean`, `vercel`, `npm install` / `npm i`. Personal overrides go in `.claude/settings.local.json` (git-ignored).

## Preview

`.claude/launch.json` defines the `site` configuration (`node scripts/serve.mjs --watch --port 4321`) for the desktop app's preview.

## Finding things

Read [codebase-map.md](codebase-map.md) first: one line per file. `npm run check` fails when it is out of date.
