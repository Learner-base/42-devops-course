import { esc, icon } from './partials.mjs';
import { layout, webPageLd } from './layout.mjs';

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

function shell({ site, assets, folders, page, main, wide = false }) {
  page.jsonLd = webPageLd(site, page);
  const body = `<main id="main" class="container quiz-page${wide ? ' quiz-page-wide' : ''}">
${main}
</main>`;
  return layout({ site, assets, folders, page, body, sidebarMode: 'drawer' });
}

const crumbs = (items) =>
  `<nav class="breadcrumb" aria-label="Breadcrumb">${items
    .map((c, i) => (i === items.length - 1 ? `<span aria-current="page">${esc(c.label)}</span>` : `<a href="${esc(c.url)}">${esc(c.label)}</a><span aria-hidden="true">/</span>`))
    .join('')}</nav>`;

export function quizHome({ site, assets, folders, quiz }) {
  const page = {
    title: `Quiz · ${site.name}`,
    description: `${quiz.total} questions from the notes of the ${site.name}, by topic and by question type, with links back to the notes.`,
    path: '/quiz',
    type: 'website',
    bodyClass: 'page-quiz page-quiz-home',
    active: 'quiz',
    robots: 'index,follow',
  };
  const start = [
    { url: '/quiz/mix', ico: 'shuffle', title: 'All mixed', text: `${quiz.topics.length} mavzudan ${quiz.mixSize} ta tasodifiy savol` },
    { url: '/quiz/recall', ico: 'cards', title: 'Recall cards', text: `${quiz.recallCount} ta Recall savoli, ochib tekshiring` },
    { url: '/quiz/mistakes', ico: 'retry', title: 'Mistakes only', text: "Shu tashrifda xato qilingan savollar", badge: true },
  ]
    .map(
      (s) => `<a class="quiz-start" href="${esc(s.url)}">${icon(s.ico, 22)}<span class="quiz-start-title">${esc(s.title)}${s.badge ? ' <span class="quiz-badge" data-quiz-mistakes-count hidden></span>' : ''}</span><span class="quiz-start-text" lang="uz">${esc(s.text)}</span></a>`,
    )
    .join('');
  const types = quiz.types
    .filter((t) => t.count)
    .map((t) => `<a class="quiz-pill" href="${esc(t.url)}">${esc(t.label)} <span>${t.count}</span></a>`)
    .join('');
  const groups = quiz.groups
    .map(
      (g) => `<section class="quiz-group" aria-labelledby="qg-${esc(g.id)}">
<h3 class="quiz-group-title" id="qg-${esc(g.id)}">${esc(g.title)}</h3>
<div class="quiz-topics">${g.topics
        .map(
          (t) =>
            `<a class="quiz-topic" href="${esc(t.url)}" data-quiz-topic-row="${esc(t.slug)}" data-total="${t.count}"><span class="quiz-topic-name">${esc(t.title)}</span><span class="quiz-topic-meta" data-quiz-topic-meta>${plural(t.count, 'question', 'questions')}</span></a>`,
        )
        .join('')}</div>
</section>`,
    )
    .join('\n');

  const main = `${crumbs([{ label: 'Home', url: '/' }, { label: 'Quiz' }])}
<h1 class="quiz-title">Quiz</h1>
<p class="quiz-lead" lang="uz">Notelardagi bilimni mustahkamlash uchun savollar. Har savol note'dagi aniq bo'limga bog'langan. Natijalar sahifa yangilanguncha saqlanadi.</p>
<div class="quiz-stats">
<div class="quiz-stat"><strong>${quiz.total}</strong><span>questions</span></div>
<div class="quiz-stat"><strong>${quiz.topics.length}</strong><span>topics</span></div>
<div class="quiz-stat"><strong>${quiz.types.filter((t) => t.count).length}</strong><span>question types</span></div>
<div class="quiz-stat"><strong data-quiz-session-score>0</strong><span>correct this visit</span></div>
</div>
<h2 class="quiz-h2">Start</h2>
<div class="quiz-starts">${start}</div>
<h2 class="quiz-h2">By question type</h2>
<div class="quiz-pills">${types}</div>
<h2 class="quiz-h2">By topic</h2>
<div class="quiz-groups">${groups}</div>`;
  return shell({ site, assets, folders, page, main, wide: true });
}

