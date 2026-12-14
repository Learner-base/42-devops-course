const FENCE_RE = /^( {0,3})(`{3,}|~{3,})[ \t]*([^\s`]*)[^`]*$/;
const HEADING_RE = /^ {0,3}(#{1,6})(?:[ \t]+(.*?))?(?:[ \t]+#+)?[ \t]*$/;
const HR_RE = /^ {0,3}([-*_])( *\1){2,} *$/;
const DETAILS_RE = /^\s*<details(\s[^>]*)?>/i;
const QUOTE_RE = /^ {0,3}>/;
const LIST_RE = /^( {0,3})([-*+]|\d{1,9}[.)])(?:( +)(.*))?$/;
const DELIM_RE = /^\s*\|?\s*:?-{1,}:?\s*(\|\s*:?-{1,}:?\s*)*\|?\s*$/;
const SHELL_LANGS = new Set(['bash', 'sh', 'shell', 'zsh']);

export function escapeHtml(text) {
  return String(text)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function tagSlug(name) {
  return String(name)
    .toLowerCase()
    .trim()
    .replace(/[^\p{L}\p{N}_-]+/gu, '-')
    .replace(/^-+|-+$/g, '');
}

export function slugifyHeading(text, usedIds) {
  const base =
    String(text)
      .toLowerCase()
      .replace(/['’ʻ‘`]/g, '')
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '') || 'section';
  let id = base;
  let n = 2;
  while (usedIds.has(id)) id = `${base}-${n++}`;
  usedIds.add(id);
  return id;
}

