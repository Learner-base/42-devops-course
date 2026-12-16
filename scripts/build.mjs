import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseFrontmatter, renderMarkdown, tagSlug } from './markdown.mjs';

const REPO = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(REPO, 'src');

export function loadPublishList(root) {
  return JSON.parse(fs.readFileSync(path.join(root, 'publish.json'), 'utf8'));
}

export function validatePublishList(list, root) {
  const errors = [];
  if (!list || typeof list !== 'object' || Array.isArray(list)) return ['publish.json must contain an object.'];
  if (!Array.isArray(list.folders)) return ['publish.json: "folders" must be an array.'];
  const ids = new Set();
  const paths = new Set();
  list.folders.forEach((folder, fi) => {
    const name = folder && typeof folder.id === 'string' ? `folder "${folder.id}"` : `folder #${fi + 1}`;
    if (!folder || typeof folder !== 'object') {
      errors.push(`${name} must be an object.`);
      return;
    }
    if (typeof folder.id !== 'string' || !/^[a-z0-9-]+$/.test(folder.id)) errors.push(`${name} needs an "id" of lowercase letters, digits and dashes.`);
    else if (ids.has(folder.id)) errors.push(`${name} is listed twice.`);
    else ids.add(folder.id);
    if (typeof folder.title !== 'string' || !folder.title.trim()) errors.push(`${name} needs a non-empty "title".`);
    if (typeof folder.collapsed !== 'boolean') errors.push(`${name}: "collapsed" must be true or false.`);
    if (!Array.isArray(folder.files)) {
      errors.push(`${name}: "files" must be an array.`);
      return;
    }
    folder.files.forEach((file, i) => {
      const p = file && file.path;
      const label = typeof p === 'string' ? `"${p}"` : `file #${i + 1} in ${name}`;
      if (typeof p !== 'string') {
        errors.push(`${label} has no "path".`);
        return;
      }
      if (!p.startsWith('notes/')) errors.push(`${label} must be inside notes/.`);
      if (!p.endsWith('.md')) errors.push(`${label} must be a .md file.`);
      if (p.split('/').includes('..') || p.includes('\\')) errors.push(`${label} must not contain ".." or "\\".`);
      else if (!fs.existsSync(path.join(root, p)) || !fs.statSync(path.join(root, p)).isFile()) errors.push(`${label} does not exist.`);
      if (paths.has(p)) errors.push(`${label} is listed more than once.`);
      paths.add(p);
      if (typeof file.added !== 'string' || Number.isNaN(Date.parse(file.added))) errors.push(`${label}: "added" must be an ISO 8601 date-time.`);
    });
  });
  return errors;
}

