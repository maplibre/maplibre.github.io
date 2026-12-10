/**
 * Head tags for every page, worked out the way Next.js did from the same metadata objects, so the
 * HTML <head> matches the old site tag for tag (checked against the baseline on all pages):
 *  - the page's title goes into the root template ("%s · MapLibre"); no title → the root default;
 *  - a page's `openGraph` or `alternates` object replaces the root's entirely (shallow merge);
 *  - the Open Graph image is the nearest `opengraph-image` endpoint above the page, unless the
 *    page lists its own images;
 *  - Twitter tags repeat the Open Graph title, description and image (summary_large_image);
 *  - relative URLs become absolute with the site URL;
 *  - every page has one canonical link: the page's own `alternates.canonical` (moved pages point at
 *    their new home), else the page's own URL, with the trailing slash the build gives every page.
 *    `pathname` is the route without the base path. The 404 page sets `canonical: null` and has
 *    none: it is served for every unknown URL, which it must not claim.
 */
export interface PageMetadata {
  title?: string;
  description?: string;
  openGraph?: { title?: string; description?: string; type?: string; url?: string; siteName?: string; images?: string[] };
  /** `canonical: null`: no canonical link at all (the 404 page) */
  alternates?: { canonical?: string | null; types?: Record<string, string> };
  robots?: { index?: boolean; follow?: boolean };
}

/**
 * The site's public origin, without a trailing slash, for the head tags, the RSS feed and the guidelines
 * Markdown. Two other copies stay: `site` in astro.config.ts (the build config), and
 * `ORG` in src/content/links.ts (client islands import links.ts; reading it from here would change those
 * bundles). Change all three together.
 */
export const SITE_URL = 'https://maplibre.org';

export const ROOT_METADATA = {
  titleDefault: 'MapLibre — Open-source mapping technology',
  titleTemplate: '%s · MapLibre',
  description:
    'MapLibre is an open-source, community-governed ecosystem of mapping libraries: GL JS, Native, the Style and Tile Specifications, and Martin.',
  openGraph: {
    title: 'MapLibre — The world is yours to map.',
    description: 'Open-source maps for the web, mobile and beyond, owned by no single company.',
    url: SITE_URL,
    siteName: 'MapLibre',
    type: 'website',
  },
  alternates: { types: { 'application/rss+xml': `${SITE_URL}/news/index.xml` } as Record<string, string> },
  themeColor: '#000000',
  icons: [
    // /favicon.ico: the 16 and 32 px PNGs below in one file, for browsers and tools that ask for it.
    // Its real sizes, not "any", which would make Chrome prefer it to the SVG.
    { rel: 'icon', href: '/favicon.ico', sizes: '16x16 32x32' },
    { rel: 'icon', href: '/icons/app/ml-app-icon.svg', type: 'image/svg+xml' },
    { rel: 'icon', href: '/icons/app/ml-app-icon-32.png', sizes: '32x32', type: 'image/png' },
    { rel: 'icon', href: '/icons/app/ml-app-icon-16.png', sizes: '16x16', type: 'image/png' },
    { rel: 'apple-touch-icon', href: '/icons/app/ml-app-icon-180.png', sizes: '180x180' },
  ],
} as const;