function cleanTag(raw) {
  return String(raw)
    .trim()
    .replace(/^(["'])(.*)\1$/, '$2')
    .trim()
    .replace(/^#/, '')
    .toLowerCase()
    .trim();
}

export function parseFrontmatter(source) {
  const src = String(source).replace(/^﻿/, '').replace(/\r\n?/g, '\n');
  const lines = src.split('\n');
  if (lines[0] !== '---') return { tags: [], body: src };
  let end = -1;
  for (let i = 1; i < lines.length; i++) {
    if (lines[i] === '---' || lines[i] === '...') {
      end = i;
      break;
    }
  }
  if (end < 0) return { tags: [], body: src };
  const fm = lines.slice(1, end);
  const raw = [];
  for (let i = 0; i < fm.length; i++) {
    const m = /^(tags?)\s*:\s*(.*)$/.exec(fm[i]);
    if (!m) continue;
    let value = m[2].trim();
    if (value === '') {
      for (let j = i + 1; j < fm.length; j++) {
        const item = /^\s*-\s*(.*)$/.exec(fm[j]);
        if (item) raw.push(item[1]);
        else if (fm[j].trim() !== '') break;
      }
    } else {
      if (value.startsWith('[')) value = value.replace(/^\[/, '').replace(/\]$/, '');
      raw.push(...value.split(','));
    }
  }
  const tags = [];
  for (const t of raw) {
    const tag = cleanTag(t);
    if (tag && !tags.includes(tag)) tags.push(tag);
  }
  return { tags, body: lines.slice(end + 1).join('\n') };
}

const isBlank = (line) => line.trim() === '';
const indentOf = (line) => line.length - line.trimStart().length;

function dedent(line, n) {
  let i = 0;
  while (i < n && line[i] === ' ') i++;
  return line.slice(i);
}

function splitRow(line) {
  const cells = [];
  let cur = '';
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (c === '\\' && line[i + 1] === '|') {
      cur += '\\|';
      i++;
    } else if (c === '|') {
      cells.push(cur);
      cur = '';
    } else cur += c;
  }
  cells.push(cur);
  const t = line.trim();
  if (t.startsWith('|')) cells.shift();
  if (t.endsWith('|') && !t.endsWith('\\|') && cells.length) cells.pop();
  return cells.map((c) => c.trim());
}

function isTableStart(lines, i) {
  const line = lines[i];
  const next = lines[i + 1];
  if (next === undefined || !line.includes('|') || !DELIM_RE.test(next)) return false;
  if (!next.includes('|') && splitRow(line).length < 2) return false;
  return splitRow(line).length === splitRow(next).length;
}

function isBlockStart(lines, i) {
  const line = lines[i];
  return (
    FENCE_RE.test(line) ||
    HEADING_RE.test(line) ||
    HR_RE.test(line) ||
    DETAILS_RE.test(line) ||
    QUOTE_RE.test(line) ||
    LIST_RE.test(line) ||
    isTableStart(lines, i)
  );
}

function canInterruptParagraph(lines, i) {
  if (!isBlockStart(lines, i)) return false;
  const m = LIST_RE.exec(lines[i]);
  if (m && !HR_RE.test(lines[i])) {
    if (!m[4] || !m[4].trim()) return false;
    if (/\d/.test(m[2]) && parseInt(m[2], 10) !== 1) return false;
  }
  return true;
}

function findDetailsEnd(lines, i) {
  let level = 0;
  for (let j = i; j < lines.length; j++) {
    level += (lines[j].match(/<details[\s>]/gi) || []).length;
    level -= (lines[j].match(/<\/details\s*>/gi) || []).length;
    if (level <= 0) return j;
  }
  return lines.length - 1;
}

function joinPlain(parts) {
  return parts.filter(Boolean).join(' ');
}

function parseBlocks(lines, ctx, depth) {
  const blocks = [];
  let para = null;

  const flush = () => {
    if (!para) return;
    const text = para.map((l) => l.trim()).join('\n');
    const r = renderInline(text, ctx);
    const plain = r.plain.replace(/\s+/g, ' ').trim();
    blocks.push({ type: 'p', inner: r.html.replace(/\n/g, '<br>'), html: `<p>${r.html.replace(/\n/g, '<br>')}</p>`, plain, prose: plain });
    para = null;
  };

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (isBlank(line)) {
      flush();
      i++;
      continue;
    }
    if (para && !canInterruptParagraph(lines, i)) {
      para.push(line);
      i++;
      continue;
    }
    flush();
    let m;

    if ((m = FENCE_RE.exec(line))) {
      const ind = m[1].length;
      const fence = m[2];
      const lang = (m[3] || '').toLowerCase();
      const closeRe = new RegExp(`^ {0,3}${fence[0] === '`' ? '`' : '~'}{${fence.length},}\\s*$`);
      const content = [];
      let j = i + 1;
      while (j < lines.length && !closeRe.test(lines[j])) {
        content.push(dedent(lines[j], ind));
        j++;
      }
      const code = content.join('\n');
      let label = m[3] || 'text';
      if (lang === 'txt' || lang === 'text' || lang === '') label = 'text';
      const body = SHELL_LANGS.has(lang) ? highlightShell(code) : escapeHtml(code);
      const cls = escapeHtml(label.toLowerCase());
      blocks.push({
        type: 'code',
        html: `<div class="code-block"><div class="code-head"><span class="code-lang">${escapeHtml(label)}</span><button type="button" class="code-copy" aria-label="Copy code">Copy</button></div><pre><code class="language-${cls}">${body}</code></pre></div>`,
        plain: code.replace(/\s+/g, ' ').trim(),
        prose: '',
      });
      i = j + 1;
      continue;
    }

    if ((m = HEADING_RE.exec(line))) {
      const level = m[1].length;
      const r = renderInline((m[2] || '').trim(), ctx);
      const plain = r.plain.replace(/\s+/g, ' ').trim();
      if (level === 1 && depth === 0 && ctx.title === null) {
        ctx.title = plain;
        blocks.push({ type: 'title', html: '', plain: '', prose: '' });
        i++;
        continue;
      }
      const id = slugifyHeading(plain, ctx.usedIds);
      const tag = level === 1 ? 'h2' : `h${level}`;
      const cls = level === 1 ? 'md-h md-h1' : 'md-h';
      const toc = depth === 0 && level <= 3;
      const tocLevel = level === 1 ? 2 : level;
      if (toc) ctx.headings.push({ level: tocLevel, id, text: plain });
      blocks.push({
        type: 'heading',
        toc,
        id,
        html: `<${tag} id="${escapeHtml(id)}" class="${cls}">${r.html}<a class="anchor" href="#${escapeHtml(id)}" aria-label="Link to this section">#</a></${tag}>`,
        plain,
        prose: plain,
      });
      i++;
      continue;
    }

    if (HR_RE.test(line)) {
      blocks.push({ type: 'hr', html: '<hr class="md-hr">', plain: '', prose: '' });
      i++;
      continue;
    }

    if ((m = DETAILS_RE.exec(line))) {
      const end = findDetailsEnd(lines, i);
      const chunk = lines.slice(i, end + 1).join('\n');
      const open = DETAILS_RE.exec(chunk);
      const isOpen = Boolean(open[1] && /\bopen\b/i.test(open[1]));
      let rest = chunk.slice(open[0].length);
      let summary = { html: 'Details', plain: 'Details' };
      const sm = /^\s*<summary(?:\s[^>]*)?>([\s\S]*?)<\/summary\s*>/i.exec(rest);
      if (sm) {
        summary = renderInline(sm[1].replace(/\s+/g, ' ').trim(), ctx);
        rest = rest.slice(sm[0].length);
      }
      let after = '';
      const close = rest.toLowerCase().lastIndexOf('</details');
      if (close >= 0) {
        after = rest.slice(close).replace(/^<\/details\s*>/i, '');
        rest = rest.slice(0, close);
      }
      let bodyLines = rest.split('\n');
      const ind = Math.min(...bodyLines.filter((l) => !isBlank(l)).map(indentOf), Infinity);
      if (Number.isFinite(ind) && ind > 0) bodyLines = bodyLines.map((l) => dedent(l, ind));
      const inner = parseBlocks(bodyLines, ctx, depth + 1);
      blocks.push({
        type: 'details',
        html: `<details class="toggle"${isOpen ? ' open' : ''}><summary>${summary.html}</summary><div class="toggle-body">${inner.map((b) => b.html).join('\n')}</div></details>`,
        plain: joinPlain([summary.plain, ...inner.map((b) => b.plain)]),
        prose: joinPlain([summary.plain, ...inner.map((b) => b.prose)]),
      });
      if (after.trim()) {
        lines[end] = after;
        i = end;
      } else i = end + 1;
      continue;
    }

    if (QUOTE_RE.test(line)) {
      const content = [];
      let j = i;
      while (j < lines.length && !isBlank(lines[j])) {
        if (QUOTE_RE.test(lines[j])) content.push(lines[j].replace(/^ {0,3}> ?/, ''));
        else if (!isBlockStart(lines, j)) content.push(lines[j]);
        else break;
        j++;
      }
      const inner = parseBlocks(content, ctx, depth + 1);
      blocks.push({
        type: 'quote',
        html: `<blockquote class="md-quote">${inner.map((b) => b.html).join('\n')}</blockquote>`,
        plain: joinPlain(inner.map((b) => b.plain)),
        prose: joinPlain(inner.map((b) => b.prose)),
      });
      i = j;
      continue;
    }

    if (isTableStart(lines, i)) {
      const head = splitRow(line);
      const aligns = splitRow(lines[i + 1]).map((c) => {
        const l = c.startsWith(':');
        const r = c.endsWith(':');
        if (l && r) return 'align-center';
        if (r) return 'align-right';
        if (l) return 'align-left';
        return '';
      });
      const cell = (tag, text, k) => {
        const r = renderInline(text.replace(/\\\|/g, '|'), ctx);
        plains.push(r.plain);
        return `<${tag}${aligns[k] ? ` class="${aligns[k]}"` : ''}>${r.html}</${tag}>`;
      };
      const plains = [];
      const headHtml = head.map((c, k) => cell('th', c, k)).join('');
      const rows = [];
      let j = i + 2;
      while (j < lines.length && !isBlank(lines[j]) && lines[j].includes('|')) {
        const cells = splitRow(lines[j]);
        const row = [];
        for (let k = 0; k < head.length; k++) row.push(cell('td', cells[k] || '', k));
        rows.push(`<tr>${row.join('')}</tr>`);
        j++;
      }
      const plain = joinPlain(plains).replace(/\s+/g, ' ').trim();
      blocks.push({
        type: 'table',
        html: `<div class="table-wrap"><table class="md-table"><thead><tr>${headHtml}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`,
        plain,
        prose: plain,
      });
      i = j;
      continue;
    }

    if ((m = LIST_RE.exec(line))) {
      const r = parseList(lines, i, ctx, depth);
      blocks.push(r.block);
      i = r.next;
      continue;
    }

    para = [line];
    i++;
  }
  flush();
  return blocks;
}

function parseList(lines, i, ctx, depth) {
  const first = LIST_RE.exec(lines[i]);
  const indent = first[1].length;
  const ordered = /\d/.test(first[2]);
  const start = ordered ? parseInt(first[2], 10) : 1;
  const items = [];
  let loose = false;
  let j = i;

  while (j < lines.length) {
    const m = LIST_RE.exec(lines[j]);
    if (!m || HR_RE.test(lines[j]) || m[1].length !== indent || /\d/.test(m[2]) !== ordered) break;
    const marker = m[2];
    const spaces = (m[3] || '').length;
    let content = m[4] || '';
    let ci;
    if (!m[3] || content === '') ci = indent + marker.length + 1;
    else if (spaces > 4) {
      ci = indent + marker.length + 1;
      content = ' '.repeat(spaces - 1) + content;
    } else ci = indent + marker.length + spaces;

    const itemLines = [content];
    let inFence = /^ {0,3}(`{3,}|~{3,})/.test(content);
    let k = j + 1;
    while (k < lines.length) {
      const L = lines[k];
      if (isBlank(L)) {
        itemLines.push('');
        k++;
        continue;
      }
      if (indentOf(L) >= ci) {
        const d = L.slice(ci);
        if (/^ {0,3}(`{3,}|~{3,})/.test(d)) inFence = !inFence;
        itemLines.push(d);
        k++;
        continue;
      }
      if (!inFence && !isBlank(lines[k - 1]) && !isBlockStart(lines, k)) {
        itemLines.push(L.trimStart());
        k++;
        continue;
      }
      if (ordered && !inFence && DETAILS_RE.test(L)) {
        const end = findDetailsEnd(lines, k);
        for (let x = k; x <= end; x++) itemLines.push(lines[x]);
        k = end + 1;
        continue;
      }
      break;
    }
    let trailing = 0;
    while (itemLines.length > 1 && itemLines[itemLines.length - 1] === '') {
      itemLines.pop();
      trailing++;
    }
    if (itemLines.includes('')) loose = true;
    items.push(itemLines);
    j = k;
    if (trailing > 0 && j < lines.length) {
      const n = LIST_RE.exec(lines[j]);
      if (n && !HR_RE.test(lines[j]) && n[1].length === indent && /\d/.test(n[2]) === ordered) loose = true;
    }
  }

  const htmlItems = [];
  const plains = [];
  const proses = [];
  for (const itemLines of items) {
    const blocks = parseBlocks(itemLines, ctx, depth + 1);
    const html = blocks.map((b) => (!loose && b.type === 'p' ? b.inner : b.html)).join('\n');
    htmlItems.push(`<li>${html}</li>`);
    plains.push(joinPlain(blocks.map((b) => b.plain)));
    proses.push(joinPlain(blocks.map((b) => b.prose)));
  }
  const tag = ordered ? 'ol' : 'ul';
  const startAttr = ordered && start !== 1 ? ` start="${start}"` : '';
  return {
    block: {
      type: 'list',
      html: `<${tag} class="md-list"${startAttr}>${htmlItems.join('')}</${tag}>`,
      plain: joinPlain(plains),
      prose: joinPlain(proses),
    },
    next: j,
  };
}

