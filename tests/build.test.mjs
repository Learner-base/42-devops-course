import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, loadPublishList, validatePublishList } from '../scripts/build.mjs';

const repoRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const temps = [];
const tmp = () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'devops-site-'));
  temps.push(d);
  return d;
};
after(() => {
  for (const d of temps) fs.rmSync(d, { recursive: true, force: true });
});

const listFiles = (dir, base = dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? listFiles(full, base) : [path.relative(base, full).split(path.sep).join('/')];
  });

function fixture(publish) {
  const root = tmp();
  fs.mkdirSync(path.join(root, 'src'), { recursive: true });
  fs.mkdirSync(path.join(root, 'notes'), { recursive: true });
  fs.copyFileSync(path.join(repoRoot, 'src', 'site.json'), path.join(root, 'src', 'site.json'));
  fs.writeFileSync(
    path.join(root, 'notes', 'a.md'),
    '---\ntags: [linux, shell]\n---\n# A note\n\nIntro text about #systemd.\n\n## Links\n\n[to b](b.md) and [to secret](secret.md). See **B note**.\n',
  );
  fs.writeFileSync(path.join(root, 'notes', 'b.md'), '---\ntags: [linux]\n---\n# B note\n\nSecond note.\n');
  fs.writeFileSync(path.join(root, 'notes', 'secret.md'), '# Secret\n\nSECRET-MARKER-7f3a\n');
  fs.writeFileSync(
    path.join(root, 'publish.json'),
    JSON.stringify(
      publish || {
        folders: [
          {
            id: 'main',
            title: 'Main',
            collapsed: false,
            files: [
              { path: 'notes/a.md', added: '2026-12-13T23:36:09+05:00' },
              { path: 'notes/b.md', added: '2026-12-13T23:36:10+05:00' },
            ],
          },
        ],
      },
    ),
  );
  return root;
}

test('fixture site builds only the published notes', async () => {
  const root = fixture();
  const out = path.join(tmp(), 'out');
  const r = await build({ root, outDir: out, siteUrl: '' });
  const files = listFiles(out);
  assert.ok(files.includes('notes/a.html'));
  assert.ok(files.includes('notes/b.html'));
  assert.ok(!files.includes('notes/secret.html'));
  for (const f of files) assert.ok(!fs.readFileSync(path.join(out, f), 'utf8').includes('SECRET-MARKER-7f3a'), f);
  const a = fs.readFileSync(path.join(out, 'notes/a.html'), 'utf8');
  assert.match(a, /href="\/notes\/b"/);
  assert.match(a, /class="note-link-hidden"/);
  for (const t of ['linux', 'shell', 'systemd']) assert.ok(files.includes(`tags/${t}.html`), t);
  const tagsHtml = fs.readFileSync(path.join(out, 'tags.html'), 'utf8');
  assert.equal((tagsHtml.match(/class="tag-chip"/g) || []).length, 3);
  const b = fs.readFileSync(path.join(out, 'notes/b.html'), 'utf8');
  assert.match(b, /Linked from <span>1<\/span><\/h2><ul class="link-list"><li><a href="\/notes\/a">A note<\/a>/);
  const index = JSON.parse(fs.readFileSync(path.join(out, 'search-index.json'), 'utf8'));
  assert.equal(index.v, 1);
  assert.equal(index.notes.length, 2);
  assert.ok(!files.includes('sitemap.xml'));
  assert.ok(!fs.readFileSync(path.join(out, 'robots.txt'), 'utf8').includes('Sitemap:'));
  const home = fs.readFileSync(path.join(out, 'index.html'), 'utf8');
  for (const m of home.matchAll(/(?:href|src)="(\/assets\/site\.[^"]+)"/g)) assert.ok(files.includes(m[1].slice(1)), m[1]);
  for (const f of files) {
    assert.ok(!f.endsWith('.md'), f);
    if (f.endsWith('.html')) assert.ok(!fs.readFileSync(path.join(out, f), 'utf8').includes('style="'), f);
  }
  assert.equal(r.notes, 2);
  assert.equal(r.tags, 3);
  assert.ok(r.warnings.some((w) => w.includes('secret.md') && w.includes('unpublished')));
});