/** The social images (src/pages/**​/opengraph-image.ts), each with its alt text, by the path it serves. */
const OG_IMAGES: { path: string; alt: string; match: RegExp }[] = [
  { path: '/developers/quickstart/', alt: 'Quickstart · MapLibre', match: /^\/developers\/quickstart\// },
  { path: '/products/:slug/', alt: 'MapLibre product', match: /^\/products\/[^/]+\// },
  { path: '/products/', alt: 'Products · MapLibre', match: /^\/products\// },
  { path: '/about/news/', alt: 'Newsroom · MapLibre', match: /^\/about\/news\// },
  { path: '/sponsors/', alt: 'Sponsor MapLibre · MapLibre', match: /^\/sponsors\// },
  { path: '/community/', alt: 'Community · MapLibre', match: /^\/community\// },
  { path: '/developers/', alt: 'Developers · MapLibre', match: /^\/developers\// },
  { path: '/', alt: 'MapLibre — open-source mapping technology', match: /^\// },
];

const absolute = (url: string) => new URL(url, SITE_URL).toString();

interface HeadTags {
  title: string;
  metas: { name?: string; property?: string; content: string }[];
  links: { rel: string; href: string; type?: string; sizes?: string }[];
}

/**
 * The OG image URL for a page. `version` gives the cache-busting query (src/lib/ogVersion.ts, a hash
 * of the image path and the site version) in place of the hash Next added: the image path stays the
 * same, and the query only busts caches.
 */
function ogImageFor(pathname: string, version: (path: string) => string) {
  const og = OG_IMAGES.find((o) => o.match.test(pathname))!;
  const segments = pathname.split('/');
  const path = og.path.includes(':slug') ? `/products/${segments[2]}/` : og.path;
  const file = `${path}opengraph-image`;
  return { url: `${absolute(file)}?${version(file)}`, alt: og.alt };
}

export function headTags(page: PageMetadata, pathname: string, version: (path: string) => string): HeadTags {
  const title = page.title ? ROOT_METADATA.titleTemplate.replace('%s', page.title) : ROOT_METADATA.titleDefault;
  const description = page.description ?? ROOT_METADATA.description;
  const og = page.openGraph ?? ROOT_METADATA.openGraph;
  const alternates: NonNullable<PageMetadata['alternates']> = page.alternates ?? ROOT_METADATA.alternates;
  const metas: HeadTags['metas'] = [];
  const links: HeadTags['links'] = [];

  metas.push({ name: 'description', content: description });
  if (page.robots) {
    const r = page.robots;
    const parts = [r.index === false ? 'noindex' : 'index', r.follow === true ? 'follow' : r.follow === false ? 'nofollow' : ''];
    metas.push({ name: 'robots', content: parts.filter(Boolean).join(', ') });
  }
  // One leading slash: a path such as //host/ must stay a path on the site, not become another host
  const canonical =
    alternates.canonical === undefined ? pathname.replace(/^\/*/, '/').replace(/\/?$/, '/') : alternates.canonical;
  if (canonical) links.push({ rel: 'canonical', href: absolute(canonical) });
  for (const [type, href] of Object.entries(alternates.types ?? {})) links.push({ rel: 'alternate', type, href });

  const ogp = og as NonNullable<PageMetadata['openGraph']>;
  if (ogp.title) metas.push({ property: 'og:title', content: ogp.title });
  if (ogp.description) metas.push({ property: 'og:description', content: ogp.description });
  if (ogp.url) metas.push({ property: 'og:url', content: absolute(ogp.url) });
  if (ogp.siteName) metas.push({ property: 'og:site_name', content: ogp.siteName });

  // Images: the page's own list, or the nearest opengraph-image endpoint with its size and alt
  const own = ogp.images?.map(absolute);
  const file = own ? null : ogImageFor(pathname, version);
  if (file) {
    metas.push(
      { property: 'og:image:alt', content: file.alt },
      { property: 'og:image:type', content: 'image/png' },
      { property: 'og:image', content: file.url },
      { property: 'og:image:width', content: '1200' },
      { property: 'og:image:height', content: '630' },
    );
  } else for (const url of own!) metas.push({ property: 'og:image', content: url });
  if (ogp.type) metas.push({ property: 'og:type', content: ogp.type });

  metas.push({ name: 'twitter:card', content: 'summary_large_image' });
  if (ogp.title) metas.push({ name: 'twitter:title', content: ogp.title });
  if (ogp.description) metas.push({ name: 'twitter:description', content: ogp.description });
  if (file) {
    metas.push(
      { name: 'twitter:image:alt', content: file.alt },
      { name: 'twitter:image:type', content: 'image/png' },
      { name: 'twitter:image', content: file.url },
      { name: 'twitter:image:width', content: '1200' },
      { name: 'twitter:image:height', content: '630' },
    );
  } else for (const url of own!) metas.push({ name: 'twitter:image', content: url });

  for (const i of ROOT_METADATA.icons) links.push({ ...i });
  return { title, metas, links };
}
