---
description: Release main-draft to main (owner only)
---

Only run this because the owner typed `/release`.

1. `git checkout main-draft && git pull --ff-only origin main-draft`.
2. Run `npm test` and `npm run check`; stop and report if either fails.
3. `git checkout main && git pull --ff-only origin main`.
4. `git merge --ff-only main-draft`. If fast-forward is not possible, stop and explain; do not create a merge commit without the owner's yes.
5. `git push origin main`, then `git checkout main-draft`.
6. Report which commits were released.
