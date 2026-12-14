import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { build, loadPublishList, validatePublishList } from './build.mjs';

export function checkCodebaseMap(mapText, files) {
  const errors = [];
  const entries = [...mapText.matchAll(/^\s*[-*]\s+`([^`]+)`/gm)].map((m) => m[1]);
  const dirs = entries.filter((e) => e.endsWith('/'));
  const exact = new Set(entries.filter((e) => !e.endsWith('/')));
  for (const f of files) {
    if (!exact.has(f) && !dirs.some((d) => f.startsWith(d))) errors.push(`docs/codebase-map.md: missing ${f}`);
  }
  const fileSet = new Set(files);
  for (const e of exact) if (!fileSet.has(e)) errors.push(`docs/codebase-map.md: lists ${e}, which does not exist`);
  for (const d of dirs) if (!files.some((f) => f.startsWith(d))) errors.push(`docs/codebase-map.md: lists ${d}, which has no files`);
  return errors;
}

function repoFiles(root) {
  const out = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], { cwd: root, encoding: 'utf8' });
  return out.split('\0').filter((p) => p && fs.existsSync(path.join(root, p)));
}

async function main() {
  const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
  const errors = [];
  const warnings = [];
  const hidden = [];

  try {
    const mapText = fs.readFileSync(path.join(root, 'docs', 'codebase-map.md'), 'utf8');
    errors.push(...checkCodebaseMap(mapText, repoFiles(root)));
  } catch (err) {
    errors.push(`docs/codebase-map.md: ${err.message}`);
  }

  const walk = (dir, base = dir) =>
    fs.existsSync(dir)
      ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
          const full = path.join(dir, e.name);
          return e.isDirectory() ? walk(full, base) : [path.relative(base, full).split(path.sep).join('/')];
        })
      : [];

  const isFile = (p) => {
    try {
      return fs.statSync(p).isFile();
    } catch {
      return false;
    }
  };

  let list = null;
  try {
    list = loadPublishList(root);
    errors.push(...validatePublishList(list, root).map((e) => `publish.json: ${e}`));
  } catch (err) {
    errors.push(`publish.json: ${err.message}`);
  }

  const listed = new Set();
  if (list && Array.isArray(list.folders)) {
    for (const f of list.folders) for (const x of Array.isArray(f.files) ? f.files : []) if (x && x.path) listed.add(x.path);
  }
  for (const f of walk(path.join(root, 'notes')).sort()) {
    const rel = `notes/${f}`;
    if (!listed.has(rel)) hidden.push(rel);
  }

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'devops-check-'));
  const out = path.join(tmp, 'out');
  try {
    if (!errors.length) {
      let result = null;
      try {
        result = await build({ root, outDir: out, siteUrl: 'https://example.test' });
        warnings.push(...result.warnings);
      } catch (err) {
        errors.push(`build: ${err.message}`);
      }

      if (result) {
        const files = walk(out);
        const pages = new Map();
        for (const f of files.filter((x) => x.endsWith('.html'))) pages.set(f, fs.readFileSync(path.join(out, f), 'utf8'));

        const resolvePath = (p) => {
          if (p === '/' || p === '') return 'index.html';
          const rel = p.replace(/^\//, '');
          if (isFile(path.join(out, rel))) return rel;
          if (isFile(path.join(out, `${rel}.html`))) return `${rel}.html`;
          return null;
        };
        const hasId = (html, id) => html.includes(`id="${id}"`);

        for (const [file, html] of pages) {
          for (const m of html.matchAll(/\s(?:href|src)="([^"]*)"/g)) {
            const raw = m[1].replace(/&amp;/g, '&');
            if (raw.startsWith('//') || /^[a-z][a-z0-9+.-]*:/i.test(raw)) continue;
            if (raw.startsWith('#')) {
              if (raw.length > 1 && !hasId(html, decodeURIComponent(raw.slice(1)))) errors.push(`${file}: broken link ${raw}`);
              continue;
            }
            if (!raw.startsWith('/')) continue;
            const hashAt = raw.indexOf('#');
            const frag = hashAt >= 0 ? raw.slice(hashAt + 1) : '';
            let p = hashAt >= 0 ? raw.slice(0, hashAt) : raw;
            p = p.split('?')[0];
            let decoded = p;
            try {
              decoded = decodeURIComponent(p);
            } catch {}
            const target = resolvePath(decoded);
            if (!target) {
              errors.push(`${file}: broken link ${raw}`);
              continue;
            }
            if (frag && target.endsWith('.html')) {
              const id = decodeURIComponent(frag);
              if (!hasId(pages.get(target) || '', id)) errors.push(`${file}: broken link ${raw} (no id "${id}" in ${target})`);
            }
          }

          if (html.includes('style="')) errors.push(`${file}: inline style attribute`);
          const h1 = (html.match(/<h1[\s>]/g) || []).length;
          if (h1 !== 1) errors.push(`${file}: has ${h1} <h1> elements (expected 1)`);
          if (!/<title>[^<]+<\/title>/.test(html)) errors.push(`${file}: missing <title>`);
          if (!html.includes('<meta name="description"')) errors.push(`${file}: missing meta description`);
          if (!html.includes('<meta name="author" content="Muxsinjon Maxsudovich">')) errors.push(`${file}: missing author meta`);
          if (!/<html lang="en">/.test(html)) errors.push(`${file}: <html> must have lang="en"`);
          if (file.startsWith('notes/') && !html.includes('<article class="prose" lang="uz">')) errors.push(`${file}: missing note article`);
        }

        for (const f of files) if (f.toLowerCase().endsWith('.md')) errors.push(`output contains Markdown file ${f}`);

        try {
          const index = JSON.parse(fs.readFileSync(path.join(out, 'search-index.json'), 'utf8'));
          if (index.v !== 1) errors.push('search-index.json: v must be 1');
          if (!Array.isArray(index.notes) || index.notes.length !== listed.size) errors.push('search-index.json: one entry per published note expected');
          for (const n of index.notes || []) if (!resolvePath(n.u)) errors.push(`search-index.json: page ${n.u} does not exist`);
        } catch (err) {
          errors.push(`search-index.json: ${err.message}`);
        }
      }
    }
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }

  for (const e of errors) console.log(`error: ${e}`);
  for (const w of warnings) console.log(`warning: ${w}`);
  for (const h of hidden) console.log(`hidden: ${h}`);
  console.log(`check: ${errors.length} errors, ${warnings.length} warnings, ${hidden.length} hidden files`);
  process.exitCode = errors.length ? 1 : 0;
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) await main();
