import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, validateQuiz, validatePractice, extractRecall } from '../scripts/build.mjs';

const repoRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const temps = [];
const tmp = () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'devops-quiz-'));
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

const choice = (id, extra = {}) => ({ id, type: 'does', section: 'tushunchalar', q: 'Savol?', options: ['a', 'b', 'c', 'd'], answer: 1, why: 'Chunki.', ...extra });
const typed = (id) => ({ id, type: 'type', section: 'mashq', q: 'Buyruqni yozing', answers: ['ls -la'], why: 'Note.' });

function fixture({ quiz, practice, extraQuiz } = {}) {
  const root = tmp();
  fs.mkdirSync(path.join(root, 'src', 'quiz'), { recursive: true });
  fs.mkdirSync(path.join(root, 'notes'), { recursive: true });
  fs.copyFileSync(path.join(repoRoot, 'src', 'site.json'), path.join(root, 'src', 'site.json'));
  fs.writeFileSync(
    path.join(root, 'notes', '01-a.md'),
    '# 01 · A\n\n## Tushunchalar\n\nMatn.\n\n## Mashq\n\nIsh.\n\n## Recall\n\n<details><summary>`ls` nima?</summary>\n\nRo\'yxat.\n</details>\n\n<details><summary>Ikkinchi?</summary>\n\nJavob.\n</details>\n\n## Manbalar\n\n- x\n',
  );
  fs.writeFileSync(path.join(root, 'notes', '02-b.md'), '# 02 · B\n\n## Tushunchalar\n\nMatn.\n');
  fs.writeFileSync(path.join(root, 'notes', '03-hidden.md'), '# 03 · Hidden\n\n## Tushunchalar\n\nMatn.\n');
  fs.writeFileSync(
    path.join(root, 'publish.json'),
    JSON.stringify({
      folders: [
        {
          id: 'main',
          title: 'Main',
          collapsed: false,
          files: [
            { path: 'notes/01-a.md', added: '2026-12-13T23:36:09+05:00' },
            { path: 'notes/02-b.md', added: '2026-12-13T23:36:10+05:00' },
          ],
        },
      ],
    }),
  );
  fs.writeFileSync(
    path.join(root, 'src', 'quiz', '01-a.json'),
    JSON.stringify(quiz || { note: 'notes/01-a.md', questions: [choice('01-01'), choice('01-02', { type: 'error', code: 'x', answer: 3 }), typed('01-03')] }),
  );
  fs.writeFileSync(path.join(root, 'src', 'quiz', '03-hidden.json'), JSON.stringify({ note: 'notes/03-hidden.md', questions: [choice('03-01')] }));
  if (extraQuiz) fs.writeFileSync(path.join(root, 'src', 'quiz', extraQuiz.name), extraQuiz.body);
  if (practice !== false) {
    fs.writeFileSync(
      path.join(root, 'src', 'practice.json'),
      JSON.stringify(practice || { '01-a': { title: '01 · Lab', url: 'https://lab.42.uz/darslar/linux/0', task: 'Vazifa.' } }),
    );
  }
  return root;
}

test('validateQuiz accepts good data and reports each problem', () => {
  const opts = { file: 'f.json', notePath: 'notes/01-a.md', sectionIds: ['tushunchalar', 'mashq'] };
  assert.deepEqual(validateQuiz({ note: 'notes/01-a.md', questions: [choice('1'), typed('2')] }, opts), []);
  const tf = choice('3', { options: ["To'g'ri", "Noto'g'ri"], answer: 1, example: '$ ls\nfile' });
  assert.deepEqual(validateQuiz({ note: 'notes/01-a.md', questions: [tf] }, opts), []);
  const bad = (questions, note = 'notes/01-a.md') => validateQuiz({ note, questions }, opts);
  assert.ok(bad([choice('1')], 'notes/x.md').length);
  assert.ok(bad([]).length);
  assert.ok(bad([choice('1'), choice('1')]).length);
  assert.ok(bad([choice('1', { type: 'guess' })]).length);
  assert.ok(bad([choice('1', { section: 'nope' })]).length);
  assert.ok(bad([choice('1', { answer: 4 })]).length);
  assert.ok(bad([choice('1', { options: ['a', 'b', 'c'] })]).length);
  assert.ok(bad([choice('1', { options: ['a', 'a', 'c', 'd'] })]).length);
  assert.ok(bad([choice('1', { why: '' })]).length);
  assert.ok(bad([choice('1', { example: '' })]).length);
  assert.ok(bad([choice('1', { options: ['a', 'b'], answer: 2 })]).length);
  assert.ok(bad([{ ...typed('1'), answers: [] }]).length);
  assert.ok(bad([{ ...typed('1'), options: ['a', 'b', 'c', 'd'], answer: 0 }]).length);
  assert.ok(validateQuiz([], opts).length);
});

