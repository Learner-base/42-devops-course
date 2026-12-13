import { sidebar } from './partials.mjs';
import { layout, webPageLd } from './layout.mjs';

export function notFoundPage({ site, assets, folders }) {
  const page = {
    title: `Page not found · ${site.name}`,
    description: 'Page not found.',
    path: '/404',
    type: 'website',
    bodyClass: 'page-404',
    active: null,
    robots: 'noindex,follow',
  };
  page.jsonLd = webPageLd(site, page);
  const body = `<div class="container list-layout">
${sidebar({ folders, currentSlug: null })}
<main id="main" class="list-main">
<h1 class="note-title">Page not found</h1>
<p class="list-sub">The page you are looking for does not exist or is not published.</p>
<div class="actions"><a class="btn btn-primary" href="/">Go to home</a><button class="btn" type="button" data-search-open>Search notes</button></div>
</main>
</div>`;
  return layout({ site, assets, folders, page, body, sidebarMode: 'column' });
}
