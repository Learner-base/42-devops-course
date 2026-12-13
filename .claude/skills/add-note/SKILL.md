---
name: add-note
description: Use when the owner wants to add a new note or a new folder of notes to this site. Covers asking for approval, creating the file without touching other notes, and publishing it only after confirmation.
---

# Adding a note

1. Ask the owner for approval to create the file, naming the exact path (`notes/<kebab-case-name>.md`). Wait for a yes.
2. Create the file with the content the owner gave, unchanged. If the owner wants tags, put them in frontmatter at the very top:
   `---` / `tags: [tag-one, tag-two]` / `---`. Tags may also appear inline as `#tag`.
3. The first `# ` heading is the note's title. Use `##` for sections and `###` for sub-sections; these build the "On this page" list. Answers and solutions go in `<details><summary>…</summary> … </details>`.
4. Link other notes with relative links: `[title](other-note.md)`. A bold text that exactly matches another published note's title becomes a link automatically.
5. Commit the new note alone (`Add note <file name>`) and push `main-draft`. It is still hidden.
6. Ask: "Show `notes/<file>.md` on the site under <folder>?" Publish only after a yes, using the steps of `/publish-file`.
7. A new folder on the site is a new entry in `publish.json` `folders` (`id`, `title`, `collapsed`, `files`); it also needs the owner's yes.
