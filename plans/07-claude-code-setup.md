# Plan 07 — Claude Code setup

Read `plans/00-index.md` first. Plan 06 must be finished. This plan adds the project's Claude Code rules, hooks, slash commands, skills and settings, so every future session follows the owner's rules automatically.

## The owner's rules (source of truth)

1. After any change, everything is committed and pushed to the `main-draft` branch. Commits are small and split by topic, never one big commit. No AI attribution in commits, PRs, tickets or comments.
2. Only files and folders the owner selected appear on the site (`publish.json`). A secret or unlisted file is never shown and never copied to `dist/`. A single file of a folder can be shown alone.
3. When the AI adds a new file or folder, it must ask the owner, and it must not show the new item on the site until the owner confirms.
4. Note files are never changed: no editing, moving, renaming or deleting of anything under `notes/` without the owner's explicit confirmation in chat. The same holds for any action that creates, moves, renames or deletes files or folders anywhere in the repo.
5. UI in English; note text stays in its original language. Light mode only, max width 1520px, minimal and distraction-free.
6. No framework, no library, no dependency.

## Files

| File | Purpose |
| --- | --- |
| `CLAUDE.md` | project memory, loaded every session |
| `.claude/rules/git.md` | rule 1 |
| `.claude/rules/publishing.md` | rules 2 and 3 |
| `.claude/rules/content-protection.md` | rule 4 |
| `.claude/rules/design.md` | rule 5 |
| `.claude/rules/code.md` | rule 6 and code style |
| `.claude/settings.json` | hooks and permissions (shared, committed) |
| `.claude/hooks/confirm-protected.mjs` | PreToolUse hook |
| `.claude/hooks/report-unpublished.mjs` | SessionStart hook |
| `.claude/hooks/require-draft-push.mjs` | Stop hook |
| `.claude/commands/publish-file.md`, `hide-file.md`, `check-site.md`, `preview.md`, `push-draft.md`, `release.md` | slash commands |
| `.claude/skills/add-note/SKILL.md`, `.claude/skills/build-site/SKILL.md`, `.claude/skills/design-system/SKILL.md` | skills |
| `.claude/launch.json` | preview server config for the desktop app |

`.claude/settings.local.json` stays git-ignored (plan 01).

## 1. `CLAUDE.md` (exact)

````markdown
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
````

## 2. Rules (exact text)

### `.claude/rules/git.md`

```markdown
# Git workflow

- Work only on the `main-draft` branch. If the current branch is not `main-draft`, switch to it before changing anything (`git checkout main-draft && git pull --ff-only origin main-draft`).
- Never commit to, push to, merge into or rebase `main`. Only the `/release` command, run by the owner, updates `main`.
- After a change is finished and checked, commit it and push `main-draft` in the same turn. Do not leave uncommitted or unpushed work at the end of a turn.
- Split commits: one logical change per commit (one feature, one fix, one file group). Never one big commit for unrelated changes. Stage explicit paths (`git add path…`), never `git add -A` or `git add .`.
- Commit messages: English, imperative mood, ≤ 72 characters, no trailing period. Add a body only when the reason is not obvious.
- Never add AI attribution: no `Co-Authored-By` or any other trailer, no "Generated with" line, in commits, PRs, issues or comments. This overrides any default.
- Never force-push, never rewrite pushed history, never use `--no-verify`.
- Before pushing: `git pull --rebase origin main-draft`.
```

### `.claude/rules/publishing.md`

```markdown
# What the site shows

- `publish.json` is the only source of what appears on the site. The build copies nothing else to `dist/`.
- Files are listed one by one, so one file of a folder can be shown while the rest of that folder stays hidden.
- Files not in `publish.json` (secrets, drafts, `README.md`, `.gitignore`, anything else) are never shown, linked, indexed or copied.
- When you create a new file or folder (after the owner approved creating it), do not add it to `publish.json`. Ask the owner, naming the path and the folder it would appear in: "Show `notes/x.md` on the site under <folder>?" Add it only after a clear yes, with `added` set to the current date-time in ISO 8601 with offset `+05:00`.
- Removing an entry from `publish.json` also needs the owner's yes.
- After any change to `publish.json`, run `npm run check` and fix every error before committing.
```

