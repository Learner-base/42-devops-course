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
