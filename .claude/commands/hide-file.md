---
description: Hide a note from the site by removing it from publish.json (asks the owner first)
argument-hint: <notes/path.md>
---

Hide `$ARGUMENTS` from the site. The file itself is not changed or deleted.

1. Check that `publish.json` lists the path. Stop and say so if not.
2. Run `grep -rl` over the other published notes for links to this file and tell the owner which notes link to it (those links will show as plain text).
3. Ask the owner: "Hide `<path>` from the site?" and wait for a yes.
4. After the yes: remove the entry from `publish.json`, run `npm run check`, commit only `publish.json` as `Hide <file name> from the site`, push `main-draft`.