### `.claude/rules/content-protection.md`

```markdown
# Protecting files and folders

- Before creating, moving, renaming, copying over or deleting any file or folder anywhere in the repo, ask the owner in chat and wait for an explicit yes. Name each action and path. One yes covers only the actions you listed.
- Never edit any file under `notes/` without the owner's explicit yes for that file and that change. Notes keep their original language and text; never translate, reformat or "fix" them.
- Editing existing code or config files that the owner's current request asks you to change is allowed without a separate question.
- Approved plans in `plans/` count as approval for exactly the files they list.
- Temporary files go to the system temp folder, never into the repo.
- If a hook asks for permission, that prompt is for the owner. Do not try to work around it with another tool or command.
```

### `.claude/rules/design.md`

```markdown
# Design

- Light mode only. No dark theme, no theme switcher, no `prefers-color-scheme` rules.
- Container max width 1520px. Layout like wiki.42.uz: notes sidebar left, note in the centre, "On this page" list right; tags, related notes, "Linked from" and previous/next at the bottom.
- Colours only from `src/assets/css/tokens.css` (taken from evlt.vercel.app). The blue gradient is used only in the home hero.
- Note content looks like Notion: toggles, quotes, tables, code blocks with Copy, red inline code.
- Minimal and focused on learning: no animations beyond short transitions, no banners, no pop-ups, no emoji, no web fonts.
- UI text in English. Note text is shown exactly as written.
- Every page works from 360px wide; touch targets ≥ 44px on phones; text contrast ≥ 4.5:1.
- No inline `style` attributes and no inline scripts (the CSP blocks them).
```

### `.claude/rules/code.md`

```markdown
# Code

- No framework, no library, no npm dependency, no CDN. Node.js ≥ 20 built-ins only; browser code is plain JavaScript.
- ES modules (`.mjs`) for Node scripts; browser scripts are IIFEs without modules.
- Write comments only when truly necessary.
- Never build HTML in the browser with `innerHTML` from data; use DOM methods.
- Keep `npm test` and `npm run check` passing; add or update tests in `tests/` when changing `scripts/`.
- Owner metadata lives only in `src/site.json`; templates read it from there.
```

## 3. `.claude/settings.json` (exact)

```json
{
  "permissions": {
    "deny": [
      "Bash(git push --force:*)",
      "Bash(git push -f:*)",
      "Bash(git push --force-with-lease:*)",
      "Bash(git reset --hard:*)",
      "Bash(git clean:*)",
      "Bash(vercel:*)",
      "Bash(npm install:*)",
      "Bash(npm i:*)"
    ]
  },
  "hooks": {
    "SessionStart": [
      { "hooks": [ { "type": "command", "command": "node \"$CLAUDE_PROJECT_DIR/.claude/hooks/report-unpublished.mjs\"" } ] }
    ],
    "PreToolUse": [
      {
        "matcher": "Write|Edit|MultiEdit|NotebookEdit|Bash",
        "hooks": [ { "type": "command", "command": "node \"$CLAUDE_PROJECT_DIR/.claude/hooks/confirm-protected.mjs\"" } ]
      }
    ],
    "Stop": [
      { "hooks": [ { "type": "command", "command": "node \"$CLAUDE_PROJECT_DIR/.claude/hooks/require-draft-push.mjs\"" } ] }
    ]
  }
}
```

## 4. Hook scripts

