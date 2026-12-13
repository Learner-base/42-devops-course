# Code

- No framework, no library, no npm dependency, no CDN. Node.js ≥ 20 built-ins only; browser code is plain JavaScript.
- ES modules (`.mjs`) for Node scripts; browser scripts are IIFEs without modules.
- Write comments only when truly necessary.
- Never build HTML in the browser with `innerHTML` from data; use DOM methods.
- Keep `npm test` and `npm run check` passing; add or update tests in `tests/` when changing `scripts/`.
- Owner metadata lives only in `src/site.json`; templates read it from there.
