import { esc, tagChip, noteRow, sidebar } from './partials.mjs';
import { layout, webPageLd } from './layout.mjs';

function shell({ site, assets, folders, page, main }) {
  page.jsonLd = webPageLd(site, page);
  const body = `<div class="container list-layout">
${sidebar({ folders, currentSlug: null })}
<main id="main" class="list-main">
${main}
</main>
</div>`;
  return layout({ site, assets, folders, page, body, sidebarMode: 'column' });
}

export function tagsIndex({ site, assets, folders, tags }) {
  const page = {
    title: `Tags · ${site.name}`,
    description: `All tags used in the notes of the ${site.name}.`,
    path: '/tags',
    type: 'website',
    bodyClass: 'page-tags',
    active: 'tags',
    robots: 'index,follow',
  };
  const main = tags.length
    ? `<h1 class="note-title">Tags</h1>
<p class="list-sub">${tags.length} ${tags.length === 1 ? 'tag' : 'tags'}</p>
<div class="chip-row">${tags.map((t) => tagChip(t, { count: t.count })).join('')}</div>`
    : `<h1 class="note-title">Tags</h1>
<p class="empty">No tags yet.</p>`;
  return shell({ site, assets, folders, page, main });
}

export function tagPage({ site, assets, folders, tag }) {
  const page = {
    title: `#${tag.name} · ${site.name}`,
    description: `Notes tagged #${tag.name} in the ${site.name}.`,
    path: `/tags/${encodeURIComponent(tag.slug)}`,
    type: 'website',
    bodyClass: 'page-tags',
    active: 'tags',
    robots: 'index,follow',
  };
  const n = tag.notes.length;
  const main = `<nav class="breadcrumb" aria-label="Breadcrumb"><a href="/tags">Tags</a><span aria-hidden="true">/</span><span aria-current="page">#${esc(tag.name)}</span></nav>
<h1 class="note-title">#${esc(tag.name)}</h1>
<p class="list-sub">${n} ${n === 1 ? 'note' : 'notes'}</p>
<div class="note-rows">${tag.notes.map(noteRow).join('')}</div>`;
  return shell({ site, assets, folders, page, main });
}