test('site URL adds sitemap, robots line and canonical', async () => {
  const root = fixture();
  const out = path.join(tmp(), 'out');
  await build({ root, outDir: out, siteUrl: 'https://example.test/' });
  const sitemap = fs.readFileSync(path.join(out, 'sitemap.xml'), 'utf8');
  assert.equal((sitemap.match(/<loc>https:\/\/example\.test\/notes\//g) || []).length, 2);
  assert.match(fs.readFileSync(path.join(out, 'robots.txt'), 'utf8'), /Sitemap: https:\/\/example\.test\/sitemap\.xml/);
  assert.match(fs.readFileSync(path.join(out, 'notes/a.html'), 'utf8'), /<link rel="canonical" href="https:\/\/example\.test\/notes\/a">/);
});

test('publish list validation', async () => {
  const root = fixture();
  const bad = (files, id = 'main') => validatePublishList({ folders: [{ id, title: 'X', collapsed: false, files }] }, root);
  const ok = { path: 'notes/a.md', added: '2026-12-13T23:36:09+05:00' };
  assert.deepEqual(bad([ok]), []);
  assert.ok(bad([{ path: 'notes/missing.md', added: ok.added }]).length);
  assert.ok(bad([ok, ok]).length);
  assert.ok(bad([{ path: 'README.md', added: ok.added }]).length);
  assert.ok(bad([{ path: 'notes/../publish.json', added: ok.added }]).length);
  assert.ok(bad([{ path: 'notes/a.md', added: 'yesterday' }]).length);
  assert.ok(bad([ok], 'Bad ID').length);
  assert.ok(validatePublishList([], root).length);
  assert.deepEqual(validatePublishList(loadPublishList(repoRoot), repoRoot), []);

  const broken = fixture({ folders: [{ id: 'main', title: 'Main', collapsed: false, files: [{ path: 'notes/nope.md', added: ok.added }] }] });
  await assert.rejects(build({ root: broken, outDir: path.join(tmp(), 'out'), siteUrl: '' }));
});

test('real repo builds all published notes', async () => {
  const out = path.join(tmp(), 'out');
  const r = await build({ root: repoRoot, outDir: out, siteUrl: '' });
  const files = listFiles(out);
  const published = loadPublishList(repoRoot).folders.reduce((n, f) => n + f.files.length, 0);
  assert.equal(files.filter((f) => f.startsWith('notes/')).length, published);
  assert.equal(r.notes, published);
  assert.match(fs.readFileSync(path.join(out, 'notes/08-systemd-va-service-fayllar.html'), 'utf8'), /<h1 class="note-title">08 · Systemd va service fayllar<\/h1>/);
  assert.ok(!files.some((f) => /readme/i.test(f)));
  const readme = fs.readFileSync(path.join(repoRoot, 'README.md'), 'utf8').trim().split('\n')[0].replace(/^#\s*/, '');
  for (const f of files.filter((x) => x.endsWith('.html'))) {
    assert.ok(!fs.readFileSync(path.join(out, f), 'utf8').includes(readme), f);
  }
});

test('codebase map check reports missing and stale entries', async () => {
  const { checkCodebaseMap } = await import('../scripts/check.mjs');
  const map = '# Map\n\n- `a.mjs` — a\n- `gone.mjs` — gone\n- `notes/` — notes\n- `empty/` — empty\n';
  const errors = checkCodebaseMap(map, ['a.mjs', 'b.mjs', 'notes/x.md']);
  assert.deepEqual(errors.sort(), [
    'docs/codebase-map.md: lists empty/, which has no files',
    'docs/codebase-map.md: lists gone.mjs, which does not exist',
    'docs/codebase-map.md: missing b.mjs',
  ]);
  assert.deepEqual(checkCodebaseMap('- `a.mjs` — a\n- `notes/` — n\n', ['a.mjs', 'notes/x.md']), []);
});
