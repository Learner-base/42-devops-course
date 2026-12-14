# Design

- Light mode only. No dark theme, no theme switcher, no `prefers-color-scheme` rules.
- Container max width 1520px. Layout like wiki.42.uz: notes sidebar left, note in the centre, "On this page" list right; tags, related notes, "Linked from" and previous/next at the bottom.
- Colours only from `src/assets/css/tokens.css` (taken from evlt.vercel.app). The blue gradient is used only in the home hero.
- Note content looks like Notion: toggles, quotes, tables, code blocks with Copy, red inline code.
- Minimal and focused on learning: no animations beyond short transitions, no banners, no pop-ups, no emoji, no web fonts.
- UI text in English. Note text is shown exactly as written.
- Every page works from 360px wide; touch targets ≥ 44px on phones; text contrast ≥ 4.5:1.
- No inline `style` attributes and no inline scripts (the CSP blocks them).
