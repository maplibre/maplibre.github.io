// @vitest-environment jsdom
// Head and label details from the UI nitpick sweep (owner decisions, 2026-11-30):
//  - /favicon.ico exists (the MapLibre app icon, its 16 and 32 px PNGs in one ICO) and every page
//    links it, ahead of the SVG and PNG icons;
//  - the link to the Products page's #relationships section reads "How it fits together"
//    everywhere: the menu, the footer and the Products hero.
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { readFileSync } from 'node:fs';
import { headTags } from '@/lib/seo';
import { PageRoot } from '@/views/RootBody';
import ProductsPage from '@/views/products/Page';

describe('/favicon.ico', () => {
  it('is an ICO holding the app icon’s 16 and 32 px PNGs, byte for byte', () => {
    const ico = readFileSync('public/favicon.ico');
    expect([ico.readUInt16LE(0), ico.readUInt16LE(2)], 'ICO header: reserved 0, type 1 (icon)').toEqual([0, 1]);
    const count = ico.readUInt16LE(4);
    const images = Array.from({ length: count }, (_, i) => {
      const e = 6 + i * 16;
      const size = ico.readUInt32LE(e + 8);
      const offset = ico.readUInt32LE(e + 12);
      return { w: ico[e] || 256, h: ico[e + 1] || 256, bpp: ico.readUInt16LE(e + 6), data: ico.subarray(offset, offset + size) };
    });
    expect(images.map((i) => [i.w, i.h, i.bpp])).toEqual([
      [16, 16, 32],
      [32, 32, 32],
    ]);
    for (const i of images)
      expect(i.data.equals(readFileSync(`public/icons/app/ml-app-icon-${i.w}.png`)), `${i.w} px`).toBe(true);
    const last = images.at(-1)!;
    expect(ico.length, 'no trailing bytes').toBe(last.data.byteOffset - ico.byteOffset + last.data.length);
  });

  it('is linked from every page’s head, first among the icons', () => {
    const icons = headTags({}, '/', () => 'v').links.filter((l) => l.rel === 'icon');
    expect(icons[0]).toEqual({ rel: 'icon', href: '/favicon.ico', sizes: '16x16 32x32' });
    expect(icons.map((l) => l.href)).toEqual([
      '/favicon.ico',
      '/icons/app/ml-app-icon.svg',
      '/icons/app/ml-app-icon-32.png',
      '/icons/app/ml-app-icon-16.png',
    ]);
  });
});

describe('the canonical link', () => {
  const canonicals = (meta: Parameters<typeof headTags>[0], path: string) =>
    headTags(meta, path, () => 'v')
      .links.filter((l) => l.rel === 'canonical')
      .map((l) => l.href);

  it('is the page’s own URL, with the trailing slash every built page has', () => {
    expect(canonicals({}, '/')).toEqual(['https://maplibre.org/']);
    expect(canonicals({}, '/products/gl-js/')).toEqual(['https://maplibre.org/products/gl-js/']);
    expect(canonicals({}, '/products/gl-js')).toEqual(['https://maplibre.org/products/gl-js/']);
    expect(canonicals({}, '//elsewhere.example/x/'), 'stays on the site').toEqual(['https://maplibre.org/elsewhere.example/x/']);
  });

  it('is the page’s own canonical when it sets one (a moved page: where it went)', () => {
    expect(canonicals({ alternates: { canonical: '/sponsors/' } }, '/sponsor/')).toEqual(['https://maplibre.org/sponsors/']);
  });

  it('is left out on the 404 page, whatever URL it is served at', async () => {
    const { metadata } = await import('@/views/not-found/Page');
    for (const path of ['/404.html', '/404/', '/no-such-page/']) expect(canonicals(metadata, path), path).toEqual([]);
  });
});

describe('the "How it fits together" link', () => {
  afterEach(cleanup);

  it('reads the same in the menu, the footer and the Products hero', () => {
    const { container } = render(createElement(PageRoot, { pathname: '/products/', view: ProductsPage, props: {} }));
    const links = [...container.querySelectorAll<HTMLAnchorElement>('a')].filter((a) =>
      /#relationships$/.test(a.getAttribute('href') ?? ''),
    );
    const where = (a: Element) =>
      a.closest('.ml-footer') ? 'footer' : a.closest('.ml-nav') ? 'menu' : a.closest('main') ? 'page' : 'other';
    expect(links.map((a) => [where(a), a.getAttribute('href'), a.textContent?.trim()])).toEqual([
      ['menu', '/products/#relationships', 'How it fits together'],
      ['page', '#relationships', 'How it fits together'],
      ['footer', '/products/#relationships', 'How it fits together'],
    ]);
    expect(container.textContent).not.toMatch(/how they fit together/i);
  });

  it('keeps the section it points at: #relationships on the Products page', () => {
    const { container } = render(createElement(PageRoot, { pathname: '/products/', view: ProductsPage, props: {} }));
    expect(container.querySelector('main #relationships')).not.toBeNull();
  });
});