function highlightShellLine(line) {
  let out = '';
  let buf = '';
  const flush = () => {
    out += escapeHtml(buf);
    buf = '';
  };
  let i = 0;
  while (i < line.length) {
    const c = line[i];
    if (c === '\\') {
      buf += line.slice(i, i + 2);
      i += 2;
      continue;
    }
    if (c === "'" || c === '"') {
      flush();
      let j = i + 1;
      while (j < line.length) {
        if (c === '"' && line[j] === '\\') {
          j += 2;
          continue;
        }
        if (line[j] === c) {
          j++;
          break;
        }
        j++;
      }
      j = Math.min(j, line.length);
      out += `<span class="tok-string">${escapeHtml(line.slice(i, j))}</span>`;
      i = j;
      continue;
    }
    if (c === '#' && (line.slice(0, i).trim() === '' || line[i - 1] === ' ' || line[i - 1] === '\t')) {
      flush();
      out += `<span class="tok-comment">${escapeHtml(line.slice(i))}</span>`;
      return out;
    }
    buf += c;
    i++;
  }
  flush();
  return out;
}

function highlightShell(code) {
  return code.split('\n').map(highlightShellLine).join('\n');
}

const unescapeHtml = (s) =>
  s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');

function restore(s, arr) {
  let prev;
  do {
    prev = s;
    s = s.replace(/\u0000(\d+)\u0000/g, (_, n) => arr[Number(n)]);
  } while (s !== prev && s.includes('\u0000'));
  return s;
}

