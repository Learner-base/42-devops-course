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
