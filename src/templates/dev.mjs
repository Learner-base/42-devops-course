import { esc } from './partials.mjs';
import { layout, webPageLd } from './layout.mjs';

export function devPage({ site, assets, folders }) {
  const page = {
    title: `Dev · ${site.name}`,
    description: `${site.owner.name} — dev page.`,
    path: '/dev',
    type: 'website',
    bodyClass: 'page-dev',
    active: 'dev',
    robots: 'index,follow',
  };
  page.jsonLd = webPageLd(site, page);
  const body = `<main id="main" class="dev-main"><h1 class="visually-hidden">Dev</h1><iframe class="dev-frame" src="${esc(site.devUrl)}" title="${esc(site.owner.name)} — dev page" loading="eager" referrerpolicy="strict-origin-when-cross-origin" allow="clipboard-write; fullscreen" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms allow-downloads"></iframe></main>`;
  return layout({ site, assets, folders, page, body, sidebarMode: 'drawer' });
}