function isSafeUrl(url) {
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(url);
  if (!scheme) return true;
  return ['http', 'https', 'mailto'].includes(scheme[1].toLowerCase());
}

function findClose(s, i, open, close) {
  let level = 0;
  for (let j = i; j < s.length; j++) {
    if (s[j] === '\\') {
      j++;
      continue;
    }
    if (s[j] === open) level++;
    else if (s[j] === close) {
      level--;
      if (level === 0) return j;
    }
  }
  return -1;
}

const STRONG_RES = [/\*\*(?=\S)(.+?)(?<=\S)\*\*/gu, /(?<![\p{L}\p{N}_])__(?=\S)(.+?)(?<=\S)__(?![\p{L}\p{N}_])/gu];
const EM_RES = [
  /(?<![\p{L}\p{N}*\\])\*(?=[^\s*])(.+?)(?<=[^\s*])\*(?![\p{L}\p{N}*])/gu,
  /(?<![\p{L}\p{N}_\\])_(?=\S)(.+?)(?<=\S)_(?![\p{L}\p{N}_])/gu,
];
const DEL_RE = /~~(?=\S)(.+?)(?<=\S)~~/gu;
const TAG_RE = /(^|[\s(])#([\p{L}\p{N}_/-]*[\p{L}_/-][\p{L}\p{N}_/-]*)/gu;

function inlineStage(src, ctx, st, nested) {
  const put = (html, plain) => {
    st.html.push(html);
    st.plain.push(plain);
    return `\u0000${st.html.length - 1}\u0000`;
  };
  let s = '';
  for (let i = 0; i < src.length; ) {
    if (src[i] === '\\' && src[i + 1] === '`') {
      s += '\\`';
      i += 2;
      continue;
    }
    if (src[i] !== '`') {
      s += src[i++];
      continue;
    }
    let j = i;
    while (src[j] === '`') j++;
    const n = j - i;
    let found = -1;
    for (let k = j; k < src.length; ) {
      if (src[k] !== '`') {
        k++;
        continue;
      }
      let e = k;
      while (src[e] === '`') e++;
      if (e - k === n) {
        found = k;
        break;
      }
      k = e;
    }
    if (found < 0) {
      s += src.slice(i, j);
      i = j;
      continue;
    }
    let content = src.slice(j, found).replace(/\n/g, ' ');
    if (content.length >= 2 && content[0] === ' ' && content[content.length - 1] === ' ' && content.trim()) {
      content = content.slice(1, -1);
    }
    s += put(`<code class="md-code">${escapeHtml(content)}</code>`, content);
    i = found + n;
  }

  s = s.replace(/\\([\\`*_{}[\]()#+\-.!|<>~])/g, (_, c) => put(escapeHtml(c), c));

  if (!nested) {
    s = s.replace(/<(https?:\/\/[^\s<>]+)>/g, (_, u) =>
      put(`<a class="ext-link" href="${escapeHtml(u)}" target="_blank" rel="noopener noreferrer">${escapeHtml(u)}</a>`, u),
    );

    let out = '';
    for (let i = 0; i < s.length; ) {
      if (s[i] === '[') {
        const close = findClose(s, i, '[', ']');
        if (close > 0 && s[close + 1] === '(') {
          const pclose = findClose(s, close + 1, '(', ')');
          if (pclose > 0) {
            const dest = s.slice(close + 2, pclose).trim();
            const dm = /^(<[^>]*>|\S+)(?:\s+("[^"]*"|'[^']*'|\([^)]*\)))?$/.exec(dest);
            if (dm && !dest.includes('\u0000')) {
              let url = dm[1];
              if (url.startsWith('<')) url = url.slice(1, -1);
              const inner = inlineStage(s.slice(i + 1, close), ctx, st, true);
              out += put(linkHtml(inner.h, url, ctx), inner.p);
              i = pclose + 1;
              continue;
            }
          }
        }
      }
      out += s[i++];
    }
    s = out;

    s = s.replace(/https?:\/\/[^\s<>"\u0000]+/g, (match) => {
      let url = match;
      let tail = '';
      for (;;) {
        const last = url[url.length - 1];
        if ('.,;:!?'.includes(last)) {
          tail = last + tail;
          url = url.slice(0, -1);
        } else if (last === ')' && (url.match(/\)/g) || []).length > (url.match(/\(/g) || []).length) {
          tail = last + tail;
          url = url.slice(0, -1);
        } else break;
      }
      return put(`<a class="ext-link" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(url)}</a>`, url) + tail;
    });
  }

  let h = escapeHtml(s);
  let p = s;

  for (const re of STRONG_RES) {
    h = h.replace(re, (_, inner) => {
      const plain = restore(unescapeHtml(inner), st.plain).trim();
      const slug = nested ? undefined : ctx.opts.titleToSlug.get(plain);
      if (slug && slug !== ctx.opts.currentSlug) {
        if (!ctx.outgoing.includes(slug)) ctx.outgoing.push(slug);
        return `<a class="note-link" href="/notes/${escapeHtml(slug)}"><strong>${inner}</strong></a>`;
      }
      return `<strong>${inner}</strong>`;
    });
    p = p.replace(re, '$1');
  }
  for (const re of EM_RES) {
    h = h.replace(re, '<em>$1</em>');
    p = p.replace(re, '$1');
  }
  h = h.replace(DEL_RE, '<del>$1</del>');
  p = p.replace(DEL_RE, '$1');

  if (!nested) {
    h = h.replace(TAG_RE, (_, pre, tag) => {
      const name = tag.toLowerCase();
      if (!ctx.inlineTags.includes(name)) ctx.inlineTags.push(name);
      return `${pre}<a class="tag" href="${escapeHtml(ctx.opts.tagUrl(name))}">#${tag}</a>`;
    });
  }
  return { h, p };
}

