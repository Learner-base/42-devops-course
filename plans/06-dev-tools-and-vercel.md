# Plan 06 — Dev tools, checks and Vercel config

Read `plans/00-index.md` first. Plan 05 must be finished. This plan adds the local preview server, the site checker, `package.json` and `vercel.json`. Do not deploy and do not run any `vercel` command: the owner deploys.

## Files

| File | Purpose |
| --- | --- |
| `package.json` | scripts only, no dependencies |
| `vercel.json` | build command, output folder, clean URLs, headers |
| `scripts/serve.mjs` | local preview of `dist/`, with optional rebuild on change |
| `scripts/check.mjs` | validates the publish list, links and the built output |

## 1. `package.json` (exact)

```json
{
  "name": "42-devops-course",
  "version": "1.0.0",
  "private": true,
  "description": "Notes from the 42.uz DevOps course, published as a static site.",
  "author": "Muxsinjon Maxsudovich <mxsnjon@gmail.com> (https://www.muxsinjon.uz)",
  "homepage": "https://www.muxsinjon.uz",
  "license": "UNLICENSED",
  "type": "module",
  "engines": { "node": ">=20" },
  "scripts": {
    "build": "node scripts/build.mjs",
    "check": "node scripts/check.mjs",
    "serve": "node scripts/serve.mjs",
    "dev": "node scripts/serve.mjs --watch",
    "test": "node --test tests/"
  }
}
```

No `dependencies`, no `devDependencies`, no lock file.

## 2. `vercel.json` (exact)

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "framework": null,
  "buildCommand": "node scripts/build.mjs",
  "outputDirectory": "dist",
  "cleanUrls": true,
  "trailingSlash": false,
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "Content-Security-Policy", "value": "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-src https://www.muxsinjon.uz https://muxsinjon.uz; object-src 'none'; base-uri 'self'; form-action 'none'; frame-ancestors 'self'; upgrade-insecure-requests" },
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" },
        { "key": "X-Frame-Options", "value": "SAMEORIGIN" },
        { "key": "Permissions-Policy", "value": "camera=(), microphone=(), geolocation=(), payment=(), usb=()" }
      ]
    },
    {
      "source": "/assets/site.(.*)",
      "headers": [ { "key": "Cache-Control", "value": "public, max-age=31536000, immutable" } ]
    },
    {
      "source": "/assets/(favicon.svg|og.png)",
      "headers": [ { "key": "Cache-Control", "value": "public, max-age=86400" } ]
    },
    {
      "source": "/search-index.json",
      "headers": [ { "key": "Cache-Control", "value": "public, max-age=0, must-revalidate" } ]
    }
  ]
}
```

Notes for the owner (put them in the commit message body, not in a file): Vercel runs `node scripts/build.mjs`; the production domain is read from `VERCEL_PROJECT_PRODUCTION_URL`, or from `SITE_URL` if set in the project's environment variables.

## 3. `scripts/serve.mjs`

- `node scripts/serve.mjs [--watch] [--port N]`. Port: `--port`, else `process.env.PORT`, else `4321`. Host `127.0.0.1`.
- On start: run `build()` from `./build.mjs` (catch and print errors; if the first build fails and `dist/` does not exist, exit 1).
- `--watch`: watch `notes/`, `src/`, `scripts/` (recursive `fs.watch`) and the files `publish.json`, `src/site.json`. Debounce 150 ms, then rebuild; print `rebuilt in T ms` or the error (never exit on a rebuild error). Ignore events for `dist/` and for editor temp files (names starting with `.` or ending with `~`, `.swp`, `.tmp`).
- Request handling (mirror Vercel `cleanUrls` + `trailingSlash: false`):
  1. Only `GET` and `HEAD`; others → 405.
  2. Decode the path; reject (400) when it contains `..`, `\0` or a backslash.
  3. `/` → `dist/index.html`.
  4. Path ending in `/` (not `/`) → 308 redirect to the path without the slash (keep the query).
  5. Path ending in `.html` → 308 redirect to the path without `.html` (`/index.html` → `/`).
  6. If `dist + path` is a file → serve it. Else if `dist + path + '.html'` is a file → serve it. Else → `dist/404.html` with status 404.
- Headers: `Content-Type` from a map (`.html` `text/html; charset=utf-8`, `.css` `text/css; charset=utf-8`, `.js` `text/javascript; charset=utf-8`, `.json` `application/json; charset=utf-8`, `.svg` `image/svg+xml`, `.png` `image/png`, `.xml` `application/xml; charset=utf-8`, `.txt` `text/plain; charset=utf-8`, other `application/octet-stream`); `Cache-Control: no-store`; plus every header of the `"/(.*)"` rule in `vercel.json`, read from the file at start (so CSP problems show up locally). Stream files with `fs.createReadStream`.
- Print `Serving dist/ at http://127.0.0.1:PORT` (and `watching for changes` with `--watch`). Stop cleanly on `SIGINT`.

## 4. `scripts/check.mjs`

`node scripts/check.mjs` → exit 0 when there are no errors, 1 otherwise. Steps:

1. `loadPublishList` + `validatePublishList` → errors.
2. **Hidden files report (info):** every file under `notes/` (recursive) not listed in `publish.json`, printed as `hidden: notes/…` (sorted). Also every non-`.md` file under `notes/`.
3. **Build** into `fs.mkdtempSync(os.tmpdir() + '/devops-check-')` with `siteUrl: 'https://example.test'`; any thrown error → error. Every build warning → warning (unpublished or missing note links).
4. **Output links:** for each HTML file in the output, find every `href="…"` and `src="…"`:
   - starting with `/` (not `//`): strip `?query` and `#hash`; must map to an output file with the same rules as `serve.mjs` step 6 (without the 404 fallback) → otherwise error `FILE: broken link HREF`;
   - starting with `#` (and not just `#`): an element with that `id` must exist in the same file → otherwise error;
   - `/path#hash` to another page: the target page must contain `id="hash"` → otherwise error;
   - external links are not fetched.
5. **Output content:** no `.md` files, no `style="` attributes, every page has exactly one `<h1`, a `<title>`, a `<meta name="description"`, `<meta name="author" content="Muxsinjon Maxsudovich">`, and `lang="en"` on `<html>` → errors otherwise. Every note page has `<article class="prose" lang="uz">`.
6. **Search index:** parses, `v === 1`, one entry per published note, every `u` exists as a page.
7. Remove the temp folder. Print each line as `error: …`, `warning: …`, `hidden: …`, then a summary `check: E errors, W warnings, H hidden files`.

## Commits

1. `Add package.json with build, check, serve and test scripts`
2. `Add Vercel config with clean URLs and security headers`
3. `Add local preview server`
4. `Add site checker`

Then `git pull --rebase origin main-draft && git push origin main-draft`.

## Done when

- `npm run build`, `npm test` and `npm run check` all exit 0 (`check` prints `hidden:` lines only for files that are really unpublished — currently none — and 0 errors).
- `node scripts/serve.mjs --port 4321` serves: `curl -sI http://127.0.0.1:4321/` → 200 with the CSP header; `/notes/08-systemd-va-service-fayllar` → 200; `/notes/08-systemd-va-service-fayllar.html` → 308; `/nope` → 404 with the 404 page; `curl -sI --path-as-is http://127.0.0.1:4321/../package.json` → 400. Stop the server afterwards.
- `node -e "JSON.parse(require('fs').readFileSync('vercel.json'))"` exits 0.