test('validatePractice checks slugs and lab links', () => {
  const slugs = new Set(['01-a']);
  assert.deepEqual(validatePractice({ '01-a': { title: 't', url: 'https://lab.42.uz/darslar/linux/0', task: 'x' } }, slugs), []);
  assert.ok(validatePractice({ zz: { title: 't', url: 'https://lab.42.uz/x', task: 'x' } }, slugs).length);
  assert.ok(validatePractice({ '01-a': { title: 't', url: 'https://youtube.com/x', task: 'x' } }, slugs).length);
  assert.ok(validatePractice({ '01-a': { title: 't', url: 'https://lab.42.uz/x', task: '' } }, slugs).length);
  assert.deepEqual(validatePractice({ '01-a': { task: 'Mashqni bajaring.' } }, slugs), []);
  assert.ok(validatePractice({ '01-a': { url: 'https://lab.42.uz/x', task: 'x' } }, slugs).length);
});

test('extractRecall takes only the toggles under the Recall heading', () => {
  const html =
    '<h2 id="mashq">Mashq</h2><details class="toggle"><summary>no</summary></details><h2 id="recall" class="md-h">Recall</h2><details class="toggle"><summary>a</summary><div>b</div></details><details class="toggle"><summary>c</summary></details><h2 id="manbalar">M</h2><details class="toggle"><summary>no</summary></details>';
  const cards = extractRecall(html);
  assert.equal(cards.length, 2);
  assert.ok(cards[0].includes('<summary>a</summary>'));
  assert.deepEqual(extractRecall('<h2 id="x">X</h2>'), []);
});

