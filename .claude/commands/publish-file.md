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