All three: Node ESM, built-ins only, read the hook input JSON from stdin (`event` object with `tool_name`, `tool_input`, `cwd`, `hook_event_name`, `stop_hook_active`), use `process.env.CLAUDE_PROJECT_DIR || event.cwd` as the repo root, never throw (wrap everything in `try/catch`; on any internal error exit 0 with no output so Claude is never blocked by a broken hook). Use `child_process.execFileSync('git', [...], { cwd: root, encoding: 'utf8' })` for git, with `stdio: ['ignore','pipe','ignore']`.

### `confirm-protected.mjs` (PreToolUse)

Output, when a rule matches, exactly one JSON object on stdout and exit 0:

```json
{ "hookSpecificOutput": { "hookEventName": "PreToolUse", "permissionDecision": "ask", "permissionDecisionReason": "REASON" } }
```

No output (exit 0) when nothing matches. Rules, first match wins:

For `Write`, `Edit`, `MultiEdit`, `NotebookEdit` (path = `tool_input.file_path` or `tool_input.notebook_path`, made repo-relative):

1. Path is outside the repo → no output.
2. Path is inside `dist/` → no output.
3. Path starts with `notes/` → ask: `Changes a note file (notes/…). Notes are read-only without the owner's yes.`
4. Path is `publish.json` → ask: `Changes what the site shows (publish.json). New files need the owner's confirmation before they are shown.`
5. The file does not exist yet → ask: `Creates a new file: PATH. The owner must approve new files and folders.`

For `Bash` (command = `tool_input.command`):

6. Matches `\bgit\s+(push)\b[^;&|]*\bmain\b(?!-draft)` or `\bgit\s+(checkout|switch)\s+main\b(?!-draft)` or `\bgit\s+merge\b` or `\bgit\s+rebase\b(?![^;&|]*origin\/main-draft)` → ask: `Touches the main branch or merges/rebases. Only /release, run by the owner, may update main.`
7. Matches `\bgit\s+commit\b` while the current branch (`git rev-parse --abbrev-ref HEAD`) is not `main-draft` → ask: `Commit on branch BRANCH. Work must be committed on main-draft.`
8. Matches `\bgit\s+commit\b` and the command text contains `Co-Authored-By` or `Generated with` (case-insensitive) → `permissionDecision: "deny"`, reason `No AI attribution in commits.`
9. Matches a file-changing command: `(^|[;&|(]\s*|\s)(rm|rmdir|mv|cp|mkdir|touch|ln|git\s+mv|git\s+rm)\s` → extract the arguments that do not start with `-`; if every such argument resolves (relative to the repo root) inside `dist/`, `/tmp`, `/private/tmp`, `/var/folders` or `process.env.TMPDIR` → no output; otherwise ask: `File or folder operation: COMMAND (first 120 chars). The owner must approve creating, moving or deleting files.`
10. Command contains `>` or `>>` redirection to a path (regex `>{1,2}\s*([^\s&|;]+)`) whose target is inside `notes/` or is `publish.json` → ask with the matching reason from rules 3–4.

### `report-unpublished.mjs` (SessionStart)

Print plain text to stdout (it becomes context for Claude), nothing when all is fine except the branch line:

- `Branch: BRANCH` and, when it is not `main-draft`, the line `Switch to main-draft before making changes.`
- `Unpublished files under notes/ (hidden from the site; ask the owner before showing them):` followed by `- path` lines, for every file under `notes/` not listed in `publish.json`. Skip this block when there are none.
- `publish.json lists missing files:` + paths, when any listed path does not exist.
- `Uncommitted changes:` + `git status --porcelain` lines (max 20), when any.
- `Unpushed commits on main-draft: N`, when `git rev-list --count origin/main-draft..main-draft` > 0.

### `require-draft-push.mjs` (Stop)

