import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

function git(root, args) {
  try {
    return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trimEnd();
  } catch {
    return '';
  }
}

const walk = (dir, base) =>
  fs.existsSync(dir)
    ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
        const full = path.join(dir, e.name);
        return e.isDirectory() ? walk(full, base) : [path.relative(base, full).split(path.sep).join('/')];
      })
    : [];

try {
  let event = {};
  try {
    event = JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
  } catch {
    event = {};
  }
  const root = path.resolve(process.env.CLAUDE_PROJECT_DIR || event.cwd || process.cwd());
  const lines = [];

  const branch = git(root, ['rev-parse', '--abbrev-ref', 'HEAD']);
  lines.push(`Branch: ${branch || 'unknown'}`);
  if (branch !== 'main-draft') lines.push('Switch to main-draft before making changes.');

  let listed = [];
  try {
    const list = JSON.parse(fs.readFileSync(path.join(root, 'publish.json'), 'utf8'));
    listed = (list.folders || []).flatMap((f) => (f.files || []).map((x) => x.path));
  } catch {
    listed = [];
  }
  const unpublished = walk(path.join(root, 'notes'), root).filter((p) => !listed.includes(p)).sort();
  if (unpublished.length) {
    lines.push('Unpublished files under notes/ (hidden from the site; ask the owner before showing them):');
    for (const p of unpublished) lines.push(`- ${p}`);
  }
  const missing = listed.filter((p) => !fs.existsSync(path.join(root, p)));
  if (missing.length) {
    lines.push('publish.json lists missing files:');
    for (const p of missing) lines.push(`- ${p}`);
  }
  const status = git(root, ['status', '--porcelain']).split('\n').filter(Boolean);
  if (status.length) {
    lines.push('Uncommitted changes:');
    lines.push(...status.slice(0, 20));
  }
  const ahead = Number(git(root, ['rev-list', '--count', 'origin/main-draft..main-draft']) || 0);
  if (ahead > 0) lines.push(`Unpushed commits on main-draft: ${ahead}`);

  process.stdout.write(`${lines.join('\n')}\n`);
} catch {
  process.exitCode = 0;
}