function noteSlug(fileName) {
  const base = fileName.replace(/\.md$/i, '');
  if (/^[a-z0-9-]+$/.test(base)) return base;
  return base
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function defaultSiteUrl() {
  if (process.env.SITE_URL) return process.env.SITE_URL;
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`;
  return '';
}

const hash = (content) => crypto.createHash('sha256').update(content).digest('hex').slice(0, 8);

function walk(dir, base = dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full, base));
    else out.push(path.relative(base, full).split(path.sep).join('/'));
  }
  return out.sort();
}

export const QUIZ_TYPES = [
  { id: 'does', label: 'What it does', slug: 'what-it-does' },
  { id: 'output', label: 'What is the output', slug: 'what-is-the-output' },
  { id: 'error', label: 'Find the error', slug: 'find-the-error' },
  { id: 'calc', label: 'Calculate', slug: 'calculate' },
  { id: 'type', label: 'Type the command', slug: 'type-the-command' },
];
const QUIZ_RESERVED = new Set(['mix', 'mistakes', 'recall', 'type', 'data']);
export const QUIZ_MIX_SIZE = 20;

export function validateQuiz(data, { file, notePath, sectionIds }) {
  const errors = [];
  const err = (m) => errors.push(`${file}: ${m}`);
  if (!data || typeof data !== 'object' || Array.isArray(data)) return [`${file}: must contain an object.`];
  if (data.note !== notePath) err(`"note" must be "${notePath}".`);
  if (!Array.isArray(data.questions) || !data.questions.length) return [...errors, `${file}: "questions" must be a non-empty array.`];
  const types = new Set(QUIZ_TYPES.map((t) => t.id));
  const ids = new Set();
  const str = (v) => typeof v === 'string' && v.trim() !== '';
  data.questions.forEach((q, i) => {
    const label = q && str(q.id) ? `question ${q.id}` : `question #${i + 1}`;
    if (!q || typeof q !== 'object') return err(`${label} must be an object.`);
    if (!str(q.id)) err(`${label} needs an "id".`);
    else if (ids.has(q.id)) err(`${label}: id is used twice.`);
    else ids.add(q.id);
    if (!types.has(q.type)) err(`${label}: "type" must be one of ${[...types].join(', ')}.`);
    if (!sectionIds.includes(q.section)) err(`${label}: section "${q.section}" is not a heading id of ${notePath}.`);
    if (!str(q.q)) err(`${label} needs "q".`);
    if (!str(q.why)) err(`${label} needs "why".`);
    if (q.code !== undefined && !str(q.code)) err(`${label}: "code" must be a non-empty string when present.`);
    if (q.example !== undefined && !str(q.example)) err(`${label}: "example" must be a non-empty string when present.`);
    if (q.type === 'type') {
      if (!Array.isArray(q.answers) || !q.answers.length || !q.answers.every(str)) err(`${label}: "answers" must list accepted commands.`);
      if (q.options !== undefined || q.answer !== undefined) err(`${label}: a "type" question has no "options" or "answer".`);
    } else {
      const n = Array.isArray(q.options) ? q.options.length : 0;
      if ((n !== 2 && n !== 4) || !q.options.every(str)) err(`${label}: "options" must be 2 or 4 non-empty strings.`);
      else if (new Set(q.options.map((o) => o.trim())).size !== n) err(`${label}: "options" must all be different.`);
      if (!Number.isInteger(q.answer) || q.answer < 0 || q.answer >= (n || 4)) err(`${label}: "answer" must be an index of "options".`);
      if (q.answers !== undefined) err(`${label}: only "type" questions have "answers".`);
    }
  });
  return errors;
}

