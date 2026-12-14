# 42 DevOps course notes

Static site that publishes Muxsinjon Maxsudovich's notes from the 42.uz DevOps course (Linux, the shell, processes, systemd, networking, nginx). Styled like wiki.42.uz, notes rendered like Notion. Plain Node.js, no dependencies.

## Quick start

Requires Node.js ≥ 20.

```bash
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | build, serve on http://127.0.0.1:4321, rebuild on change |
| `npm run build` | build `dist/` from the notes listed in `publish.json` |
| `npm run check` | validate `publish.json`, links, built output and the codebase map |
| `npm test` | run the tests |

## Docs

- [Architecture](docs/architecture.md) — build pipeline, `publish.json`, pages, deploy
- [Workflow and rules](docs/workflow.md) — branches, commits, publishing notes, checks
- [Claude Code harness](docs/claude-harness.md) — rules, skills, slash commands, hooks
- [Codebase map](docs/codebase-map.md) — every file with a one-line description

## Owner

Muxsinjon Maxsudovich — https://www.muxsinjon.uz
