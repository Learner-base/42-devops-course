import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFrontmatter, renderMarkdown, slugifyHeading, tagSlug, escapeHtml } from '../scripts/markdown.mjs';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

const opts = (extra = {}) => ({
  resolveLink: (href) => {
    if (/^[a-z]+:/i.test(href)) return null;
    if (href.startsWith('pub.md')) return { url: '/notes/pub' + (href.includes('#') ? href.slice(href.indexOf('#')) : ''), slug: 'pub' };
    if (href.endsWith('.md')) return { hidden: true };
    return null;
  },
  titleToSlug: new Map([['08 · Systemd va service fayllar', '08-systemd']]),
  currentSlug: 'current',
  tagUrl: (name) => '/tags/' + encodeURIComponent(tagSlug(name)),
  ...extra,
});

test('escapeHtml escapes the five characters', () => {
  assert.equal(escapeHtml(`<a href="x">'&'</a>`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;');
});

test('frontmatter forms', () => {
  assert.deepEqual(parseFrontmatter('---\ntags: [linux, "Systemd", \'nginx\']\n---\nbody').tags, ['linux', 'systemd', 'nginx']);
  assert.deepEqual(parseFrontmatter('---\ntags: linux, shell\n---\n').tags, ['linux', 'shell']);
  assert.deepEqual(parseFrontmatter('---\ntag: linux\n---\n').tags, ['linux']);
  assert.deepEqual(parseFrontmatter('---\ntags:\n  - linux\n  - "#shell"\n---\n').tags, ['linux', 'shell']);
  assert.deepEqual(parseFrontmatter('---\ntags: [#linux, #linux]\n---\n').tags, ['linux']);
  const none = parseFrontmatter('# Title\n\ntext');
  assert.deepEqual(none.tags, []);
  assert.equal(none.body, '# Title\n\ntext');
  const other = parseFrontmatter('---\ntitle: X\naliases: [a]\ntags: [k8s]\n---\n# T');
  assert.deepEqual(other.tags, ['k8s']);
  assert.equal(other.body, '# T');
});

test('first h1 is the title, a second h1 becomes h2.md-h1', () => {
  const r = renderMarkdown('# Title\n\nIntro\n\n# Second\n\ntext', opts());
  assert.equal(r.title, 'Title');
  assert.ok(!r.html.includes('Title'));
  assert.match(r.html, /<h2 id="second" class="md-h md-h1">Second<a class="anchor" href="#second"/);
  assert.deepEqual(r.headings, [{ level: 2, id: 'second', text: 'Second' }]);
});

test('hash lines inside a bash fence are code', () => {
  const r = renderMarkdown('# T\n\n```bash\n# comment\necho "hi" # tail\n```', opts());
  assert.deepEqual(r.headings, []);
  assert.match(r.html, /<span class="tok-comment"># comment<\/span>/);
  assert.match(r.html, /<span class="tok-string">&quot;hi&quot;<\/span> <span class="tok-comment"># tail<\/span>/);
  assert.match(r.html, /<span class="code-lang">bash<\/span>/);
  assert.match(r.html, /class="language-bash"/);
});

test('details with a fence inside an ordered list item', () => {
  const md = [
    '# T',
    '',
    '1. First task',
    '',
    '   <details><summary>Yechim</summary>',
    '',
    '   ```bash',
    '   ls -la',
    '   ```',
    '   </details>',
    '',
    '2. Second task',
  ].join('\n');
  const r = renderMarkdown(md, opts());
  assert.equal((r.html.match(/<ol/g) || []).length, 1);
  assert.match(r.html, /<li><p>First task<\/p>\n<details class="toggle"><summary>Yechim<\/summary><div class="toggle-body"><div class="code-block">/);
  assert.match(r.html, /<\/details><\/li><li><p>Second task<\/p><\/li><\/ol>/);
});

test('unindented details after an ordered item stays in that item', () => {
  const md = '# T\n\n1. One\n\n<details><summary>Yechim</summary>\n\n```bash\nls\n```\n</details>\n\n2. Two\n';
  const r = renderMarkdown(md, opts());
  assert.equal((r.html.match(/<ol/g) || []).length, 1);
  assert.match(r.html, /<li><p>One<\/p>\n<details class="toggle">/);
});

test('summary with inline code', () => {
  const r = renderMarkdown('<details><summary>`cd -` nima qiladi?</summary>\n\nOldingi papka.\n</details>', opts());
  assert.match(r.html, /<summary><code class="md-code">cd -<\/code> nima qiladi\?<\/summary>/);
  assert.match(r.html, /<div class="toggle-body"><p>Oldingi papka.<\/p><\/div>/);
});

test('table with escaped pipe, inline code and alignment', () => {
  const md = '| A | B | C |\n| :- | :-: | -: |\n| `a \\| b` | x \\| y | `z` |\n| short |';
  const r = renderMarkdown(md, opts());
  assert.match(r.html, /<div class="table-wrap"><table class="md-table"><thead><tr><th class="align-left">A<\/th><th class="align-center">B<\/th><th class="align-right">C<\/th><\/tr><\/thead>/);
  assert.match(r.html, /<td class="align-left"><code class="md-code">a \| b<\/code><\/td><td class="align-center">x \| y<\/td>/);
  assert.match(r.html, /<tr><td class="align-left">short<\/td><td class="align-center"><\/td><td class="align-right"><\/td><\/tr>/);
});

test('nested bullet list', () => {
  const r = renderMarkdown('- one\n  - nested\n  - nested 2\n- two', opts());
  assert.equal(r.html, '<ul class="md-list"><li>one\n<ul class="md-list"><li>nested</li><li>nested 2</li></ul></li><li>two</li></ul>');
});

test('angle-bracket words render as text', () => {
  const r = renderMarkdown('Zombie: <defunct>\n\necho "Salom, <ism>!"', opts());
  assert.match(r.html, /&lt;defunct&gt;/);
  assert.match(r.html, /Salom, &lt;ism&gt;!/);
});

test('links', () => {
  const r = renderMarkdown(
    '[pub](pub.md#x) [hid](secret.md) [ext](https://42.uz) see https://example.com/a. [bad](javascript:alert(1)) [top](#sec)',
    opts(),
  );
  assert.match(r.html, /<a class="note-link" href="\/notes\/pub#x">pub<\/a>/);
  assert.match(r.html, /<span class="note-link-hidden">hid<\/span>/);
  assert.match(r.html, /<a class="ext-link" href="https:\/\/42.uz" target="_blank" rel="noopener noreferrer">ext<\/a>/);
  assert.match(r.html, /href="https:\/\/example.com\/a" target="_blank" rel="noopener noreferrer">https:\/\/example.com\/a<\/a>\./);
  assert.match(r.html, / bad /);
  assert.ok(!r.html.includes('javascript:'));
  assert.match(r.html, /<a href="#sec">top<\/a>/);
  assert.deepEqual(r.outgoing, ['pub']);
});

test('bold note titles become links except for the current note', () => {
  const md = 'Batafsil: **08 · Systemd va service fayllar**';
  const r = renderMarkdown(md, opts());
  assert.match(r.html, /<a class="note-link" href="\/notes\/08-systemd"><strong>08 · Systemd va service fayllar<\/strong><\/a>/);
  assert.deepEqual(r.outgoing, ['08-systemd']);
  const self = renderMarkdown(md, opts({ currentSlug: '08-systemd' }));
  assert.match(self.html, /<p>Batafsil: <strong>08 · Systemd va service fayllar<\/strong><\/p>/);
  assert.deepEqual(self.outgoing, []);
});

test('inline tags', () => {
  const r = renderMarkdown('Mavzu #linux va #1, kod `#nope` (#Shell)', opts());
  assert.match(r.html, /<a class="tag" href="\/tags\/linux">#linux<\/a>/);
  assert.match(r.html, /\(<a class="tag" href="\/tags\/shell">#Shell<\/a>\)/);
  assert.ok(!r.html.includes('/tags/1'));
  assert.ok(!r.html.includes('/tags/nope'));
  assert.deepEqual(r.inlineTags, ['linux', 'shell']);
});

test('heading ids', () => {
  const used = new Set();
  assert.equal(slugifyHeading("Ko'p uchraydigan xatolar", used), 'kop-uchraydigan-xatolar');
  assert.equal(slugifyHeading("Ko'p uchraydigan xatolar", used), 'kop-uchraydigan-xatolar-2');
  assert.equal(slugifyHeading('!!!', used), 'section');
  assert.equal(slugifyHeading('4. Fayl Ruxsatlari (chmod)', used), '4-fayl-ruxsatlari-chmod');
  const r = renderMarkdown('## A\n\n### A', opts());
  assert.deepEqual(r.headings.map((h) => h.id), ['a', 'a-2']);
});

test('heading with inline code', () => {
  const r = renderMarkdown('## 4. Fayl Ruxsatlari (`chmod`)', opts());
  assert.match(r.html, /<h2 id="4-fayl-ruxsatlari-chmod" class="md-h">4. Fayl Ruxsatlari \(<code class="md-code">chmod<\/code>\)/);
  assert.equal(r.headings[0].text, '4. Fayl Ruxsatlari (chmod)');
});

test('blockquote with bold label', () => {
  const r = renderMarkdown('# T\n\n> **Nega kerak:** sabab\n> davomi', opts());
  assert.match(r.html, /<blockquote class="md-quote"><p><strong>Nega kerak:<\/strong> sabab<br>davomi<\/p><\/blockquote>/);
});

test('sections, description and word count', () => {
  const md = '# T\n\n> **Nega kerak:** chunki kerak.\n\nKirish matni.\n\n## Birinchi\n\nMatn `kod`.\n\n```bash\necho x\n```\n\n### Ichki\n\n| a | b |\n|---|---|\n| 1 | 2 |';
  const r = renderMarkdown(md, opts());
  assert.equal(r.description, 'Nega kerak: chunki kerak.');
  assert.deepEqual(r.sections, [
    { id: '', heading: '', text: 'Nega kerak: chunki kerak. Kirish matni.' },
    { id: 'birinchi', heading: 'Birinchi', text: 'Matn kod. echo x' },
    { id: 'ichki', heading: 'Ichki', text: 'a b 1 2' },
  ]);
  assert.equal(r.wordCount, 14);
  const long = renderMarkdown('# T\n\n' + 'soz '.repeat(60), opts());
  assert.ok(long.description.length <= 155);
  assert.ok(long.description.endsWith('…'));
});

test('real notes render', () => {
  const dir = path.join(root, 'notes');
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.md'))) {
    const src = fs.readFileSync(path.join(dir, f), 'utf8');
    const r = renderMarkdown(parseFrontmatter(src).body, opts());
    assert.ok(r.title, `${f} has a title`);
    const want = (src.match(/<details/g) || []).length;
    const got = (r.html.match(/<details class="toggle"/g) || []).length;
    assert.equal(got, want, `${f} details count`);
  }
});
