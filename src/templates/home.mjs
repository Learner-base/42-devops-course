import { esc, icon, tagChip, noteRow } from './partials.mjs';
import { layout, personNode } from './layout.mjs';

const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

export function home({ site, assets, folders, latest, tags, stats }) {
  const p = personNode(site);
  const page = {
    title: `${site.name} — notes by ${site.owner.name}`,
    description: site.description,
    path: '/',
    type: 'website',
    bodyClass: 'page-home',
    active: 'notes',
    robots: 'index,follow',
    jsonLd: {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebSite',
          name: site.name,
          description: site.description,
          inLanguage: 'en',
          url: site.url ? `${site.url}/` : undefined,
          author: { '@id': p['@id'] },
          creator: { '@id': p['@id'] },
          publisher: { '@id': p['@id'] },
          copyrightHolder: { '@id': p['@id'] },
        },
        p,
      ],
    },
  };

  const shown = folders.filter((f) => f.notes.length);
  const totalFiles = shown.reduce((n, f) => n + f.notes.length, 0);
  const folderHtml = shown
    .map(
      (f) => `<details class="folder" id="folder-${esc(f.id)}"${f.collapsed ? '' : ' open'}>
<summary class="folder-row">${icon('chevron', 14)}${icon('folder', 18)}<span class="folder-name">${esc(f.title)}</span><span class="folder-count">${plural(f.notes.length, 'note', 'notes')}</span></summary>
<div class="folder-files">${f.notes.map((n) => `<a class="file-row" href="${esc(n.url)}">${icon('file')}<span>${esc(n.title)}</span></a>`).join('')}</div>
</details>`,
    )
    .join('\n');

  const statsText = [plural(stats.notes, 'note', 'notes'), plural(stats.folders, 'folder', 'folders')];
  if (stats.tags > 0) statsText.push(plural(stats.tags, 'tag', 'tags'));

  const tagsCard = tags.length
    ? `<section class="card tags-card" aria-labelledby="tags-title"><div class="tags-card-head"><h2 id="tags-title" class="card-title">Tags</h2><a href="/tags">All tags →</a></div><div class="chip-row">${tags.map((t) => tagChip(t, { count: t.count })).join('')}</div></section>`
    : '';

  const body = `<main id="main" class="container home">
<section class="hero" aria-labelledby="hero-title">
<p class="hero-eyebrow">COURSE NOTES</p>
<h1 id="hero-title">${esc(site.name)}</h1>
<p class="hero-text">${esc(site.description)}</p>
<button class="hero-search" type="button" data-search-open>${icon('search', 18)}<span>Search file names, content and tags…</span><kbd class="search-kbd">⌘K</kbd></button>
<p class="hero-stats">${statsText.join(' · ')}</p>
</section>
<div class="home-grid">
<section class="card folders-card" aria-labelledby="folders-title">
<div class="folders-head"><h2 id="folders-title" class="card-title">Folders</h2><span class="folders-count">${plural(totalFiles, 'file', 'files')}</span></div>
${folderHtml}
</section>
<aside class="home-aside">
<section class="card latest-card" aria-labelledby="latest-title"><h2 id="latest-title" class="card-title">Latest added</h2><p class="card-sub">The ${latest.length} most recently added notes.</p>${latest.map(noteRow).join('')}</section>
${tagsCard}
</aside>
</div>
</main>`;

  return layout({ site, assets, folders, page, body, sidebarMode: 'drawer' });
}
