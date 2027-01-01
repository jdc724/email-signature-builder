// Writes every generated file: install/*.html, guide/index.html, sitemap.xml, 404.html,
// and the marked blocks in index.html.
// Run "npm run build" after editing content. "npm run build -- --check" fails if output is out of date.
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { APPS } from './apps.mjs';
import { GUIDE } from './guide.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const {
  site: SITE,
  updated: UPDATED,
  googleSiteVerification: GOOGLE,
  connect: CONNECT,
  repository,
} = JSON.parse(readFileSync(join(ROOT, 'site.json'), 'utf8'));
const checking = process.argv.includes('--check');
const NAME = 'Email Signature Builder';

const esc = (s) =>
  String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const list = (items, render) => items.map(render).join('\n');
const jsonLd = (data) =>
  `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', ...data }).replace(/</g, '\\u003c')}</script>`;
const DATE = new Date(`${UPDATED}T12:00:00Z`).toLocaleDateString('en-US', {
  dateStyle: 'long',
  timeZone: 'UTC',
});

/* ---------- shared pieces ---------- */
const seo = ({ title, description, path, base, data }) => `<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${SITE}${path}">
<meta name="theme-color" content="#451a3a">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${NAME}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${SITE}${path}">
<meta property="og:image" content="${SITE}assets/img/social-card.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="A sample email signature beside the words Email Signature Builder">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${base}assets/img/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${base}assets/img/apple-touch-icon.png">
${jsonLd(data)}`;

const browse = (
  base,
) => `<nav class="browse" aria-labelledby="browse-h"><h2 id="browse-h">Add your signature to</h2><ul>
${list(APPS, (a) => `<li><a href="${base}install/${a.slug}.html">${esc(a.name)}</a></li>`)}
</ul></nav>`;

// Floating invitation. It stays hidden unless connect.js runs, so it can always be closed.
const connect = (base) =>
  CONNECT
    ? `
<aside class="connect" id="connect" aria-label="Connect with ${esc(CONNECT.name)}" hidden>
<img src="${base}${CONNECT.photo}" alt="${esc(CONNECT.name)}" width="72" height="72">
<div><p><strong>${esc(CONNECT.message)}</strong></p>
<p>${esc(CONNECT.invitation)}</p>
<a href="${esc(CONNECT.url)}" target="_blank" rel="noopener"><svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="9" cy="8" r="4"/><path d="M2 21c0-4 3-7 7-7s7 3 7 7M19 8v6M16 11h6"/></svg>${esc(CONNECT.button)}<span class="vh"> with ${esc(CONNECT.name)} on LinkedIn (opens in a new tab)</span></a></div>
<button type="button" id="connect-close"><span class="vh">Close this message</span><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="m3 3 10 10M13 3 3 13"/></svg></button>
</aside>
<script src="${base}assets/js/connect.js" defer></script>`
    : '';

const footer = (base, app) => `<footer>
${app ? '<p>Your signatures are saved only in this browser. Nothing you type is sent anywhere.</p>\n' : ''}<p>This is an independent project. It isn’t affiliated with Microsoft, Google or Apple. The people and organizations in the examples are invented.</p>
<p>Content last reviewed <time datetime="${UPDATED}">${DATE}</time>. Guides are free to reuse with credit under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Signatures you build are yours to use without credit.</p>
<nav aria-label="Footer"><ul><li><a href="${base || './'}">Signature builder</a></li><li><a href="${repository}">Source code on GitHub</a></li><li><a href="${repository}/issues/new/choose">Report a problem</a></li></ul></nav>
</footer>${connect(base)}`;

