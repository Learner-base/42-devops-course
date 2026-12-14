# What the site shows

- `publish.json` is the only source of what appears on the site. The build copies nothing else to `dist/`.
- Files are listed one by one, so one file of a folder can be shown while the rest of that folder stays hidden.
- Files not in `publish.json` (secrets, drafts, `README.md`, `.gitignore`, anything else) are never shown, linked, indexed or copied.
- When you create a new file or folder (after the owner approved creating it), do not add it to `publish.json`. Ask the owner, naming the path and the folder it would appear in: "Show `notes/x.md` on the site under <folder>?" Add it only after a clear yes, with `added` set to the current date-time in ISO 8601 with offset `+05:00`.
- Removing an entry from `publish.json` also needs the owner's yes.
- After any change to `publish.json`, run `npm run check` and fix every error before committing.