- If `event.stop_hook_active` is true → exit 0 with no output (prevents loops).
- Collect: uncommitted changes (`git status --porcelain`, ignoring paths under `dist/`), unpushed commits (`git rev-list --count origin/main-draft..main-draft`, treat errors as 0), current branch.
- If there are uncommitted changes or unpushed commits → print `{"decision":"block","reason":"REASON"}` where REASON lists what is pending and ends with: `Commit the finished work in small, split commits (no AI attribution) and push main-draft. If the owner asked you not to commit yet, say so and stop.`
- Otherwise exit 0 with no output.

## 5. Slash commands (exact text)

### `.claude/commands/publish-file.md`

```markdown
---
description: Show a note on the site by adding it to publish.json (asks the owner first)
argument-hint: <notes/path.md> [folder id]
---

Add `$ARGUMENTS` to the site.

1. Check the file exists under `notes/` and is not already in `publish.json`. Stop and say so if either check fails.
2. Pick the folder: the folder id given in the arguments, otherwise propose the most fitting existing folder from `publish.json`.
3. Ask the owner exactly: "Show `<path>` on the site under <folder title>?" and wait for a yes. Do nothing before that.
4. After the yes: add `{ "path": "<path>", "added": "<now, ISO 8601 with +05:00>" }` at the end of that folder's `files`.
5. Run `npm run check`; fix errors.
6. Commit only `publish.json` with the message `Publish <file name>` and push `main-draft`.
```

### `.claude/commands/hide-file.md`

```markdown
---
description: Hide a note from the site by removing it from publish.json (asks the owner first)
argument-hint: <notes/path.md>
---

Hide `$ARGUMENTS` from the site. The file itself is not changed or deleted.

1. Check that `publish.json` lists the path. Stop and say so if not.
2. Run `grep -rl` over the other published notes for links to this file and tell the owner which notes link to it (those links will show as plain text).
3. Ask the owner: "Hide `<path>` from the site?" and wait for a yes.
4. After the yes: remove the entry from `publish.json`, run `npm run check`, commit only `publish.json` as `Hide <file name> from the site`, push `main-draft`.
```

### `.claude/commands/check-site.md`

```markdown
---
description: Build the site, run the tests and the site checker, and report problems
---

1. Run `npm test`, then `npm run check`.
2. Report in a short list: errors (with file and fix), warnings, hidden files.
3. Do not change any file. If something needs fixing, describe the fix and ask the owner.
```

### `.claude/commands/preview.md`

```markdown
---
description: Start the local preview of the site with rebuild on change
---

1. Start the preview server in the background with `npm run dev` (port 4321), or with the desktop app's preview using `.claude/launch.json` (configuration `site`).
2. Open http://127.0.0.1:4321 and tell the owner the URL.
3. Stop the server when the owner says they are done.
```

### `.claude/commands/push-draft.md`

```markdown
---
description: Commit finished work in small split commits and push main-draft
---

1. Make sure the current branch is `main-draft`.
2. Run `npm test` and `npm run check`; stop and report if either fails.
3. Look at `git status` and `git diff`. Group the changes into small, focused commits (one logical change each). Stage explicit paths only.
4. Commit each group with an English imperative message ≤ 72 characters. No AI attribution, no trailers.
5. `git pull --rebase origin main-draft`, then `git push origin main-draft`.
6. Report the commits you made.
```

### `.claude/commands/release.md`

```markdown
---
description: Release main-draft to main (owner only)
---

Only run this because the owner typed `/release`.

1. `git checkout main-draft && git pull --ff-only origin main-draft`.
2. Run `npm test` and `npm run check`; stop and report if either fails.
3. `git checkout main && git pull --ff-only origin main`.
4. `git merge --ff-only main-draft`. If fast-forward is not possible, stop and explain; do not create a merge commit without the owner's yes.
5. `git push origin main`, then `git checkout main-draft`.
6. Report which commits were released.
```

## 6. Skills (exact text)

### `.claude/skills/add-note/SKILL.md`