function page({ title, description, path, heading, lead, main, crumbs, type = 'WebPage', extra = {} }) {
  const base = '../';
  const section = path.split('/')[0];
  const trail = [['Home', '', base], ...crumbs];
  const current = (s) => (s === section ? ` aria-current="${path.endsWith('/') ? 'page' : 'true'}"` : '');
  const data = {
    '@graph': [
      {
        '@type': type,
        name: heading,
        description,
        url: SITE + path,
        inLanguage: 'en',
        dateModified: UPDATED,
        isPartOf: { '@type': 'WebSite', name: NAME, url: SITE },
        license: 'https://creativecommons.org/licenses/by/4.0/',
        ...extra,
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: trail.map(([name, to], i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name,
          item: SITE + to,
        })),
      },
    ],
  };
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${seo({ title, description, path, base, data })}
<link rel="stylesheet" href="${base}assets/css/app.css">
<link rel="stylesheet" href="${base}assets/css/pages.css">
</head>
<body>
<a class="skip" href="#main">Skip to main content</a>
<header>
<a class="brand" href="${base}">Email signature builder</a>
<nav aria-label="Main"><ul><li><a href="${base}#build">Build</a></li><li><a href="${base}#saved">My signatures</a></li><li><a href="${base}#staff">Staff list</a></li><li><a href="${base}install/"${current('install')}>Add to email</a></li><li><a href="${base}guide/"${current('guide')}>Accessible signatures</a></li></ul></nav>
</header>
<main id="main" tabindex="-1">
<div class="hero">
<nav class="crumbs" aria-label="Breadcrumb"><ol>${trail.map(([name, , href], i) => (i === trail.length - 1 ? `<li aria-current="page">${esc(name)}</li>` : `<li><a href="${href}">${esc(name)}</a></li>`)).join('')}</ol></nav>
<h1>${esc(heading)}</h1>
<p>${esc(lead)}</p>
<a class="cta" href="${base}#build">Build a signature</a>
</div>
<div class="doc">
${main}
</div>
</main>
${browse(base)}
${footer(base)}
</body>
</html>
`;
}

/* ---------- pages ---------- */
const out = new Map();
for (const a of APPS)
  out.set(
    `install/${a.slug}.html`,
    page({
      title: a.title,
      description: a.description,
      path: `install/${a.slug}.html`,
      heading: `Add your signature to ${a.name}`
        .replace('to New', 'to new')
        .replace('to Classic', 'to classic'),
      lead: a.lead,
      crumbs: [
        ['Add to email', 'install/', './'],
        [a.name, `install/${a.slug}.html`],
      ],
      main: `<h2>Steps</h2>
<ol class="do">
${list(a.steps, (s) => `<li>${s}</li>`)}
</ol>
${a.notes.length ? `<h2>Good to know</h2>\n<ul class="ticks">\n${list(a.notes, (n) => `<li>${n}</li>`)}\n</ul>` : ''}
<h2>If your menus look different</h2>
<p>Mail programs change often, and some workplaces manage signatures for everyone. See <a href="${esc(a.source[1])}">${esc(a.source[0])}</a>, or ask your IT team.</p>`,
    }),
  );
out.set(
  'install/index.html',
  page({
    title: 'How to Add an HTML Signature to Your Email',
    description:
      'Steps for adding a formatted email signature to new Outlook, classic Outlook, Outlook for Mac, Gmail, Apple Mail, iPhone and iPad.',
    path: 'install/',
    heading: 'Add your signature to your email',
    lead: 'Copy your signature from the builder, then paste it into your mail settings. It takes a few minutes, once.',
    crumbs: [['Add to email', 'install/']],
    type: 'CollectionPage',
    main: `<h2>Choose your mail program</h2>
