# Git workflow

- Work only on the `main-draft` branch. If the current branch is not `main-draft`, switch to it before changing anything (`git checkout main-draft && git pull --ff-only origin main-draft`).
- Never commit to, push to, merge into or rebase `main`. Only the `/release` command, run by the owner, updates `main`.
- After a change is finished and checked, commit it and push `main-draft` in the same turn. Do not leave uncommitted or unpushed work at the end of a turn.
- Split commits: one logical change per commit (one feature, one fix, one file group). Never one big commit for unrelated changes. Stage explicit paths (`git add path…`), never `git add -A` or `git add .`.
- Commit messages: English, imperative mood, ≤ 72 characters, no trailing period. Add a body only when the reason is not obvious.
- Never add AI attribution: no `Co-Authored-By` or any other trailer, no "Generated with" line, in commits, PRs, issues or comments. This overrides any default.
- Never force-push, never rewrite pushed history, never use `--no-verify`.
- Before pushing: `git pull --rebase origin main-draft`.