export function validatePractice(data, slugs) {
  const errors = [];
  if (!data || typeof data !== 'object' || Array.isArray(data)) return ['src/practice.json must contain an object.'];
  for (const [slug, p] of Object.entries(data)) {
    const label = `src/practice.json: "${slug}"`;
    if (!slugs.has(slug)) errors.push(`${label} is not a published note slug.`);
    if (!p || typeof p !== 'object') {
      errors.push(`${label} must be an object.`);
      continue;
    }
    if (typeof p.task !== 'string' || !p.task.trim()) errors.push(`${label} needs a "task".`);
    if (p.url !== undefined || p.title !== undefined) {
      if (typeof p.title !== 'string' || !p.title.trim()) errors.push(`${label}: a lab link needs a "title".`);
      if (typeof p.url !== 'string' || !/^https:\/\/lab\.42\.uz\//.test(p.url)) errors.push(`${label}: "url" must start with https://lab.42.uz/.`);
    }
  }
  return errors;
}

export function extractRecall(html) {
  const start = html.search(/<h2[^>]*\sid="recall"/);
  if (start < 0) return [];
  const rest = html.slice(start + 4);
  const end = rest.search(/<h2[\s>]/);
  const part = end < 0 ? rest : rest.slice(0, end);
  return [...part.matchAll(/<details class="toggle">[\s\S]*?<\/details>/g)].map((m) => m[0]);
}

const xmlEscape = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export async function build({ root = process.cwd(), outDir, siteUrl } = {}) {
  root = path.resolve(root);
  outDir = outDir ? path.resolve(root, outDir) : path.join(root, 'dist');
  siteUrl = (siteUrl === undefined ? defaultSiteUrl() : siteUrl).replace(/\/+$/, '');

  const tpl = async (name) => import(pathToFileURL(path.join(SRC, 'templates', `${name}.mjs`)).href);
  const [{ formatDate }, { home }, { notePage }, { tagsIndex, tagPage }, { devPage }, { notFoundPage }, quizTpl] = await Promise.all(
    ['partials', 'home', 'note', 'tags', 'dev', 'not-found', 'quiz'].map(tpl),
  );

  const list = loadPublishList(root);
  const errors = validatePublishList(list, root);
  if (errors.length) {
    const err = new Error(`publish.json is invalid:\n${errors.map((e) => `  ${e}`).join('\n')}`);
    err.errors = errors;
    throw err;
  }

  const siteJson = JSON.parse(fs.readFileSync(path.join(root, 'src', 'site.json'), 'utf8'));
  const year = Number(new Intl.DateTimeFormat('en-GB', { year: 'numeric', timeZone: 'Asia/Tashkent' }).format(new Date()));
  const site = {
    name: siteJson.name,
    description: siteJson.description,
    url: siteUrl,
    lang: siteJson.lang || 'en',
    contentLang: siteJson.contentLang || 'uz',
    year,
    owner: siteJson.owner,
    devUrl: siteJson.devUrl,
  };

  const warnings = [];
  const notes = [];
  const bySlug = new Map();
  const byPath = new Map();
  const folders = [];
  for (const folder of list.folders) {
    if (!folder.files.length) continue;
    const f = { id: folder.id, title: folder.title, collapsed: folder.collapsed, notes: [] };
    for (const file of folder.files) {
      const fileName = path.posix.basename(file.path);
      const slug = noteSlug(fileName);
      if (bySlug.has(slug)) throw new Error(`Two published files have the same slug "${slug}": ${bySlug.get(slug).sourcePath} and ${file.path}`);
      const note = {
        sourcePath: file.path,
        fileName,
        slug,
        url: `/notes/${slug}`,
        folder: { id: folder.id, title: folder.title },
        folderTitle: folder.title,
        added: file.added,
        addedLabel: formatDate(file.added),
        index: notes.length,
      };
      note.source = parseFrontmatter(fs.readFileSync(path.join(root, file.path), 'utf8'));
      notes.push(note);
      bySlug.set(slug, note);
      byPath.set(path.posix.normalize(file.path), note);
      f.notes.push(note);
    }
    folders.push(f);
  }

  const titleToSlug = new Map();
  for (const note of notes) {
    const r = renderMarkdown(note.source.body, { resolveLink: () => null, titleToSlug: new Map(), currentSlug: note.slug, tagUrl: () => '#' });
    note.title = r.title || note.slug;
    if (titleToSlug.has(note.title)) warnings.push(`${note.sourcePath}: title "${note.title}" is also used by ${bySlug.get(titleToSlug.get(note.title)).sourcePath}`);
    else titleToSlug.set(note.title, note.slug);
  }

  const tagUrl = (name) => `/tags/${encodeURIComponent(tagSlug(name))}`;
  for (const note of notes) {
    const dir = path.posix.dirname(note.sourcePath);
    const resolveLink = (href) => {
      if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith('//') || href.startsWith('#')) return null;
      const hashAt = href.indexOf('#');
      const rawPath = hashAt >= 0 ? href.slice(0, hashAt) : href;
      const frag = hashAt >= 0 ? href.slice(hashAt + 1) : '';
      let p;
      try {
        p = decodeURIComponent(rawPath);
      } catch {
        p = rawPath;
      }
      p = p.replace(/^\.\//, '');
      const resolved = path.posix.normalize(p.startsWith('/') ? p.slice(1) : path.posix.join(dir, p));
      const target = byPath.get(resolved);
      if (target) return { url: target.url + (frag ? `#${frag}` : ''), slug: target.slug };
      const exists = !resolved.startsWith('..') && fs.existsSync(path.join(root, resolved));
      warnings.push(`${note.sourcePath}: link "${href}" points to an ${exists ? 'unpublished' : 'missing'} file`);
      return { hidden: true };
    };
    const r = renderMarkdown(note.source.body, { resolveLink, titleToSlug, currentSlug: note.slug, tagUrl });
    note.html = r.html;
    note.toc = r.headings;
    note.sections = r.sections;
    note.description = r.description;
    note.readingMinutes = Math.max(1, Math.ceil(r.wordCount / 200));
    note.outgoing = r.outgoing.filter((s) => bySlug.has(s) && s !== note.slug);
    const names = [];
    for (const t of [...note.source.tags, ...r.inlineTags]) {
      const n = String(t).toLowerCase().trim();
      if (n && !names.includes(n)) names.push(n);
    }
    note.tagNames = names.sort((a, b) => a.localeCompare(b));
  }

  const tagMap = new Map();
  for (const note of notes) {
    note.tags = [];
    for (const name of note.tagNames) {
      const slug = tagSlug(name);
      if (!slug) continue;
      let tag = tagMap.get(slug);
      if (!tag) {
        tag = { name, slug, url: `/tags/${encodeURIComponent(slug)}`, count: 0, notes: [] };
        tagMap.set(slug, tag);
      }
      if (!tag.notes.includes(note)) {
        tag.notes.push(note);
        tag.count++;
      }
      if (!note.tags.some((t) => t.slug === slug)) note.tags.push({ name: tag.name, slug, url: tag.url });
    }
    note.tags.sort((a, b) => a.name.localeCompare(b.name));
  }
  const tags = Array.from(tagMap.values());
  for (const tag of tags) tag.notes.sort((a, b) => a.index - b.index);

  const quizDir = path.join(root, 'src', 'quiz');
  const quizErrors = [];
  const quizzes = [];
  if (fs.existsSync(quizDir)) {
    for (const f of fs.readdirSync(quizDir).filter((x) => x.endsWith('.json')).sort()) {
      const file = `src/quiz/${f}`;
      const slug = f.replace(/\.json$/, '');
      const note = bySlug.get(slug);
      if (!note) {
        warnings.push(`${file}: note "${slug}" is not published, so its quiz is not shown`);
        continue;
      }
      if (QUIZ_RESERVED.has(slug)) {
        quizErrors.push(`${file}: "${slug}" is a reserved quiz path.`);
        continue;
      }
      let data;
      try {
        data = JSON.parse(fs.readFileSync(path.join(quizDir, f), 'utf8'));
      } catch (e) {
        quizErrors.push(`${file}: ${e.message}`);
        continue;
      }
      const errs = validateQuiz(data, { file, notePath: note.sourcePath, sectionIds: note.toc.map((t) => t.id) });
      if (errs.length) {
        quizErrors.push(...errs);
        continue;
      }
      note.quiz = { questions: data.questions, url: `/quiz/${note.slug}` };
      quizzes.push(note);
    }
  }
  let practice = {};
  const practicePath = path.join(root, 'src', 'practice.json');
  if (fs.existsSync(practicePath)) {
    try {
      practice = JSON.parse(fs.readFileSync(practicePath, 'utf8'));
      quizErrors.push(...validatePractice(practice, new Set(bySlug.keys())));
    } catch (e) {
      quizErrors.push(`src/practice.json: ${e.message}`);
    }
  }
  if (quizErrors.length) {
    const err = new Error(`Quiz data is invalid:\n${quizErrors.map((e) => `  ${e}`).join('\n')}`);
    err.errors = quizErrors;
    throw err;
  }
  quizzes.sort((a, b) => a.index - b.index);
  for (const note of notes) {
    note.recall = extractRecall(note.html);
    note.practice = practice[note.slug] ? { ...practice[note.slug], noteUrl: note.url, hasMashq: note.toc.some((t) => t.id === 'mashq') } : null;
    const blocks = [];
    const tocAdd = [];
    if (note.practice) {
      blocks.push(quizTpl.practiceCard(note.practice));
      tocAdd.push({ level: 2, id: 'amaliyot', text: 'Amaliyot' });
    }
    if (note.quiz) {
      blocks.push(quizTpl.testYourselfCard({ count: note.quiz.questions.length, recall: note.recall.length, url: note.quiz.url }));
      tocAdd.push({ level: 2, id: 'test-yourself', text: 'Test yourself' });
    }
    if (!blocks.length) continue;
    const at = note.html.search(/<h2[^>]*\sid="recall"/);
    const html = `<div class="quiz-blocks">${blocks.join('')}</div>`;
    note.html = at < 0 ? note.html + html : note.html.slice(0, at) + html + note.html.slice(at);
    const ti = note.toc.findIndex((t) => t.id === 'recall');
    note.toc = ti < 0 ? [...note.toc, ...tocAdd] : [...note.toc.slice(0, ti), ...tocAdd, ...note.toc.slice(ti)];
  }

  const ref = (n) => (n ? { slug: n.slug, title: n.title, url: n.url, folderTitle: n.folderTitle, added: n.added, addedLabel: n.addedLabel } : null);

  for (const note of notes) {
    note.backlinks = notes.filter((o) => o !== note && o.outgoing.includes(note.slug)).map(ref);
    const related = [];
    for (const s of note.outgoing) if (!related.includes(s)) related.push(s);
    const mySlugs = new Set(note.tags.map((t) => t.slug));
    const sharing = notes
      .filter((o) => o !== note && mySlugs.size)
      .map((o) => ({ o, shared: o.tags.filter((t) => mySlugs.has(t.slug)).length }))
      .filter((x) => x.shared > 0)
      .sort((a, b) => b.shared - a.shared || a.o.index - b.o.index);
    for (const { o } of sharing) if (!related.includes(o.slug)) related.push(o.slug);
    note.related = related.filter((s) => s !== note.slug).slice(0, 8).map((s) => ref(bySlug.get(s)));
    note.prev = ref(notes[note.index - 1]);
    note.next = ref(notes[note.index + 1]);
  }

  const tmp = `${outDir}.tmp`;
  fs.rmSync(tmp, { recursive: true, force: true });
  const written = [];
  const write = (rel, content) => {
    const full = path.join(tmp, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content);
    written.push(rel);
  };

  try {
    const css = ['tokens', 'layout', 'note', 'search', 'quiz'].map((n) => fs.readFileSync(path.join(SRC, 'assets', 'css', `${n}.css`), 'utf8')).join('\n');
    const js = ['nav', 'note', 'search', 'quiz'].map((n) => fs.readFileSync(path.join(SRC, 'assets', 'js', `${n}.js`), 'utf8')).join('\n;\n');
    const assets = {
      css: `/assets/site.${hash(css)}.css`,
      js: `/assets/site.${hash(js)}.js`,
      favicon: '/assets/favicon.svg',
      og: '/assets/og.png',
    };
    write(assets.css.slice(1), css);
    write(assets.js.slice(1), js);
    write('assets/favicon.svg', fs.readFileSync(path.join(SRC, 'assets', 'img', 'favicon.svg')));
    write('assets/og.png', fs.readFileSync(path.join(SRC, 'assets', 'img', 'og.png')));

    const folderRefs = folders.map((f) => ({ id: f.id, title: f.title, collapsed: f.collapsed, notes: f.notes.map(ref) }));
    const latest = notes
      .slice()
      .sort((a, b) => Date.parse(b.added) - Date.parse(a.added) || b.index - a.index)
      .slice(0, 5)
      .map(ref);
    const tagView = (t) => ({ name: t.name, slug: t.slug, url: t.url, count: t.count, notes: t.notes.map(ref) });
    const tagsByCount = tags.slice().sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).slice(0, 12).map(tagView);
    const tagsByName = tags.slice().sort((a, b) => a.name.localeCompare(b.name)).map(tagView);
    const stats = { notes: notes.length, folders: folders.length, tags: tags.length };
    const common = { site, assets, folders: folderRefs };

    write('index.html', home({ ...common, latest, tags: tagsByCount, stats }));
    for (const note of notes) {
      write(
        `notes/${note.slug}.html`,
        notePage({
          ...common,
          note: {
            ...ref(note),
            fileName: note.fileName,
            folder: note.folder,
            tags: note.tags,
            html: note.html,
            toc: note.toc,
            description: note.description,
            readingMinutes: note.readingMinutes,
            related: note.related,
            backlinks: note.backlinks,
            prev: note.prev,
            next: note.next,
          },
        }),
      );
    }
    const quizPaths = [];
    if (quizzes.length) {
      const typeInfo = (id) => QUIZ_TYPES.find((t) => t.id === id);
      const all = quizzes.flatMap((n) => n.quiz.questions.map((q) => ({ ...q, topic: n.slug })));
      const typeCount = (qs, id) => qs.filter((q) => q.type === id).length;
      const quizHomeData = {
        total: all.length,
        mixSize: Math.min(QUIZ_MIX_SIZE, all.length),
        recallCount: quizzes.reduce((n, x) => n + x.recall.length, 0),
        topics: quizzes,
        types: QUIZ_TYPES.map((t) => ({ ...t, count: typeCount(all, t.id), url: `/quiz/type/${t.slug}` })),
        groups: folders
          .map((f) => ({ id: f.id, title: f.title, topics: f.notes.filter((n) => n.quiz).map((n) => ({ slug: n.slug, title: n.title, url: n.quiz.url, count: n.quiz.questions.length })) }))
          .filter((g) => g.topics.length),
      };
      write('quiz.html', quizTpl.quizHome({ ...common, quiz: quizHomeData }));
      quizPaths.push('/quiz');
      const quizCrumbs = (label) => [{ label: 'Home', url: '/' }, { label: 'Quiz', url: '/quiz' }, { label }];
      quizzes.forEach((n, i) => {
        const qs = n.quiz.questions;
        const nextNote = quizzes[i + 1];
        const filters = [{ id: 'all', label: 'All', count: qs.length }, ...QUIZ_TYPES.filter((t) => typeCount(qs, t.id)).map((t) => ({ id: t.id, label: t.label, count: typeCount(qs, t.id) }))];
        write(
          `quiz/${n.slug}.html`,
          quizTpl.quizRun({
            ...common,
            run: {
              mode: 'topic',
              topic: n.slug,
              title: n.title,
              sub: `Quiz · ${qs.length} questions · ${n.folder.title}`,
              description: `${qs.length} questions on "${n.title}" from the notes of the ${site.name}, with explanations and links to the note.`,
              path: n.quiz.url,
              crumbs: quizCrumbs(n.title),
              noteUrl: n.url,
              filters,
              next: nextNote ? { url: nextNote.quiz.url, title: nextNote.title } : null,
              recall: n.recall,
              practice: n.practice,
            },
          }),
        );
        quizPaths.push(n.quiz.url);
      });
      for (const t of QUIZ_TYPES) {
        const count = typeCount(all, t.id);
        if (!count) continue;
        write(
          `quiz/type/${t.slug}.html`,
          quizTpl.quizRun({
            ...common,
            run: { mode: 'type', qtype: t.id, title: t.label, sub: `Quiz · ${count} questions from all topics`, description: `"${t.label}" questions from all topics in the notes of the ${site.name}.`, path: `/quiz/type/${t.slug}`, crumbs: quizCrumbs(t.label), filters: [] },
          }),
        );
        quizPaths.push(`/quiz/type/${t.slug}`);
      }
      write(
        'quiz/mix.html',
        quizTpl.quizRun({
          ...common,
          run: { mode: 'mix', limit: QUIZ_MIX_SIZE, title: 'All mixed', sub: `Quiz · ${quizHomeData.mixSize} random questions from ${quizzes.length} topics`, description: `${quizHomeData.mixSize} random questions from all topics in the notes of the ${site.name}.`, path: '/quiz/mix', crumbs: quizCrumbs('All mixed'), filters: [] },
        }),
      );
      write(
        'quiz/mistakes.html',
        quizTpl.quizRun({
          ...common,
          run: { mode: 'mistakes', title: 'Mistakes only', sub: 'Quiz · questions you got wrong during this visit', description: `Retry the questions you got wrong in the ${site.name} quiz.`, path: '/quiz/mistakes', crumbs: quizCrumbs('Mistakes only'), filters: [] },
        }),
      );
      const recallGroups = quizzes.filter((n) => n.recall.length).map((n) => ({ slug: n.slug, title: n.title, noteUrl: n.url, cards: n.recall }));
      write('quiz/recall.html', quizTpl.quizRecall({ ...common, groups: recallGroups, total: quizHomeData.recallCount }));
      quizPaths.push('/quiz/mix', '/quiz/recall');
      const data = {
        v: 1,
        types: Object.fromEntries(QUIZ_TYPES.map((t) => [t.id, t.label])),
        topics: Object.fromEntries(quizzes.map((n) => [n.slug, { title: n.title, url: n.url, quiz: n.quiz.url, sections: Object.fromEntries(n.toc.map((t) => [t.id, t.text])) }])),
        questions: all.map((q) => {
          const o = { id: q.id, topic: q.topic, type: q.type, section: q.section, q: q.q };
          if (q.code) o.code = q.code;
          if (q.example) o.example = q.example;
          if (q.type === 'type') o.answers = q.answers;
          else {
            o.options = q.options;
            o.answer = q.answer;
          }
          o.why = q.why;
          if (!typeInfo(q.type)) throw new Error(`Unknown quiz type ${q.type}`);
          return o;
        }),
      };
      write('quiz/data.json', JSON.stringify(data));
    }

    write('tags.html', tagsIndex({ ...common, tags: tagsByName }));
    for (const tag of tagsByName) write(`tags/${tag.slug}.html`, tagPage({ ...common, tag }));
    write('dev.html', devPage(common));
    write('404.html', notFoundPage(common));

    const index = {
      v: 1,
      notes: notes.map((n) => ({
        s: n.slug,
        t: n.title,
        f: n.fileName,
        d: n.folder.title,
        u: n.url,
        tags: n.tags.map((t) => t.name),
        sec: n.sections.map((s) => ({ id: s.id, h: s.heading, x: s.text })),
      })),
    };
    write('search-index.json', JSON.stringify(index));

    write('robots.txt', `User-agent: *\nAllow: /\n${site.url ? `\nSitemap: ${site.url}/sitemap.xml\n` : ''}`);

    if (site.url) {
      const day = (iso) => {
        const d = new Date(iso);
        return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
      };
      const newest = notes.reduce((m, n) => (Date.parse(n.added) > Date.parse(m) ? n.added : m), notes[0] ? notes[0].added : '');
      const entry = (loc, iso) => `<url><loc>${xmlEscape(site.url + loc)}</loc>${iso && day(iso) ? `<lastmod>${day(iso)}</lastmod>` : ''}</url>`;
      const urls = [entry('/', newest), ...notes.map((n) => entry(n.url, n.added)), entry('/tags'), ...tagsByName.map((t) => entry(t.url)), ...quizPaths.map((p) => entry(p))];
      write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
    }

    const files = walk(tmp);
    const allowed = new Set(['index.html', '404.html', 'tags.html', 'dev.html', 'search-index.json', 'robots.txt']);
    if (site.url) allowed.add('sitemap.xml');
    for (const n of notes) allowed.add(`notes/${n.slug}.html`);
    for (const t of tagsByName) allowed.add(`tags/${t.slug}.html`);
    if (quizzes.length) {
      for (const f of ['quiz.html', 'quiz/mix.html', 'quiz/mistakes.html', 'quiz/recall.html', 'quiz/data.json']) allowed.add(f);
      for (const n of quizzes) allowed.add(`quiz/${n.slug}.html`);
      for (const p of quizPaths.filter((x) => x.startsWith('/quiz/type/'))) allowed.add(`${p.slice(1)}.html`);
    }
    for (const f of files) {
      if (f.toLowerCase().endsWith('.md')) throw new Error(`Output contains a Markdown file: ${f}`);
      if (!allowed.has(f) && !/^assets\/[^/]+$/.test(f)) throw new Error(`Output contains an unexpected file: ${f}`);
      if (f.endsWith('.html') && fs.readFileSync(path.join(tmp, f), 'utf8').includes('style="')) throw new Error(`Output file has an inline style attribute: ${f}`);
    }
    for (const a of allowed) if (!files.includes(a)) throw new Error(`Output is missing ${a}`);

    fs.rmSync(outDir, { recursive: true, force: true });
    fs.renameSync(tmp, outDir);
    return { notes: notes.length, tags: tags.length, folders: folders.length, quizzes: quizzes.length, questions: quizzes.reduce((n, x) => n + x.quiz.questions.length, 0), warnings, files };
  } catch (err) {
    fs.rmSync(tmp, { recursive: true, force: true });
    throw err;
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const start = Date.now();
  build()
    .then((r) => {
      console.log(`Built ${r.notes} notes, ${r.tags} tags, ${r.questions} quiz questions → dist/ (${Date.now() - start} ms)`);
      for (const w of r.warnings) console.log(`warning: ${w}`);
    })
    .catch((err) => {
      for (const line of (err.errors || [err.message])) console.error(`error: ${line}`);
      process.exitCode = 1;
    });
}
