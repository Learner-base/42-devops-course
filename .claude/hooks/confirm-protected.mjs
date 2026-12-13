import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const NOTE_REASON = (p) => `Changes a note file (${p}). Notes are read-only without the owner's yes.`;
const PUBLISH_REASON = "Changes what the site shows (publish.json). New files need the owner's confirmation before they are shown.";

function out(decision, reason) {
  process.stdout.write(
    JSON.stringify({ hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: decision, permissionDecisionReason: reason } }),
  );
}

function git(root, args) {
  try {
    return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch {
    return '';
  }
}

function rel(root, p) {
  const abs = path.resolve(root, p);
  const r = path.relative(root, abs);
  if (r.startsWith('..') || path.isAbsolute(r)) return null;
  return r.split(path.sep).join('/');
}

function checkFile(root, filePath) {
  const r = rel(root, filePath);
  if (r === null) return;
  if (r === 'dist' || r.startsWith('dist/')) return;
  if (r.startsWith('notes/')) return out('ask', NOTE_REASON(r));
  if (r === 'publish.json') return out('ask', PUBLISH_REASON);
  if (!fs.existsSync(path.resolve(root, filePath))) return out('ask', `Creates a new file: ${r}. The owner must approve new files and folders.`);
}

function insideSafe(root, arg) {
  const abs = path.resolve(root, arg.replace(/^["']|["']$/g, '').replace(/^~(?=\/|$)/, os.homedir()));
  const safe = [path.join(root, 'dist'), '/tmp', '/private/tmp', '/var/folders', '/private/var/folders'];
  if (process.env.TMPDIR) safe.push(path.resolve(process.env.TMPDIR));
  return safe.some((s) => abs === s || abs.startsWith(s.endsWith('/') ? s : `${s}/`));
}

function checkBash(root, cmd) {
  if (
    /\bgit\s+(push)\b[^;&|]*\bmain\b(?!-draft)/.test(cmd) ||
    /\bgit\s+(checkout|switch)\s+main\b(?!-draft)/.test(cmd) ||
    /\bgit\s+merge\b/.test(cmd) ||
    /\bgit\s+rebase\b(?![^;&|]*origin\/main-draft)/.test(cmd)
  ) {
    return out('ask', 'Touches the main branch or merges/rebases. Only /release, run by the owner, may update main.');
  }
  if (/\bgit\s+commit\b/.test(cmd)) {
    const branch = git(root, ['rev-parse', '--abbrev-ref', 'HEAD']);
    if (branch && branch !== 'main-draft') return out('ask', `Commit on branch ${branch}. Work must be committed on main-draft.`);
    if (/co-authored-by|generated with/i.test(cmd)) return out('deny', 'No AI attribution in commits.');
  }
  const fileOp = /(^|[;&|(]\s*|\s)(rm|rmdir|mv|cp|mkdir|touch|ln|git\s+mv|git\s+rm)\s/;
  if (fileOp.test(cmd)) {
    const segments = cmd.split(/&&|\|\||[;|\n]/);
    const targets = [];
    for (const seg of segments) {
      const m = /(?:^|\(|\s)(rm|rmdir|mv|cp|mkdir|touch|ln|git\s+mv|git\s+rm)\s+(.*)$/.exec(seg.trim());
      if (!m) continue;
      for (const a of m[2].split(/\s+/)) if (a && !a.startsWith('-') && !/^[<>]/.test(a)) targets.push(a);
    }
    if (!targets.length || !targets.every((a) => insideSafe(root, a))) {
      return out('ask', `File or folder operation: ${cmd.slice(0, 120)}. The owner must approve creating, moving or deleting files.`);
    }
  }
  for (const m of cmd.matchAll(/>{1,2}\s*([^\s&|;]+)/g)) {
    const r = rel(root, m[1].replace(/^["']|["']$/g, ''));
    if (r === null) continue;
    if (r.startsWith('notes/')) return out('ask', NOTE_REASON(r));
    if (r === 'publish.json') return out('ask', PUBLISH_REASON);
  }
}

try {
  const event = JSON.parse(fs.readFileSync(0, 'utf8') || '{}');
  const root = path.resolve(process.env.CLAUDE_PROJECT_DIR || event.cwd || process.cwd());
  const input = event.tool_input || {};
  if (['Write', 'Edit', 'MultiEdit', 'NotebookEdit'].includes(event.tool_name)) {
    const p = input.file_path || input.notebook_path;
    if (p) checkFile(root, p);
  } else if (event.tool_name === 'Bash' && typeof input.command === 'string') {
    checkBash(root, input.command);
  }
} catch {
  process.exitCode = 0;
}
