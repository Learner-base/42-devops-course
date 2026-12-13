import { esc, icon, tagChip, sidebar } from './partials.mjs';
import { layout, personNode } from './layout.mjs';

function tocItems(toc) {
  return toc.map((t) => `<li class="toc-l${t.level === 3 ? 3 : 2}"><a href="#${esc(t.id)}" data-toc-link>${esc(t.text)}</a></li>`).join('');
}

function linkList(title, refs) {
  if (!refs.length) return '';
  const items = refs
    .map((r) => `<li><a href="${esc(r.url)}">${esc(r.title)}</a> <span class="link-folder">${esc(r.folderTitle)}</span></li>`)
    .join('');
  return `<section><h2>${title} <span>${refs.length}</span></h2><ul class="link-list">${items}</ul></section>`;
}

export function notePage({ site, assets, folders, note }) {
  const p = personNode(site);
  const description = note.description || `${note.title} — notes from the ${site.name} by ${site.owner.name}.`;
  const tagNames = note.tags.map((t) => t.name);
  const graph = [
    {
      '@type': 'TechArticle',
      headline: note.title,
      description,
      inLanguage: site.contentLang || 'uz',
      datePublished: note.added,
      author: { '@id': p['@id'] },
      publisher: { '@id': p['@id'] },
      keywords: tagNames.length ? tagNames.join(', ') : undefined,
      articleSection: note.folder.title,
      isPartOf: { '@type': 'WebSite', name: site.name },
      mainEntityOfPage: site.url ? site.url + note.url : undefined,
    },
    p,
  ];
  if (site.url) {
    graph.push({
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: site.name, item: `${site.url}/` },
        { '@type': 'ListItem', position: 2, name: note.folder.title, item: `${site.url}/#folder-${note.folder.id}` },
        { '@type': 'ListItem', position: 3, name: note.title, item: site.url + note.url },
      ],
    });
  }
  const page = {
    title: `${note.title} · ${site.name}`,
    description,
    path: note.url,
    type: 'article',
    bodyClass: 'page-note',
    active: 'notes',
    robots: 'index,follow',
    article: { published: note.added, section: note.folder.title, tags: tagNames },
    jsonLd: { '@context': 'https://schema.org', '@graph': graph },
  };

  const chips = note.tags.map((t) => tagChip(t, { small: true })).join('');
  const toc = tocItems(note.toc);
  const pagerLink = (ref, cls, label) =>
    ref ? `<a class="${cls}" href="${esc(ref.url)}"><span>${label}</span><strong>${esc(ref.title)}</strong></a>` : '<span class="pager-spacer"></span>';

  const body = `<div class="container note-layout">
${sidebar({ folders, currentSlug: note.slug })}
<main id="main" class="note-main">
<nav class="breadcrumb" aria-label="Breadcrumb"><a href="/#folder-${esc(note.folder.id)}">${esc(note.folder.title)}</a><span aria-hidden="true">/</span><span aria-current="page">${esc(note.title)}</span></nav>
<h1 class="note-title">${esc(note.title)}</h1>
<div class="note-meta">${chips}<span class="note-meta-text">Added ${esc(note.addedLabel)} · ${note.readingMinutes} min read</span></div>
${toc ? `<details class="toc-mobile"><summary>On this page ${icon('chevron', 14)}</summary><ol class="toc-list">${toc}</ol></details>` : ''}
<article class="prose" lang="${esc(site.contentLang || 'uz')}">
${note.html}
</article>
<footer class="note-end">
${note.tags.length ? `<section class="note-end-tags"><h2>Tags</h2><div class="chip-row">${note.tags.map((t) => tagChip(t)).join('')}</div></section>` : ''}
${note.related.length || note.backlinks.length ? `<div class="note-end-links">${linkList('Related notes', note.related)}${linkList('Linked from', note.backlinks)}</div>` : ''}
<nav class="pager" aria-label="Previous and next notes">${pagerLink(note.prev, 'pager-prev', '← Previous')}${pagerLink(note.next, 'pager-next', 'Next →')}</nav>
</footer>
</main>
<aside class="toc" aria-label="On this page">
${toc ? `<p class="toc-title">On this page</p><ol class="toc-list">${toc}</ol>` : ''}
<div class="toc-actions"><button class="copy-link" type="button">${icon('copy', 14)}Copy link</button><a class="back-top" href="#top">Back to top ↑</a></div>
</aside>
</div>`;

  return layout({ site, assets, folders, page, body, sidebarMode: 'column', currentSlug: note.slug });
}
