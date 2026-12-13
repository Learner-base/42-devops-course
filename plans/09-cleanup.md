# Plan 09 — Cleanup

Read `plans/00-index.md` first. Plan 08 must be finished and every check must have passed. This plan removes the implementation plans from the repo. The owner asked for this cleanup when the plans were written (2026-12-14); it is the last step of the project.

## Steps

1. `git checkout main-draft && git pull --ff-only origin main-draft`.
2. Confirm the work is complete: `npm test` and `npm run check` pass, and `git status --porcelain` is empty. If anything fails, stop here: do not delete the plans; report what failed.
3. Make sure nothing outside `plans/` refers to the plans: `grep -rn "plans/" --exclude-dir=.git --exclude-dir=dist --exclude-dir=plans .` must print nothing except the line in `.claude/rules/content-protection.md` that says "Approved plans in `plans/` count as approval…". Remove that one bullet from `.claude/rules/content-protection.md` (the folder will no longer exist), and commit it alone: `Remove plans reference from content protection rule`.
4. Delete the plans folder with git (the content-protection hook will ask the owner to approve this `git rm`; the owner already requested it, so approve and continue):

   ```bash
   git rm -r plans
   ```

   `plans/` contains exactly: `00-index.md`, `01-repo-setup.md`, `02-markdown-converter.md`, `03-templates-and-css.md`, `04-browser-js.md`, `05-build-script.md`, `06-dev-tools-and-vercel.md`, `07-claude-code-setup.md`, `08-final-testing.md`, `09-cleanup.md`. Delete nothing else.
5. Commit: `Remove implementation plans`.
6. `git pull --rebase origin main-draft && git push origin main-draft`.
7. Delete any leftover temporary folders created by earlier plans under `$TMPDIR` whose names start with `devops-site-`, `devops-check-`, `site-preview`, `tagtest` (outside the repo; no commit needed).

## Done when

- `ls plans` fails (folder gone) and `git ls-files plans` prints nothing.
- `npm test` and `npm run check` still pass.
- `git status --porcelain` is empty and `git log origin/main-draft -1 --format=%s` prints `Remove implementation plans`.
- `main` is untouched (no commit from this project was pushed to `main`).