test('fixture builds quiz pages, data and note blocks', async () => {
  const root = fixture();
  const out = path.join(tmp(), 'out');
  const r = await build({ root, outDir: out, siteUrl: 'https://example.test' });
  const files = listFiles(out);
  for (const f of ['quiz.html', 'quiz/01-a.html', 'quiz/mix.html', 'quiz/mistakes.html', 'quiz/recall.html', 'quiz/data.json', 'quiz/type/what-it-does.html', 'quiz/type/find-the-error.html', 'quiz/type/type-the-command.html']) {
    assert.ok(files.includes(f), f);
  }
  assert.ok(!files.includes('quiz/02-b.html'));
  assert.ok(!files.includes('quiz/03-hidden.html'));
  assert.ok(!files.includes('quiz/type/calculate.html'));
  assert.ok(r.warnings.some((w) => w.includes('03-hidden') && w.includes('not published')));
  assert.equal(r.questions, 3);

  const data = JSON.parse(fs.readFileSync(path.join(out, 'quiz/data.json'), 'utf8'));
  assert.equal(data.questions.length, 3);
  assert.ok(data.questions.every((q) => q.topic === '01-a'));
  assert.equal(data.topics['01-a'].url, '/notes/01-a');
  assert.equal(data.topics['01-a'].sections.mashq, 'Mashq');
  assert.ok(!JSON.stringify(data).includes('Hidden'));

  const topic = fs.readFileSync(path.join(out, 'quiz/01-a.html'), 'utf8');
  assert.match(topic, /<title>01 · A — Quiz · 42 DevOps course<\/title>/);
  assert.match(topic, /<meta property="og:title" content="01 · A — Quiz · 42 DevOps course">/);
  assert.match(topic, /<h1 class="quiz-title">01 · A<\/h1>/);
  assert.match(topic, /data-topic="01-a"/);
  assert.match(topic, /href="\/notes\/01-a"/);
  assert.equal((topic.match(/<details class="toggle">/g) || []).length, 2);
  assert.match(topic, /lab\.42\.uz · 01 · Lab/);

  const note = fs.readFileSync(path.join(out, 'notes/01-a.html'), 'utf8');
  const blocksAt = note.indexOf('class="quiz-blocks"');
  assert.ok(blocksAt > 0 && blocksAt < note.indexOf('id="recall"'));
  assert.match(note, /href="\/quiz\/01-a"/);
  assert.match(note, /href="#amaliyot"/);
  assert.match(note, /href="#test-yourself"/);
  assert.ok(!fs.readFileSync(path.join(out, 'notes/02-b.html'), 'utf8').includes('quiz-blocks'));

  const noLab = fixture({ practice: { '01-a': { task: 'Mashqni bajaring.' } } });
  const out2 = path.join(tmp(), 'out');
  await build({ root: noLab, outDir: out2, siteUrl: '' });
  const note2 = fs.readFileSync(path.join(out2, 'notes/01-a.html'), 'utf8');
  assert.match(note2, /href="\/notes\/01-a#mashq"/);
  assert.ok(!note2.includes('lab.42.uz'));

  const home = fs.readFileSync(path.join(out, 'quiz.html'), 'utf8');
  assert.match(home, /data-quiz-topic-row="01-a"/);
  assert.match(home, /href="\/quiz"[^>]*aria-current="page"/);
  const sitemap = fs.readFileSync(path.join(out, 'sitemap.xml'), 'utf8');
  for (const p of ['/quiz', '/quiz/01-a', '/quiz/mix', '/quiz/recall', '/quiz/type/what-it-does']) assert.ok(sitemap.includes(`<loc>https://example.test${p}</loc>`), p);
  assert.ok(!sitemap.includes('/quiz/mistakes'));
  for (const f of files.filter((x) => x.endsWith('.html'))) {
    const html = fs.readFileSync(path.join(out, f), 'utf8');
    assert.ok(!html.includes('style="'), f);
    assert.equal((html.match(/<h1[\s>]/g) || []).length, 1, f);
  }
});

test('invalid quiz data or practice stops the build', async () => {
  const badQuiz = fixture({ quiz: { note: 'notes/01-a.md', questions: [choice('01-01', { section: 'nowhere' })] } });
  await assert.rejects(build({ root: badQuiz, outDir: path.join(tmp(), 'out'), siteUrl: '' }), /section "nowhere"/);
  const badJson = fixture({ extraQuiz: { name: '02-b.json', body: '{ not json' } });
  await assert.rejects(build({ root: badJson, outDir: path.join(tmp(), 'out'), siteUrl: '' }), /02-b\.json/);
  const badPractice = fixture({ practice: { '01-a': { title: 'x', url: 'https://www.youtube.com/watch?v=1', task: 'y' } } });
  await assert.rejects(build({ root: badPractice, outDir: path.join(tmp(), 'out'), siteUrl: '' }), /lab\.42\.uz/);
});

test('real repo: every published topic note with a quiz file gets a valid quiz page', async () => {
  const out = path.join(tmp(), 'out');
  const r = await build({ root: repoRoot, outDir: out, siteUrl: '' });
  const quizFiles = fs.existsSync(path.join(repoRoot, 'src', 'quiz')) ? fs.readdirSync(path.join(repoRoot, 'src', 'quiz')).filter((f) => f.endsWith('.json')) : [];
  const files = listFiles(out);
  for (const f of quizFiles) assert.ok(files.includes(`quiz/${f.replace(/\.json$/, '.html')}`), f);
  assert.equal(r.quizzes, quizFiles.length);
  const data = JSON.parse(fs.readFileSync(path.join(out, 'quiz/data.json'), 'utf8'));
  assert.deepEqual(data.questions.filter((q) => !q.example).map((q) => q.id), []);
});
