import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { TRADE_PAGES } from '../src/app/features/trades/trade-pages.ts';
import { BRAND_NAME, SITE_ORIGIN } from '../src/app/core/brand.ts';
import { LEGAL_PAGES } from '../src/app/features/legal/legal-pages.ts';
import { PRODUCT_PAGES } from '../src/app/features/product/product-pages.ts';
import { OFFER_TEMPLATES, TEMPLATE_DIRECTORY, TEMPLATE_FORMATS, TRADE_EXAMPLES } from '../src/app/features/offer-templates/offer-template-files.ts';
import { HOURLY_RATE_PAGE } from '../src/app/features/hourly-rate/hourly-rate.ts';

const origin = SITE_ORIGIN;
const output = new URL('../dist/hovedet-paa-soemmet-angular/browser/', import.meta.url);
const read = (path) => readFileSync(new URL(path, output), 'utf8');
// These checks inspect HTML, not CSS. Remove critical styles that JSDOM's
// stylesheet parser does not understand (for example modern Tailwind rules).
const parseHtml = (html) => {
  const document = new JSDOM(html.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')).window.document;
  assert.equal(document.querySelector('script[src*="googletagmanager.com"]'), null, 'Google tag is loaded only after browser consent');
  return document;
};
const pages = [
  { slug: '', heading: 'Tilbudsprogram til håndværkere', title: `Tilbudsprogram til håndværkere med AI | ${BRAND_NAME}` },
  ...TRADE_PAGES.map((page) => ({ ...page, heading: `Tilbudsprogram til ${page.audience}` })),
  ...PRODUCT_PAGES,
  OFFER_TEMPLATES,
  HOURLY_RATE_PAGE,
];
const titles = new Set();
const descriptions = new Set();
const urls = new Set([...pages, ...LEGAL_PAGES].map((page) => origin + '/' + page.slug));

for (const page of pages) {
  const file = page.slug ? page.slug + '/index.html' : 'index.html';
  const document = parseHtml(read(file));
  assert.equal(document.documentElement.lang, 'da', `${file}: Danish document language`);
  assert.equal(document.title, page.title, `${file}: correct title`);
  assert(document.querySelector('footer app-legal-links button'), `${file}: cookie settings in footer`);
  assert(document.querySelector('app-marketing-header a[href="/tilbudsskabelon"]'), `${file}: free tools navigation`);
  assert(document.querySelector('app-marketing-header details a[href="/timeprisberegner"]'), `${file}: hourly rate navigation`);
  assert(document.querySelector('footer a[href="/timeprisberegner"]'), `${file}: hourly rate footer`);
  if (page.slug !== HOURLY_RATE_PAGE.slug) {
    assert(document.querySelector('main a[href="/timeprisberegner"]'), `${file}: contextual hourly rate link`);
  }
  assert.equal(
    document.querySelector('app-marketing-header app-public-brand a')
      ?.getAttribute('aria-label')?.toLocaleLowerCase('da-DK'),
    BRAND_NAME.toLocaleLowerCase('da-DK'),
    `${file}: navigation uses the current brand`,
  );
  assert(!titles.has(document.title), `${file}: unique title`);
  titles.add(document.title);
  const description = document.querySelector('meta[name="description"]')?.content;
  assert(
    description?.length > 50 && !descriptions.has(description),
    `${file}: meaningful unique description`,
  );
  descriptions.add(description);
  assert.equal(
    document.querySelector('meta[name="robots"]')?.content,
    'index, follow',
    `${file}: indexable`,
  );
  assert.equal(
    document.querySelectorAll('link[rel="canonical"]').length,
    1,
    `${file}: one canonical`,
  );
  assert.equal(document.querySelector('link[rel="canonical"]').href, origin + '/' + page.slug);
  assert.equal(
    document.querySelector('meta[property="og:url"]')?.content,
    origin + '/' + page.slug,
  );
  assert.equal(
    document.querySelectorAll('h1').length,
    1,
    `${file}: one heading rendered without JavaScript`,
  );
  assert(
    document.querySelector('h1').textContent.replace(/\s+/g, ' ').trim().includes(page.heading),
    `${file}: expected public content`,
  );
  assert(document.querySelector('h2'), `${file}: public sections have headings`);
  const graph = JSON.parse(document.querySelector('#page-structured-data').textContent)['@graph'];
  assert(graph.some((node) => node['@type'] === 'Organization' && node.identifier.value === '46908171'));
  if (page.slug) {
    const breadcrumb = graph.find((node) => node['@type'] === 'BreadcrumbList');
    assert.equal(breadcrumb.itemListElement[1].item, origin + '/' + page.slug);
    if (document.querySelector('.trade-photo')) {
      assert(document.querySelector('.trade-photo').getAttribute('srcset').includes('768w'));
    }
  } else {
    assert(graph.some((node) => node['@type'] === 'SoftwareApplication' && !node.aggregateRating && !node.offers));
  }
  const websiteData = document.querySelector('#website-structured-data');
  if (!page.slug) {
    assert(websiteData, `${file}: website structured data is prerendered`);
    const schema = JSON.parse(websiteData.textContent);
    assert.equal(schema['@context'], 'https://schema.org');
    assert.equal(schema['@type'], 'WebSite');
    assert.equal(schema.name, BRAND_NAME);
    assert.equal(schema.url, origin + '/');
    assert.equal(schema.inLanguage, 'da-DK');
    assert.equal(document.querySelector('app-marketing-phone :is(h1, h2, h3, h4, h5, h6)'), null);
    const preload = document.querySelector('#hero-image-preload');
    assert.equal(preload?.getAttribute('href'), '/marketing/hero-tradesman.webp');
    assert.equal(preload?.getAttribute('fetchpriority'), 'high');
  } else {
    assert.equal(websiteData, null, `${file}: homepage schema is not carried onto other pages`);
    assert.equal(document.querySelector('#hero-image-preload'), null, `${file}: no unused homepage image preload`);
  }
  assert.equal(
    document.querySelectorAll('input[type="password"]').length,
    0,
    `${file}: no login form`,
  );
  for (const other of TRADE_PAGES) {
    assert(
      document.querySelector(`a[href="/${other.slug}"]`),
      `${file}: discoverable link to ${other.slug}`,
    );
  }
  assert(
    document.querySelector('a[href="/register"]'),
    `${file}: working registration destination`,
  );
  for (const product of PRODUCT_PAGES) {
    if (page.slug !== product.slug) assert(document.querySelector(`a[href="/${product.slug}"]`), `${file}: product page discoverable`);
  }
  if (PRODUCT_PAGES.some((product) => product.slug === page.slug)) {
    assert(configuredHosting(page.slug), `${file}: direct visits supported by Simply`);
    assert(document.querySelectorAll('details').length >= 3);
    assert(document.querySelector('a[href="/"]'));
    assert(document.querySelector('.product-intro a[href="/demo"]'), `${file}: visible demo link`);
  }
  if (page.slug !== OFFER_TEMPLATES.slug) {
    assert(document.querySelector(`main a[href="/${OFFER_TEMPLATES.slug}"]`), `${file}: contextual template link`);
    assert(document.querySelector(`footer a[href="/${OFFER_TEMPLATES.slug}"]`), `${file}: template footer link`);
  }
  const example = TRADE_EXAMPLES.find((example) => example.slug === page.slug);
  if (page.slug === HOURLY_RATE_PAGE.slug) {
    assert.equal(description, HOURLY_RATE_PAGE.description);
    assert.equal(document.querySelector('meta[property="og:title"]')?.content, HOURLY_RATE_PAGE.title);
    assert.equal(document.querySelector('meta[property="og:description"]')?.content, description);
    assert.equal(document.querySelectorAll('main details summary + p').length, 8);
    assert.match(document.querySelector('.rate-value').textContent, /619,41/);
    assert(document.querySelector('main a[href="/demo"]'));
    assert.equal(document.querySelectorAll('main h3').length, 3);
  }
  if (example) {
    assert(document.querySelector(`main a[href="${TEMPLATE_DIRECTORY + example.fileName}"][target="_blank"]:not([download])`), `${file}: relevant PDF example`);
  }
  if (page.slug === OFFER_TEMPLATES.slug) {
    assert.equal(description, OFFER_TEMPLATES.description);
    assert.equal(document.querySelector('meta[property="og:title"]')?.content, OFFER_TEMPLATES.title);
    assert.equal(document.querySelector('meta[property="og:description"]')?.content, description);
    assert.equal(document.querySelectorAll('details summary + p').length, 6);
    assert(document.querySelector('main a[href="/demo"]'));
    assert(document.querySelector('a[href="/tilbudsskabelon#skabeloner"]'));
    assert(document.querySelector('.document-preview a[href="/downloads/tilbudsskabeloner/Tilbudseksempel-toemrer.pdf"][target="_blank"] img'));
    for (const fileName of TEMPLATE_FORMATS.flatMap(({ blank, example }) => [blank, example])) {
      const path = TEMPLATE_DIRECTORY + fileName;
      assert(document.querySelector(`a[href="${path}"][download]`), `${fileName}: prerendered download`);
      assert.equal(read(path.slice(1)).slice(0, 2), 'PK');
    }
    for (const { fileName } of TRADE_EXAMPLES) {
      const path = TEMPLATE_DIRECTORY + fileName;
      assert(document.querySelector(`a[href="${path}"][target="_blank"]:not([download])`), `${fileName}: prerendered PDF link`);
      assert.equal(read(path.slice(1)).slice(0, 5), '%PDF-');
    }
  }
}

function configuredHosting(slug) {
  const apache = readFileSync(new URL('../hosting/simply/.htaccess', import.meta.url), 'utf8');
  return apache.split(/\r?\n/).some((line) => line.startsWith('RewriteRule ^(') && line.includes(slug) && line.endsWith('$ $1/index.html [END]'));
}

for (const page of LEGAL_PAGES) {
  const document = parseHtml(read(page.slug + '/index.html'));
  assert.equal(document.title, `${page.title} | ${BRAND_NAME}`);
  assert.equal(document.querySelector('h1')?.textContent.trim(), page.title);
  assert.equal(document.querySelector('link[rel="canonical"]')?.href, origin + '/' + page.slug);
  assert.equal(document.querySelector('meta[name="robots"]')?.content, 'index, follow');
  assert(document.querySelector('main')?.textContent.includes('Birkerød Kongevej 126'));
  assert(document.querySelector('a[href="/privatlivspolitik"]'));
  assert(document.querySelector('a[href="/handelsbetingelser"]'));
}

const demo = parseHtml(read('demo/index.html'));
assert.equal(demo.querySelectorAll('h1').length, 1, 'demo: one heading rendered without JavaScript');
assert.equal(demo.querySelector('meta[name="robots"]')?.content, 'noindex, follow', 'demo: not indexed');
assert.equal(demo.querySelector('link[rel="canonical"]'), null, 'demo: no public canonical');

for (const file of ['index.csr.html', '404.html']) {
  const document = parseHtml(read(file));
  assert.equal(
    document.querySelector('meta[name="robots"]')?.content,
    'noindex, follow',
    `${file}: not indexed`,
  );
  assert.equal(
    document.querySelectorAll('link[rel="canonical"]').length,
    0,
    `${file}: no misleading homepage canonical`,
  );
  assert.equal(document.querySelectorAll('script[type="application/ld+json"]').length, 0, `${file}: no public schema in private shell`);
  assert.equal(document.querySelector('#hero-image-preload'), null, `${file}: no public hero preload`);
  assert.equal(
    document.querySelector('app-root')?.textContent.trim(),
    '',
    `${file}: clean client shell`,
  );
}

const sitemap = new JSDOM(read('sitemap.xml'), { contentType: 'application/xml' }).window.document;
assert.deepEqual(
  new Set([...sitemap.querySelectorAll('loc')].map((node) => node.textContent)),
  urls,
  'sitemap contains all public pages',
);
assert(
  read('robots.txt').includes(`Sitemap: ${origin}/sitemap.xml`),
  'robots.txt references sitemap',
);
const apache = readFileSync(new URL('../hosting/simply/.htaccess', import.meta.url), 'utf8');
const privateRule = apache.split(/\r?\n/).find((line) => line.startsWith('RewriteRule ^(') && line.endsWith(' index.csr.html [END]'));
assert(privateRule, 'private app uses non-prerendered shell');
for (const path of ['login', 'register', 'forgot-password', 'reset-password', 'customers', 'projects', 'offers', 'activity', 'users', 'company-profile']) {
  assert(privateRule.includes(path), `${path}: private rewrite`);
}
for (const page of [...TRADE_PAGES, ...PRODUCT_PAGES, ...LEGAL_PAGES, OFFER_TEMPLATES, HOURLY_RATE_PAGE]) {
  assert(configuredHosting(page.slug), `${page.slug}: public HTML served directly`);
}
assert(apache.includes('ErrorDocument 404 /404.html'), 'unknown URLs have a static 404');
assert(!apache.split(/\r?\n/).some((line) => /^RewriteRule\s+\^(?:\.\*|\(\.\*\))\$?\s+\/?index\.html\b/.test(line)), 'no catch-all rewrite to homepage');
assert(/<FilesMatch "\^\(index\\\.csr\|404\)\\\.html\$">\s*Header always set X-Robots-Tag "noindex, follow"\s*<\/FilesMatch>/.test(apache), 'private shell and 404 carry noindex headers');
console.log(
  `SEO checks passed: ${urls.size} prerendered public pages, metadata, legal/contact content, internal links, sitemap, robots, client shell and static 404.`,
);