<ul class="apps">
${list(APPS, (a) => `<li><a href="${a.slug}.html">${esc(a.name)}</a><p>${esc(a.lead)}</p></li>`)}
</ul>
<h2>Something else?</h2>
<p>Most mail programs have a signature box in their settings that accepts a pasted signature. If yours asks for HTML, use <strong>Copy HTML code</strong> in the builder. If it accepts only text, use <strong>Copy plain text</strong>.</p>`,
  }),
);
const slug = (s) => s.toLowerCase().replace(/ /g, '-');
out.set(
  'guide/index.html',
  page({
    title: 'Accessible Email Signatures: A Practical Guide',
    description:
      'How to make an email signature that works with screen readers, dark mode, phones and blocked pictures. Covers text, contrast, pictures and links.',
    path: 'guide/',
    heading: 'Email signatures that everyone can read',
    lead: 'Use these tips in any mail program, with or without the builder.',
    crumbs: [['Accessible signatures', 'guide/']],
    type: 'TechArticle',
    extra: { headline: 'Email signatures that everyone can read' },
    main: list(
      GUIDE,
      ([h, body]) =>
        `<section aria-labelledby="${slug(h)}"><h2 id="${slug(h)}">${esc(h)}</h2>\n${body}</section>`,
    ),
  }),
);

/* ---------- home page blocks ---------- */
const HOME = {
  title: 'Email Signature Builder: Accessible HTML Signatures',
  description:
    'Create a professional HTML email signature for Outlook, Gmail or Apple Mail. Checks contrast, links and pictures. Free, private and no account needed.',
};
const fill = (html, name, content) => {
  const mark = new RegExp(`(<!-- ${name}:start -->)[\\s\\S]*?(<!-- ${name}:end -->)`);
  if (!mark.test(html)) throw new Error(`index.html is missing the ${name} markers`);
  return html.replace(mark, (_, a, b) => `${a}\n${content}\n${b}`);
};
let home = readFileSync(join(ROOT, 'index.html'), 'utf8');
home = fill(
  home,
  'seo',
  seo({
    ...HOME,
    path: '',
    base: '',
    data: {
      '@graph': [
        { '@type': 'WebSite', name: NAME, url: SITE, inLanguage: 'en' },
        {
          '@type': 'WebApplication',
          name: NAME,
          url: SITE,
          description: HOME.description,
          applicationCategory: 'BusinessApplication',
          operatingSystem: 'Any',
          browserRequirements: 'Requires JavaScript',
          isAccessibleForFree: true,
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
          image: `${SITE}assets/img/social-card.png`,
          dateModified: UPDATED,
        },
      ],
    },
  }) + (GOOGLE ? `\n<meta name="google-site-verification" content="${esc(GOOGLE)}">` : ''),
);
home = fill(home, 'browse', browse(''));
home = fill(home, 'footer', footer('', true));
out.set('index.html', home);

/* ---------- 404 and sitemap ---------- */
out.set(
  '404.html',
  `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Page not found | ${NAME}</title>
<meta name="robots" content="noindex">
<link rel="icon" href="${SITE}assets/img/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="${SITE}assets/css/app.css">
<link rel="stylesheet" href="${SITE}assets/css/pages.css">
</head>
<body>
<main>
<div class="hero"><h1>Page not found</h1><p>The page may have moved. The builder links to everything.</p><a class="cta" href="${SITE}">Open the signature builder</a></div>
</main>
</body>
</html>
`,
);
const paths = [...out.keys()]
  .filter((p) => p !== '404.html')
  .map((p) => p.replace(/index\.html$/, ''))
  .sort();
out.set(
  'sitemap.xml',
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${list(paths, (p) => `<url><loc>${SITE}${p}</loc><lastmod>${UPDATED}</lastmod></url>`)}
</urlset>
`,
);

/* ---------- write or compare ---------- */
const stale = [];
for (const [path, raw] of out) {
  const text = raw.replace(/\n{2,}/g, '\n');
  const file = join(ROOT, path);
  if (existsSync(file) && readFileSync(file, 'utf8') === text) continue;
  stale.push(path);
  if (!checking) {
    mkdirSync(join(file, '..'), { recursive: true });
    writeFileSync(file, text);
  }
}
for (const dir of ['install', 'guide'])
  for (const f of existsSync(join(ROOT, dir)) ? readdirSync(join(ROOT, dir)) : [])
    if (!out.has(`${dir}/${f}`)) stale.push(`${dir}/${f} (no longer generated: delete it)`);
if (checking && stale.length) {
  console.error(`Out of date. Run "npm run build" and commit:\n  ${stale.join('\n  ')}`);
  process.exit(1);
}
console.log(
  checking ? `${out.size} generated files are up to date.` : `Wrote ${stale.length} of ${out.size} files.`,
);
