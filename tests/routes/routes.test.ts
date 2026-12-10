import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Every URL of the site before the Astro migration (docs/history/migration/baseline/pages-before.json) must still be
 * built, with the same title, canonical link and redirect, and one <h1> on every page that isn't
 * a redirect. The social images, the Markdown export and the 404 page must exist too.
 */
const baseline = JSON.parse(readFileSync('docs/history/migration/baseline/pages-before.json', 'utf8')) as {
  pages: Record<string, { title: string; refresh: string | null; links: string[] }>;
  files: Record<string, { png: boolean }>;
};
const SITE = 'https://maplibre.org';
const html = (route: string) => readFileSync(`dist${route}index.html`, 'utf8');
/** News categories were titled from their slugs ("Maplibre-native"); they now have proper names (a deliberate fix). */
const category: Record<string, string> = {
  'Community-post': 'Community',
  'Cool-stuff': 'Cool stuff',
  'Maplibre-native': 'MapLibre Native',
  'Maplibre-rs': 'maplibre-rs',
  'Steering-committee': 'Steering Committee',
};
const expectedTitle = (t: string) =>
  t.replace(/^([A-Za-z-]+)( · News · MapLibre)$/, (m, name, rest) => (category[name] ? category[name] + rest : m));
const decode = (s: string) =>
  s
    .replace(/&amp;/g, '&')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');

describe.each(Object.entries(baseline.pages))('%s', (route, before) => {
  it('is built with the same title, canonical link and redirect', () => {
    expect(existsSync(`dist${route}index.html`)).toBe(true);
    const h = html(route);
    expect(
      decode(h.match(/<title>([^<]*)<\/title>/)?.[1] ?? '')
        .replace(/\s+/g, ' ')
        .trim(),
    ).toBe(expectedTitle(before.title));
    // Same target as before; /explore/'s relative "/products/" is now absolute like every other
    const canonical = before.links.find((l) => l.startsWith('canonical '))?.split(' ')[1];
    if (canonical) expect(h).toContain(`<link rel="canonical" href="${new URL(canonical, SITE).href}"`);
    if (before.refresh)
      expect(h).toMatch(new RegExp(`http-equiv="refresh" content="${before.refresh.replace(/[.?*+]/g, '\\$&')}"`));
  });
  it('has one <h1>, unless it only forwards to another page', () => {
    if (before.refresh) return;
    expect(html(route).match(/<h1[\s>]/g)?.length ?? 0).toBe(1);
  });
});

/** Every page the build made: each index.html under dist/, by route */
const pages = (dir = 'dist', route = '/'): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = `${dir}/${n}`;
    if (!statSync(p).isDirectory()) return n === 'index.html' ? [route] : [];
    return pages(p, `${route}${n}/`);
  });
const built = pages();

describe('canonical links on every built page', () => {
  it('finds every page', () => expect(built.length).toBeGreaterThanOrEqual(Object.keys(baseline.pages).length));
  it.each(built)('%s has one, in the head, absolute, to itself or the page it moved to', (route) => {
    const h = html(route);
    const all = [...h.matchAll(/<link rel="canonical" href="([^"]*)"/g)].map((m) => m[1]);
    if (route === '/404/') return expect(all).toEqual([]);
    const moved = /http-equiv="refresh" content="0;\s*url=([^"]+)"/.exec(h)?.[1];
    expect(all).toEqual([`${SITE}${moved ?? route}`]);
    expect(h.indexOf('rel="canonical"')).toBeLessThan(h.indexOf('</head>'));
  });
  it('the 404 page has none', () => expect(readFileSync('dist/404.html', 'utf8')).not.toContain('rel="canonical"'));
});

describe('/favicon.ico', () => {
  it('is built, and every page links it', () => {
    expect(readFileSync('dist/favicon.ico').readUInt32LE(0)).toBe(0x10000);
    for (const route of [...built, '/404.html'].map((r) => (r.endsWith('.html') ? r : `${r}index.html`)))
      expect(readFileSync(`dist${route}`, 'utf8'), route).toContain('<link rel="icon" href="/favicon.ico" sizes="16x16 32x32">');
  });
});

describe('other files', () => {
  it.each(Object.entries(baseline.files))('%s exists', (file, before) => {
    expect(existsSync(`dist${file}`)).toBe(true);
    if (before.png) expect(readFileSync(`dist${file}`).subarray(1, 4).toString()).toBe('PNG');
  });
});
