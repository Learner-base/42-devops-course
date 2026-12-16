(() => {
  'use strict';

  const KEY = 'quiz-session-v1';
  const navEntry = performance.getEntriesByType ? performance.getEntriesByType('navigation')[0] : null;
  if (navEntry && navEntry.type === 'reload') {
    try {
      sessionStorage.removeItem(KEY);
    } catch {}
  }
  const loadSession = () => {
    try {
      const s = JSON.parse(sessionStorage.getItem(KEY));
      return s && s.r ? s : { r: {} };
    } catch {
      return { r: {} };
    }
  };
  const record = (q, ok) => {
    const s = loadSession();
    s.r[q.id] = { t: q.topic, ok };
    try {
      sessionStorage.setItem(KEY, JSON.stringify(s));
    } catch {}
  };

  const el = (tag, cls, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  };
  const rich = (tag, cls, text) => {
    const e = el(tag, cls);
    String(text)
      .split('`')
      .forEach((part, i) => {
        if (!part) return;
        e.append(i % 2 ? el('code', 'md-code', part) : document.createTextNode(part));
      });
    return e;
  };
  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const normCmd = (s) =>
    String(s)
      .trim()
      .replace(/^\$\s*/, '')
      .replace(/[‘’]/g, "'")
      .replace(/[“”]/g, '"')
      .replace(/\s+/g, ' ')
      .replace(/\s*;$/, '');

  const homeRows = document.querySelectorAll('[data-quiz-topic-row]');
  if (homeRows.length) {
    const r = Object.values(loadSession().r);
    const ok = r.filter((x) => x.ok).length;
    const wrong = r.length - ok;
    const score = document.querySelector('[data-quiz-session-score]');
    if (score) score.textContent = String(ok);
    const badge = document.querySelector('[data-quiz-mistakes-count]');
    if (badge && wrong) {
      badge.textContent = String(wrong);
      badge.hidden = false;
    }
    homeRows.forEach((row) => {
      const slug = row.getAttribute('data-quiz-topic-row');
      const mine = r.filter((x) => x.t === slug);
      if (!mine.length) return;
      const meta = row.querySelector('[data-quiz-topic-meta]');
      meta.textContent = `${mine.filter((x) => x.ok).length}/${row.getAttribute('data-total')} correct`;
      meta.classList.add('is-done');
    });
  }

  const app = document.querySelector('[data-quiz]');
  if (!app) return;
  const stage = app.querySelector('[data-quiz-stage]');
  const mode = app.getAttribute('data-mode');
  const topic = app.getAttribute('data-topic');
  const qtype = app.getAttribute('data-type');
  const limit = Number(app.getAttribute('data-limit')) || 0;
  const nextUrl = app.getAttribute('data-next-url');
  const nextTitle = app.getAttribute('data-next-title');
  const filterBtns = Array.from(app.querySelectorAll('[data-quiz-filter]'));

  let data = null;
  let filter = 'all';
  let run = null;

  const showMessage = (text, link) => {
    stage.replaceChildren();
    const box = el('div', 'quiz-card quiz-empty');
    box.append(el('p', '', text));
    if (link) {
      const a = el('a', 'btn', link.label);
      a.href = link.url;
      box.append(a);
    }
    stage.append(box);
  };

  const pool = () => {
    let qs = data.questions;
    if (mode === 'topic') qs = qs.filter((q) => q.topic === topic);
    if (mode === 'type') qs = qs.filter((q) => q.type === qtype);
    if (mode === 'mistakes') {
      const r = loadSession().r;
      qs = qs.filter((q) => r[q.id] && r[q.id].ok === false);
    }
    if (filter !== 'all') qs = qs.filter((q) => q.type === filter);
    return qs;
  };

  const prepare = (q) => {
    if (q.type === 'type' || q.options.length === 2) return { ...q };
    const order = shuffle(q.options.map((_, i) => i));
    return { ...q, options: order.map((i) => q.options[i]), answer: order.indexOf(q.answer) };
  };

  const start = (list) => {
    let qs = shuffle(list);
    if (limit) qs = qs.slice(0, limit);
    run = { list: qs.map(prepare), i: 0, results: [], answered: false };
    if (!run.list.length) {
      if (mode === 'mistakes') showMessage("Hozircha xato yo'q. Savollarga javob bering — xato qilinganlari shu yerda yig'iladi.", { label: 'Back to Quiz', url: '/quiz' });
      else showMessage("Bu bo'limda savol yo'q.");
      return;
    }
    renderQuestion();
  };

  const sectionLink = (q) => {
    const t = data.topics[q.topic];
    const a = el('a', 'quiz-source');
    a.href = `${t.url}#${q.section}`;
    a.textContent = `Note'da o'qish: ${t.title} › ${t.sections[q.section] || q.section}`;
    return a;
  };

  const progress = () => {
    const wrap = el('div', 'quiz-progress');
    const bar = el('progress', 'quiz-bar');
    bar.max = run.list.length;
    bar.value = run.i + (run.answered ? 1 : 0);
    bar.setAttribute('aria-label', 'Progress');
    const meta = el('div', 'quiz-progress-meta');
    const ok = run.results.filter((x) => x.ok).length;
    meta.append(el('span', '', `Question ${run.i + 1} of ${run.list.length}`), el('span', '', `${ok} correct · ${run.results.length - ok} wrong`));
    wrap.append(bar, meta);
    return wrap;
  };

  const answer = (ok, chosenText) => {
    const q = run.list[run.i];
    run.answered = true;
    run.results.push({ q, ok });
    record(q, ok);
    const card = stage.querySelector('.quiz-card');
    const fb = el('div', `quiz-feedback ${ok ? 'is-ok' : 'is-bad'}`);
    const right = q.type === 'type' ? q.answers[0] : q.options[q.answer];
    fb.append(el('p', 'quiz-feedback-head', ok ? "To'g'ri" : `Noto'g'ri — javob: ${right}`));
    if (!ok && chosenText) fb.append(rich('p', 'quiz-feedback-you', `Sizning javobingiz: ${chosenText}`));
    fb.append(rich('p', 'quiz-why', q.why));
    if (q.example) {
      const ex = el('div', 'quiz-example');
      const pre = el('pre', 'quiz-code');
      pre.append(el('code', '', q.example));
      ex.append(el('p', 'quiz-example-label', 'Misol'), pre);
      fb.append(ex);
    }
    fb.append(sectionLink(q));
    card.querySelector('.quiz-actions').before(fb);
    const next = card.querySelector('[data-quiz-next]');
    next.hidden = false;
    next.focus();
    stage.querySelector('.quiz-progress').replaceWith(progress());
  };

  const renderQuestion = () => {
    run.answered = false;
    const q = run.list[run.i];
    stage.replaceChildren(progress());
    const card = el('section', 'quiz-card');
    card.setAttribute('lang', 'uz');
    const tags = el('div', 'quiz-tags');
    tags.append(el('span', 'quiz-type', data.types[q.type]));
    if (mode !== 'topic') tags.append(el('span', 'quiz-chip', data.topics[q.topic].title));
    tags.append(el('span', 'quiz-chip', `Bo'lim: ${data.topics[q.topic].sections[q.section] || q.section}`));
    card.append(tags, rich('h2', 'quiz-q', q.q));
    if (q.code) {
      const pre = el('pre', 'quiz-code');
      pre.append(el('code', '', q.code));
      card.append(pre);
    }

    if (q.type === 'type') {
      const form = el('form', 'quiz-type-form');
      const id = `quiz-input-${run.i}`;
      const label = el('label', 'visually-hidden', 'Your command');
      label.htmlFor = id;
      const input = el('input', 'quiz-input');
      input.id = id;
      input.type = 'text';
      input.autocomplete = 'off';
      input.spellcheck = false;
      input.setAttribute('autocapitalize', 'off');
      input.placeholder = '$ buyruqni yozing';
      const btn = el('button', 'btn btn-primary', 'Check');
      btn.type = 'submit';
      const err = el('p', 'quiz-error');
      err.hidden = true;
      input.addEventListener('input', () => (err.hidden = true));
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (run.answered) return;
        const v = input.value;
        if (!v.trim()) {
          err.textContent = 'Type a command first.';
          err.hidden = false;
          input.focus();
          return;
        }
        const ok = q.answers.some((a) => normCmd(a) === normCmd(v));
        input.readOnly = true;
        btn.hidden = true;
        input.classList.add(ok ? 'is-ok' : 'is-bad');
        answer(ok, ok ? null : v);
      });
      const row = el('div', 'quiz-type-row');
      row.append(input, btn);
      form.append(label, row, err);
      card.append(form);
      setTimeout(() => input.focus(), 0);
    } else {
      const list = el('div', 'quiz-options');
      q.options.forEach((text, k) => {
        const b = el('button', 'quiz-opt');
        b.type = 'button';
        b.append(el('span', 'quiz-key', String(k + 1)), rich('span', 'quiz-opt-text', text));
        b.addEventListener('click', () => pick(k));
        list.append(b);
      });
      card.append(list);
    }

    const actions = el('div', 'quiz-actions');
    actions.append(el('span', 'quiz-hint', q.type === 'type' ? 'Enter to check, then Enter for next' : 'Keys 1–4 to answer, Enter for next'));
    const next = el('button', 'btn btn-primary', run.i + 1 < run.list.length ? 'Next question' : 'See results');
    next.type = 'button';
    next.hidden = true;
    next.setAttribute('data-quiz-next', '');
    next.addEventListener('click', goNext);
    actions.append(next);
    card.append(actions);
    stage.append(card);
  };

  const pick = (k) => {
    if (!run || run.answered) return;
    const q = run.list[run.i];
    if (q.type === 'type' || k >= q.options.length) return;
    const btns = stage.querySelectorAll('.quiz-opt');
    btns.forEach((b, i) => {
      b.setAttribute('aria-disabled', 'true');
      if (i === q.answer) {
        b.classList.add('is-ok');
        b.append(el('span', 'quiz-mark', 'Correct'));
      } else if (i === k) {
        b.classList.add('is-bad');
        b.append(el('span', 'quiz-mark', 'Your answer'));
      }
    });
    answer(k === q.answer, null);
  };

  const goNext = () => {
    if (!run || !run.answered) return;
    run.i++;
    if (run.i < run.list.length) renderQuestion();
    else renderResults();
    stage.scrollIntoView({ block: 'start' });
  };

  const renderResults = () => {
    const res = run.results;
    const ok = res.filter((x) => x.ok).length;
    stage.replaceChildren();
    const card = el('section', 'quiz-card quiz-results');
    const head = el('div', 'quiz-score');
    head.append(el('strong', '', String(ok)), el('span', '', ` of ${res.length} correct`));
    const bar = el('progress', 'quiz-bar');
    bar.max = res.length;
    bar.value = ok;
    bar.setAttribute('aria-label', 'Score');
    card.append(head, bar);

    const byType = {};
    res.forEach((x) => {
      const t = (byType[x.q.type] = byType[x.q.type] || { ok: 0, n: 0 });
      t.n++;
      if (x.ok) t.ok++;
    });
    card.append(el('h3', 'quiz-h3', 'By question type'));
    const grid = el('div', 'quiz-type-grid');
    Object.keys(data.types).forEach((id) => {
      const t = byType[id];
      if (!t) return;
      const box = el('div', `quiz-type-box${t.ok * 2 < t.n ? ' is-weak' : ''}`);
      box.append(el('span', '', data.types[id]), el('strong', '', `${t.ok}/${t.n}`));
      grid.append(box);
    });
    card.append(grid);

    const wrong = res.filter((x) => !x.ok);
    if (wrong.length) {
      card.append(el('h3', 'quiz-h3', `Mistakes (${wrong.length})`));
      const ul = el('ul', 'quiz-mistakes');
      ul.setAttribute('lang', 'uz');
      wrong.forEach((x) => {
        const li = el('li');
        li.append(el('span', 'quiz-type', data.types[x.q.type]), rich('span', 'quiz-mistake-q', x.q.q), sectionLink(x.q));
        ul.append(li);
      });
      card.append(ul);
    } else {
      card.append(el('p', 'quiz-note', "Hammasi to'g'ri. Keyingi mavzuga o'ting yoki Recall cards bilan takrorlang."));
    }

    const actions = el('div', 'quiz-end-actions');
    if (wrong.length) {
      const retry = el('button', 'btn btn-primary', 'Retry mistakes');
      retry.type = 'button';
      retry.addEventListener('click', () => start(wrong.map((x) => data.questions.find((q) => q.id === x.q.id))));
      actions.append(retry);
    }
    const again = el('button', 'btn', 'Start again');
    again.type = 'button';
    again.addEventListener('click', () => start(pool()));
    actions.append(again);
    const link = el('a', 'btn quiz-next-link', nextUrl ? `Next topic: ${nextTitle}` : 'Back to Quiz');
    link.href = nextUrl || '/quiz';
    actions.append(link);
    card.append(actions);
    stage.append(card);
  };

  filterBtns.forEach((b) =>
    b.addEventListener('click', () => {
      filter = b.getAttribute('data-quiz-filter');
      filterBtns.forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
      if (data) start(pool());
    }),
  );

  document.addEventListener('keydown', (e) => {
    if (!run || e.metaKey || e.ctrlKey || e.altKey) return;
    const t = e.target;
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) {
      if (e.key === 'Enter' && run.answered && t.classList.contains('quiz-input')) {
        e.preventDefault();
        goNext();
      }
      return;
    }
    const search = document.getElementById('search');
    if (search && !search.hidden) return;
    if (/^[1-4]$/.test(e.key) && !run.answered) {
      e.preventDefault();
      pick(Number(e.key) - 1);
    } else if (e.key === 'Enter' && run.answered && !(t && (t.tagName === 'A' || t.tagName === 'BUTTON') && !t.hasAttribute('data-quiz-next'))) {
      e.preventDefault();
      goNext();
    }
  });

  fetch('/quiz/data.json')
    .then((r) => {
      if (!r.ok) throw new Error(String(r.status));
      return r.json();
    })
    .then((d) => {
      data = d;
      start(pool());
    })
    .catch(() => showMessage("Couldn't load the questions. Reload the page to try again."));
})();
