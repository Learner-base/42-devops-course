---
description: Commit finished work in small split commits and push main-draft
---

1. Make sure the current branch is `main-draft`.
2. Run `npm test` and `npm run check`; stop and report if either fails.
3. Look at `git status` and `git diff`. Group the changes into small, focused commits (one logical change each). Stage explicit paths only.
4. Commit each group with an English imperative message ≤ 72 characters. No AI attribution, no trailers.
5. `git pull --rebase origin main-draft`, then `git push origin main-draft`.
6. Report the commits you made.
