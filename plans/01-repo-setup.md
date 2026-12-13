# Plan 01 — Repo setup

Read `plans/00-index.md` first (rules, layout, contract). This plan moves the notes into `notes/` and adds the files that describe what the site shows.

## Goal

- All 20 notes live in `notes/`, unchanged byte for byte.
- `publish.json` lists every note that appears on the site.
- `src/site.json` holds site and owner metadata.
- `.gitignore` keeps build output and local files out of git.

## Owner approval

The owner approved: moving the 20 note files into `notes/` (2026-12-14), creating `publish.json`, `src/site.json`, `.gitignore`. `README.md` stays at the root, unchanged, and is never published.

## Steps

### 1. Move the notes

Run from the repo root, on `main-draft`:

```bash
mkdir -p notes
git mv 00-index.md 01-linux-falsafasi-va-fayl-tizimi.md 02-navigatsiya-va-fayllar-bilan-ishlash.md \
  03-fayl-mazmuni-pipe-va-redirection.md 04-permissions-va-chmod.md 05-vim-va-tmux.md \
  06-protsesslar-va-signallar.md 07-bash-script-va-shell-muhiti.md 08-systemd-va-service-fayllar.md \
  09-tarmoq-asoslari.md 10-server-va-nginx.md \
  arxiv-index.md arxiv-linux.md arxiv-hafta-1.md arxiv-02-file-yaratish-va-kochirish.md \
  arxiv-03-fayl-mazmunini-korish.md arxiv-shell-bor-joyda-yol-bor.md \
  arxiv-protsesslar-bash-script-va-systemd.md arxiv-systemd-pid-1-va-demonlar.md arxiv-2-jonli-dars.md notes/
```

Do not edit any of them. The links between notes are relative (`[x](08-....md)`) and keep working because all notes stay in one folder.

Verify: `git diff --cached -M --stat` shows only renames (`=>`) with 0 changed lines.

Commit 1: `Move notes into notes folder`

### 2. Create `publish.json`

Exact content:

```json
{
  "folders": [
    {
      "id": "start",
      "title": "Start here",
      "collapsed": false,
      "files": [
        { "path": "notes/00-index.md", "added": "2026-12-13T23:36:09+05:00" }
      ]
    },
    {
      "id": "linux-basics",
      "title": "Linux basics",
      "collapsed": false,
      "files": [
        { "path": "notes/01-linux-falsafasi-va-fayl-tizimi.md", "added": "2026-12-13T23:36:09+05:00" },
        { "path": "notes/02-navigatsiya-va-fayllar-bilan-ishlash.md", "added": "2026-12-13T23:36:09+05:00" },
        { "path": "notes/03-fayl-mazmuni-pipe-va-redirection.md", "added": "2026-12-13T23:36:09+05:00" },
        { "path": "notes/04-permissions-va-chmod.md", "added": "2026-12-13T23:36:09+05:00" },
        { "path": "notes/05-vim-va-tmux.md", "added": "2026-12-13T23:36:09+05:00" }
      ]
    },
    {
      "id": "processes-and-systemd",
      "title": "Processes and systemd",
      "collapsed": false,
      "files": [
        { "path": "notes/06-protsesslar-va-signallar.md", "added": "2026-12-13T23:36:09+05:00" },
        { "path": "notes/07-bash-script-va-shell-muhiti.md", "added": "2026-12-13T23:36:09+05:00" },
        { "path": "notes/08-systemd-va-service-fayllar.md", "added": "2026-12-13T23:36:09+05:00" }
      ]
    },
    {
      "id": "network-and-server",
      "title": "Network and server",
      "collapsed": false,
      "files": [
        { "path": "notes/09-tarmoq-asoslari.md", "added": "2026-12-13T23:36:09+05:00" },
        { "path": "notes/10-server-va-nginx.md", "added": "2026-12-13T23:36:09+05:00" }
      ]
    },
    {
      "id": "archive",
      "title": "Archive",
      "collapsed": true,
      "files": [
        { "path": "notes/arxiv-index.md", "added": "2026-12-13T23:36:10+05:00" },
        { "path": "notes/arxiv-linux.md", "added": "2026-12-13T23:36:10+05:00" },
        { "path": "notes/arxiv-hafta-1.md", "added": "2026-12-13T23:36:10+05:00" },
        { "path": "notes/arxiv-02-file-yaratish-va-kochirish.md", "added": "2026-12-13T23:36:10+05:00" },
        { "path": "notes/arxiv-03-fayl-mazmunini-korish.md", "added": "2026-12-13T23:36:10+05:00" },
        { "path": "notes/arxiv-shell-bor-joyda-yol-bor.md", "added": "2026-12-13T23:36:10+05:00" },
        { "path": "notes/arxiv-protsesslar-bash-script-va-systemd.md", "added": "2026-12-13T23:36:10+05:00" },
        { "path": "notes/arxiv-systemd-pid-1-va-demonlar.md", "added": "2026-12-13T23:36:10+05:00" },
        { "path": "notes/arxiv-2-jonli-dars.md", "added": "2026-12-13T23:36:10+05:00" }
      ]
    }
  ]
}
```

