import { esc, siteHeader, siteFooter, sidebar, searchDialog } from './partials.mjs';

export function personNode(site) {
  const o = site.owner;
  const sameAs = o.links.map((l) => l.url).filter((u) => /^https?:/i.test(u) && !u.startsWith(o.website));
  return {
    '@type': 'Person',
    '@id': `${o.website}/#person`,
    name: o.name,
    url: o.website,
    jobTitle: o.jobTitle,
    email: `mailto:${o.email}`,
    address: { '@type': 'PostalAddress', addressLocality: 'Tashkent', addressCountry: 'UZ' },
    sameAs,
  };
}

function jsonLd(obj) {
  return JSON.stringify(obj).replace(/</g, '\\u003c');
}

export function layout({ site, assets, folders, page, body, sidebarMode = 'none', currentSlug = null }) {
  const abs = (p) => (site.url ? site.url + p : '');
  const url = abs(page.path);
  const ogImage = (site.url || '') + assets.og;
  const o = site.owner;
  const twitter = o.twitter || '';
  const meta = [
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${esc(page.title)}</title>`,
    `<meta name="description" content="${esc(page.description)}">`,
    `<meta name="author" content="${esc(o.name)}">`,
    `<meta name="creator" content="${esc(o.name)}">`,
    `<meta name="publisher" content="${esc(o.name)}">`,
    `<link rel="author" href="${esc(o.website)}">`,
    `<meta name="robots" content="${esc(page.robots || 'index,follow')}">`,
    '<meta name="theme-color" content="#1e6de6">',
    '<meta name="color-scheme" content="light">',
    url ? `<link rel="canonical" href="${esc(url)}">` : '',
    `<link rel="icon" href="${esc(assets.favicon)}" type="image/svg+xml">`,
    `<link rel="stylesheet" href="${esc(assets.css)}">`,
    `<script src="${esc(assets.js)}" defer></script>`,
    `<meta property="og:site_name" content="${esc(site.name)}">`,
    `<meta property="og:type" content="${esc(page.type || 'website')}">`,
    `<meta property="og:title" content="${esc(page.title)}">`,
    `<meta property="og:description" content="${esc(page.description)}">`,
    url ? `<meta property="og:url" content="${esc(url)}">` : '',
    `<meta property="og:image" content="${esc(ogImage)}">`,
    '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">',
    `<meta property="og:image:alt" content="${esc(site.name)} — notes by ${esc(o.name)}">`,
    '<meta property="og:locale" content="en_US">',
  ];
  if (page.type === 'article' && page.article) {
    meta.push(`<meta property="article:author" content="${esc(o.website)}">`);
    if (page.article.published) meta.push(`<meta property="article:published_time" content="${esc(page.article.published)}">`);
    if (page.article.section) meta.push(`<meta property="article:section" content="${esc(page.article.section)}">`);
    for (const t of page.article.tags || []) meta.push(`<meta property="article:tag" content="${esc(t)}">`);
  }
  meta.push(
    '<meta name="twitter:card" content="summary_large_image">',
    `<meta name="twitter:site" content="${esc(twitter)}"><meta name="twitter:creator" content="${esc(twitter)}">`,
    `<meta name="twitter:title" content="${esc(page.title)}"><meta name="twitter:description" content="${esc(page.description)}">`,
    `<meta name="twitter:image" content="${esc(ogImage)}">`,
  );
  if (page.jsonLd) meta.push(`<script type="application/ld+json">${jsonLd(page.jsonLd)}</script>`);

  return `<!doctype html>
<html lang="${esc(site.lang || 'en')}">
<head>
${meta.filter(Boolean).join('\n')}
</head>
<body class="${esc(page.bodyClass)}">
<div id="top"></div>
<a class="skip-link" href="#main">Skip to content</a>
${siteHeader({ site, active: page.active })}
<div class="page">${body}</div>
${page.bodyClass === 'page-dev' ? '' : siteFooter({ site })}
${sidebarMode === 'drawer' ? sidebar({ folders, currentSlug, drawerOnly: true }) : ''}
<div class="drawer-backdrop" hidden></div>
${searchDialog()}
</body>
</html>
`;
}

export function webPageLd(site, page) {
  const p = personNode(site);
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebPage',
        name: page.title,
        description: page.description,
        inLanguage: 'en',
        url: site.url ? site.url + page.path : undefined,
        author: { '@id': p['@id'] },
      },
      p,
    ],
  };
}