export function quizRun({ site, assets, folders, run }) {
  const page = {
    title: `${run.title} — Quiz · ${site.name}`,
    description: run.description,
    path: run.path,
    type: 'website',
    bodyClass: 'page-quiz',
    active: 'quiz',
    robots: 'index,follow',
  };
  const filters = run.filters.length > 1
    ? `<div class="quiz-filters" role="group" aria-label="Question type">${run.filters
        .map((f, i) => `<button type="button" class="quiz-filter" data-quiz-filter="${esc(f.id)}" aria-pressed="${i === 0 ? 'true' : 'false'}">${esc(f.label)} · ${f.count}</button>`)
        .join('')}</div>`
    : '';
  const head = `<div class="quiz-head">
<div><h1 class="quiz-title">${esc(run.title)}</h1><p class="quiz-sub">${esc(run.sub)}</p></div>
${run.noteUrl ? `<a class="btn" href="${esc(run.noteUrl)}">${icon('file')}<span>Open the note</span></a>` : ''}
</div>`;
  const app = `<div class="quiz-app" data-quiz data-mode="${esc(run.mode)}"${run.topic ? ` data-topic="${esc(run.topic)}"` : ''}${run.qtype ? ` data-type="${esc(run.qtype)}"` : ''}${run.limit ? ` data-limit="${run.limit}"` : ''}${run.next ? ` data-next-url="${esc(run.next.url)}" data-next-title="${esc(run.next.title)}"` : ''}>
${filters}
<div class="quiz-stage" data-quiz-stage aria-live="polite"><p class="quiz-loading">Loading questions…</p></div>
<noscript><p class="quiz-loading">The quiz needs JavaScript. The Recall cards below work without it.</p></noscript>
</div>`;
  const recall = run.recall && run.recall.length
    ? `<section class="quiz-recall" aria-labelledby="recall-cards">
<h2 class="quiz-h2" id="recall-cards">Recall cards <span>${run.recall.length}</span></h2>
<p class="quiz-note">Savolni o'zingiz javob bering, keyin ochib tekshiring.</p>
<div class="prose quiz-recall-list" lang="uz">${run.recall.join('\n')}</div>
</section>`
    : '';
  const main = `${crumbs(run.crumbs)}
${head}
${app}
${run.practice ? practiceCard(run.practice) : ''}
${recall}`;
  return shell({ site, assets, folders, page, main });
}

export function quizRecall({ site, assets, folders, groups, total }) {
  const page = {
    title: `Recall cards — Quiz · ${site.name}`,
    description: `${total} Recall questions from the notes of the ${site.name}. Answer in your head, then open the card to check.`,
    path: '/quiz/recall',
    type: 'website',
    bodyClass: 'page-quiz',
    active: 'quiz',
    robots: 'index,follow',
  };
  const body = groups
    .map(
      (g) => `<section class="quiz-recall" aria-labelledby="rc-${esc(g.slug)}">
<div class="quiz-recall-head"><h2 class="quiz-h2" id="rc-${esc(g.slug)}">${esc(g.title)} <span>${g.cards.length}</span></h2><a href="${esc(g.noteUrl)}#recall">Open in the note</a></div>
<div class="prose quiz-recall-list" lang="uz">${g.cards.join('\n')}</div>
</section>`,
    )
    .join('\n');
  const main = `${crumbs([{ label: 'Home', url: '/' }, { label: 'Quiz', url: '/quiz' }, { label: 'Recall cards' }])}
<div class="quiz-head"><div><h1 class="quiz-title">Recall cards</h1><p class="quiz-sub">${total} cards from ${plural(groups.length, 'topic', 'topics')}</p></div></div>
<p class="quiz-note">Savolni o'zingiz javob bering, keyin ochib tekshiring.</p>
${body}`;
  return shell({ site, assets, folders, page, main });
}

export function practiceCard(p) {
  return `<section class="quiz-block" aria-labelledby="amaliyot">
${icon('terminal', 22)}
<div class="quiz-block-body">
<h2 class="quiz-block-title" id="amaliyot">Amaliyot</h2>
<p lang="uz">${esc(p.task)}</p>
${
  p.url
    ? `<a href="${esc(p.url)}" target="_blank" rel="noopener noreferrer">lab.42.uz · ${esc(p.title)} ${icon('external', 14)}</a>`
    : p.hasMashq
      ? `<a href="${esc(p.noteUrl)}#mashq">Note'dagi Mashq bo'limi ${icon('arrow', 14)}</a>`
      : ''
}
</div>
</section>`;
}

export function testYourselfCard(t) {
  return `<section class="quiz-block" aria-labelledby="test-yourself">
${icon('quiz', 22)}
<div class="quiz-block-body">
<h2 class="quiz-block-title" id="test-yourself">Test yourself</h2>
<p lang="uz">Shu note bo'yicha ${t.count} ta savol${t.recall ? ` va ${t.recall} ta Recall card` : ''}.</p>
</div>
<a class="btn btn-primary" href="${esc(t.url)}">Start quiz ${icon('arrow')}</a>
</section>`;
}