function linkHtml(textHtml, url, ctx) {
  if (url.startsWith('#')) return `<a href="${escapeHtml(url)}">${textHtml}</a>`;
  const r = ctx.opts.resolveLink(url);
  if (r && r.hidden) return `<span class="note-link-hidden">${textHtml}</span>`;
  if (r && r.url) {
    if (r.slug && r.slug !== ctx.opts.currentSlug && !ctx.outgoing.includes(r.slug)) ctx.outgoing.push(r.slug);
    return `<a class="note-link" href="${escapeHtml(r.url)}">${textHtml}</a>`;
  }
  if (!isSafeUrl(url)) return textHtml;
  return `<a class="ext-link" href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${textHtml}</a>`;
}

function renderInline(text, ctx) {
  const st = { html: [], plain: [] };
  const { h, p } = inlineStage(text, ctx, st, false);
  return { html: restore(h, st.html), plain: restore(p, st.plain) };
}

function cutDescription(text) {
  const t = text.replace(/\s+/g, ' ').trim();
  if (t.length <= 155) return t;
  const cut = t.lastIndexOf(' ', 153);
  return `${t.slice(0, cut > 0 ? cut : 153)}…`;
}

export function renderMarkdown(body, options = {}) {
  const opts = {
    resolveLink: () => null,
    titleToSlug: new Map(),
    currentSlug: null,
    tagUrl: (name) => `/tags/${encodeURIComponent(tagSlug(name))}`,
    ...options,
  };
  const ctx = {
    opts,
    usedIds: new Set(),
    headings: [],
    outgoing: [],
    inlineTags: [],
    title: null,
  };
  const lines = String(body)
    .replace(/^﻿/, '')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.replace(/^[ \t]+/, (ws) => ws.replace(/\t/g, '    ')));
  const blocks = parseBlocks(lines, ctx, 0);

  const sections = [{ id: '', heading: '', parts: [] }];
  let description = null;
  let seenTitle = !blocks.some((b) => b.type === 'title');
  let words = 0;
  for (const b of blocks) {
    if (b.type === 'title') {
      seenTitle = true;
      continue;
    }
    if (b.type === 'heading' && b.toc) {
      sections.push({ id: b.id, heading: b.plain, parts: [] });
    } else {
      sections[sections.length - 1].parts.push(b.plain);
    }
    if (description === null && seenTitle && (b.type === 'p' || b.type === 'quote')) description = cutDescription(b.plain);
    words += (b.prose.match(/\S+/g) || []).length;
  }
  const outSections = sections
    .map((s) => ({ id: s.id, heading: s.heading, text: joinPlain(s.parts).replace(/\s+/g, ' ').trim() }))
    .filter((s, idx) => idx > 0 || s.text !== '');

  return {
    title: ctx.title,
    html: blocks
      .map((b) => b.html)
      .filter(Boolean)
      .join('\n'),
    headings: ctx.headings,
    sections: outSections,
    outgoing: ctx.outgoing,
    inlineTags: ctx.inlineTags,
    description: description || '',
    wordCount: words,
  };
}