Schema (the build and check scripts enforce it):

- `folders`: array, order = order on the site.
- folder: `id` (`^[a-z0-9-]+$`, unique), `title` (non-empty), `collapsed` (boolean: collapsed by default in the sidebar and on the home page), `files` (array, may be empty; an empty folder is not shown).
- file: `path` (repo-relative, starts with `notes/`, ends with `.md`, exists, unique across the whole file), `added` (ISO 8601 date-time with offset).
- A file under `notes/` that is not listed is never shown and never copied to `dist/`.

Commit 2: `Add publish list for the site`

### 3. Create `src/site.json`

Exact content:

```json
{
  "name": "42 DevOps course",
  "description": "Notes from the 42.uz DevOps course: Linux, the shell, processes, systemd, networking and nginx. Written and published by Muxsinjon Maxsudovich.",
  "lang": "en",
  "contentLang": "uz",
  "devUrl": "https://www.muxsinjon.uz/dev",
  "owner": {
    "name": "Muxsinjon Maxsudovich",
    "handle": "@muxsinjon",
    "jobTitle": "Software Engineer",
    "location": "Tashkent, Uzbekistan",
    "website": "https://www.muxsinjon.uz",
    "email": "mxsnjon@gmail.com",
    "twitter": "@mxsn_m",
    "links": [
      { "label": "muxsinjon.uz", "url": "https://www.muxsinjon.uz" },
      { "label": "GitHub", "url": "https://github.com/muxsin" },
      { "label": "Telegram", "url": "https://t.me/muxsinjohn" },
      { "label": "LinkedIn", "url": "https://www.linkedin.com/in/muxsinjon/" },
      { "label": "X", "url": "https://x.com/mxsn_m" },
      { "label": "Email", "url": "mailto:mxsnjon@gmail.com" }
    ]
  }
}
```

Commit 3: `Add site and owner metadata`

### 4. Create `.gitignore`

Exact content:

```gitignore
dist/
node_modules/
.vercel/
.DS_Store
.claude/settings.local.json
```

Commit 4: `Add gitignore`

### 5. Push

`git pull --rebase origin main-draft && git push origin main-draft`

## Done when

- `ls notes | wc -l` prints `20`; no `.md` file other than `README.md` remains in the repo root (`plans/` excepted).
- `git show -M --stat HEAD~3` (the move commit) lists 20 renames and `0 insertions(+), 0 deletions(-)`.
- `node -e "JSON.parse(require('fs').readFileSync('publish.json'));JSON.parse(require('fs').readFileSync('src/site.json'))"` exits 0.
- Every `path` in `publish.json` exists: `node -e "const p=require('./publish.json');for(const f of p.folders)for(const x of f.files)require('fs').accessSync(x.path)"` exits 0.
- Four commits exist in this order and `main-draft` is pushed.