```markdown
---
name: add-note
description: Use when the owner wants to add a new note or a new folder of notes to this site. Covers asking for approval, creating the file without touching other notes, and publishing it only after confirmation.
---

# Adding a note

1. Ask the owner for approval to create the file, naming the exact path (`notes/<kebab-case-name>.md`). Wait for a yes.
2. Create the file with the content the owner gave, unchanged. If the owner wants tags, put them in frontmatter at the very top:
   `---` / `tags: [tag-one, tag-two]` / `---`. Tags may also appear inline as `#tag`.
3. The first `# ` heading is the note's title. Use `##` for sections and `###` for sub-sections; these build the "On this page" list. Answers and solutions go in `<details><summary>…</summary> … </details>`.
4. Link other notes with relative links: `[title](other-note.md)`. A bold text that exactly matches another published note's title becomes a link automatically.
5. Commit the new note alone (`Add note <file name>`) and push `main-draft`. It is still hidden.
6. Ask: "Show `notes/<file>.md` on the site under <folder>?" Publish only after a yes, using the steps of `/publish-file`.
7. A new folder on the site is a new entry in `publish.json` `folders` (`id`, `title`, `collapsed`, `files`); it also needs the owner's yes.
```

### `.claude/skills/build-site/SKILL.md`

```markdown
---
name: build-site
description: Use when changing how the site is built or rendered — the Markdown converter, the build script, templates, search index, SEO tags, sitemap or Vercel config of this repo.
---

# Building the site

- Pipeline: `publish.json` → `scripts/build.mjs` reads each listed note → `scripts/markdown.mjs` renders it (Notion-style HTML, TOC, sections, links, tags) → `src/templates/*.mjs` write the pages → `dist/` (with hashed `assets/site.<hash>.css|js`, `search-index.json`, `robots.txt`, `sitemap.xml` when `SITE_URL` or `VERCEL_PROJECT_PRODUCTION_URL` is set).
- Only listed notes are read and written. The build fails if `dist/` would contain a `.md` file, an unexpected file or an inline `style` attribute.
- Links to unpublished notes render as plain text and show as warnings in `npm run check`.
- URLs: `/`, `/notes/<slug>`, `/tags`, `/tags/<tag>`, `/dev`, 404. Vercel `cleanUrls` serves `notes/<slug>.html` at `/notes/<slug>`.
- After a change: `npm test`, `npm run check`, then look at the result with `npm run dev` on desktop and phone widths.
- Never add a dependency. Keep templates free of inline styles and scripts (CSP in `vercel.json`).
```

### `.claude/skills/design-system/SKILL.md`

```markdown
---
name: design-system
description: Use when changing the look of this site — colours, typography, spacing, layout, components, responsive behaviour or the Notion-style note rendering.
---

# Design system

