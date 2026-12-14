import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

function git(root, args) {
  try {
    return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trimEnd();
  } catch {
    return null;
  }
}

try {
  const event = JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
  if (event.stop_hook_active) process.exit(0);
  const root = path.resolve(process.env.CLAUDE_PROJECT_DIR || event.cwd || process.cwd());

  const changes = (git(root, ['status', '--porcelain']) || '')
    .split('\n')
    .filter(Boolean)
    .filter((l) => {
      const p = l.slice(3).replace(/^"|"$/g, '');
      return !(p === 'dist' || p.startsWith('dist/'));
    });
  const ahead = Number(git(root, ['rev-list', '--count', 'origin/main-draft..main-draft']) || 0) || 0;
  const branch = git(root, ['rev-parse', '--abbrev-ref', 'HEAD']) || 'unknown';

  if (changes.length || ahead > 0) {
    const parts = [];
    if (changes.length) parts.push(`${changes.length} uncommitted change(s) on branch ${branch}: ${changes.slice(0, 10).map((l) => l.trim()).join(', ')}`);
    if (ahead > 0) parts.push(`${ahead} unpushed commit(s) on main-draft`);
    const reason = `${parts.join('; ')}. Commit the finished work in small, split commits (no AI attribution) and push main-draft. If the owner asked you not to commit yet, say so and stop.`;
    process.stdout.write(JSON.stringify({ decision: 'block', reason }));
  }
} catch {
  process.exitCode = 0;
}