- Tokens live in `src/assets/css/tokens.css`: background `#f5f8fd` (home), surface `#ffffff`, ink `#0f172a`, muted `#475569`, subtle `#64748b`, lines `#e6eaf1`/`#eef2f8`, blue `#1e6de6`, dark blue `#0f2f66`, soft blue `#eff6ff`, highlight `#dbeafe`; hero gradient `linear-gradient(135deg,#0f2f66,#1e6de6)` (home hero only).
- Notion palette for note content: text `#37352f`, inline code `#eb5757` on `rgba(135,131,120,.15)`, blocks `#f7f6f3`, table lines `#e9e9e7`.
- Fonts: system sans and system mono only. Radii: 8 / 12 / 16 / 20px. Max width 1520px; gutter 24px (16px on phones).
- Layout: sticky 64px header (brand "42 DevOps course", search, Notes · Tags · Dev); note page grid 260px sidebar · content (max 780px) · 220px "On this page"; below 1200px the right column folds into a "On this page" box above the note; below 900px the sidebar becomes a drawer; below 640px search opens full screen.
- Light only, minimal, no emoji, no decorative animation, focus rings visible, touch targets ≥ 44px.
- Files: `tokens.css` (variables, base), `layout.css` (shell, pages), `note.css` (prose), `search.css` (dialog).
```

## 7. `.claude/launch.json` (exact)

```json
{
  "version": "0.0.1",
  "configurations": [
    {
      "name": "site",
      "runtimeExecutable": "node",
      "runtimeArgs": ["scripts/serve.mjs", "--watch", "--port", "4321"],
      "port": 4321
    }
  ]
}
```

## 8. Test the hooks

Run each hook by hand with sample input (from the repo root):

```bash
echo '{"tool_name":"Edit","tool_input":{"file_path":"'"$PWD"'/notes/05-vim-va-tmux.md"},"cwd":"'"$PWD"'"}' | node .claude/hooks/confirm-protected.mjs   # → ask (note file)
echo '{"tool_name":"Write","tool_input":{"file_path":"'"$PWD"'/scripts/new.mjs"},"cwd":"'"$PWD"'"}' | node .claude/hooks/confirm-protected.mjs        # → ask (new file)
echo '{"tool_name":"Edit","tool_input":{"file_path":"'"$PWD"'/scripts/build.mjs"},"cwd":"'"$PWD"'"}' | node .claude/hooks/confirm-protected.mjs      # → no output
echo '{"tool_name":"Bash","tool_input":{"command":"rm -rf dist"},"cwd":"'"$PWD"'"}' | node .claude/hooks/confirm-protected.mjs                      # → no output
echo '{"tool_name":"Bash","tool_input":{"command":"git mv notes/a.md notes/b.md"},"cwd":"'"$PWD"'"}' | node .claude/hooks/confirm-protected.mjs     # → ask
echo '{"tool_name":"Bash","tool_input":{"command":"git push origin main"},"cwd":"'"$PWD"'"}' | node .claude/hooks/confirm-protected.mjs             # → ask
echo '{"tool_name":"Bash","tool_input":{"command":"git push origin main-draft"},"cwd":"'"$PWD"'"}' | node .claude/hooks/confirm-protected.mjs       # → no output
echo '{"hook_event_name":"SessionStart","cwd":"'"$PWD"'"}' | node .claude/hooks/report-unpublished.mjs                                             # → Branch: main-draft
echo '{"hook_event_name":"Stop","stop_hook_active":true,"cwd":"'"$PWD"'"}' | node .claude/hooks/require-draft-push.mjs                              # → no output
```

Every "ask" output must be valid JSON (`| node -e "JSON.parse(require('fs').readFileSync(0,'utf8'))"`).

## Commits

1. `Add project CLAUDE.md` — `CLAUDE.md`
2. `Add git and publishing rules for Claude Code` — `.claude/rules/git.md`, `.claude/rules/publishing.md`
3. `Add content protection, design and code rules` — the other three rule files
4. `Add hook that asks before changing protected files` — `.claude/hooks/confirm-protected.mjs`
5. `Add session start and stop hooks` — `report-unpublished.mjs`, `require-draft-push.mjs`
6. `Add Claude Code settings with hooks and permissions` — `.claude/settings.json`
7. `Add publish and hide slash commands` — `publish-file.md`, `hide-file.md`
8. `Add check, preview, push and release commands` — the other four commands
9. `Add Claude Code skills for notes, build and design` — the three `SKILL.md` files
10. `Add preview launch config` — `.claude/launch.json`

Then `git pull --rebase origin main-draft && git push origin main-draft`.

Commit the hook scripts (4, 5) before `settings.json` (6), so the hooks are never registered without their scripts.

## Done when

- All hook tests in step 8 give the expected result.
- `node -e "JSON.parse(require('fs').readFileSync('.claude/settings.json'));JSON.parse(require('fs').readFileSync('.claude/launch.json'))"` exits 0.
- `git ls-files .claude | wc -l` prints `19` (5 rules, 3 hooks, 6 commands, 3 skills, `settings.json`, `launch.json`) and `settings.local.json` is not listed.
