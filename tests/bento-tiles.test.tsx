// @vitest-environment jsdom
// Product feature tiles (ProductTileGrid): dark with a corner glow of the product colour and one
// shared hover; each tile sits in its grid area. Overview tiles (SectionCards) take a tint of their accent.
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { createElement } from 'react';
import { readFileSync } from 'node:fs';
import { ProductTileGrid } from '@/components/product/ProductTileGrid';
import { PRODUCT_TILE_VARIANT, TILE_THEMES } from '@/components/product/tileThemes';
import { tileLayout } from '@/content/tileGrid';
import { productContent } from '@/components/product/content';

describe('product feature tiles', () => {
  afterEach(cleanup);

  it('every product page: the shared tile grid, areas from the tile grid, its product shading on every tile', () => {
    for (const [slug, c] of Object.entries(productContent)) {
      const variant = PRODUCT_TILE_VARIANT[slug as keyof typeof PRODUCT_TILE_VARIANT];
      const { container, unmount } = render(
        createElement(ProductTileGrid, {
          heading: c.bentoHeading,
          lead: c.bentoLead,
          items: c.bento,
          variant,
          layout: c.bentoLayout,
        }),
      );
      const boxes = tileLayout(c.bento.length, c.bentoLayout)!.boxes;
      const section = container.querySelector('section')!;
      expect(section.style.getPropertyValue('--tile-glow'), slug).toBe(TILE_THEMES[variant].glow);
      expect(section.style.getPropertyValue('--tile-at'), slug).toBe(TILE_THEMES[variant].at);
      const tiles = [...container.querySelectorAll<HTMLElement>('.ml-pbento__card')];
      expect(tiles, slug).toHaveLength(boxes.length);
      tiles.forEach((t, i) => {
        expect(t.style.getPropertyValue('--area')).toBe(boxes[i].area);
        expect(t.classList.contains('ml-ptile'), `${slug} ${i}`).toBe(true);
        expect(t.hasAttribute('data-spotlight'), `${slug} ${i}`).toBe(true);
        expect(t.querySelector('h3')?.textContent).toBeTruthy();
      });
      unmount();
    }
  });

  it('product tiles are dark with a corner glow of the product colour, and one hover: a small lift and a spotlight', () => {
    const product = readFileSync('src/styles/product.css', 'utf8');
    expect(product).toMatch(
      /\.ml-ptile \{\s*background:\s*radial-gradient\(\s*130% 110% at var\(--tile-at, 100% 100%\),\s*color-mix\(in srgb, var\(--tile-glow\) 34%, transparent\),\s*transparent 64%\s*\),\s*var\(--tile-base\);/,
    );
    expect(product).toMatch(/\.ml-ptile:hover \{\s*transform: scale\(1\.015\);/);
    // every theme shares the dark base; only the glow and its corner change
    expect(new Set(Object.values(TILE_THEMES).map((t) => t.base))).toEqual(new Set(['#06070b']));
    // overview tiles: a tint of their own accent in turn with a light tile, one accent each
    const sc = readFileSync('src/components/site/SectionCards.tsx', 'utf8');
    expect(sc).toMatch(/const TONES = \['tint', 'tint', 'light'\] as const;/);
    expect(sc).toMatch(/\['--a' as string\]: ACCENTS\[i % ACCENTS\.length\]/);
    expect(readFileSync('src/styles/pages.css', 'utf8')).toMatch(
      /\[data-tone='tint'\] \.ml-scard \{[^}]*color-mix\(in srgb, var\(--a\) 14%, var\(--ml-white\)\)/,
    );
  });

  it('the Highlights carousel: each card takes its tone (dark by default)', () => {
    const src = readFileSync('src/components/product/Highlights.tsx', 'utf8');
    expect(src).toMatch(/className=\{`ml-phigh__card ml-phigh__card--\$\{h\.tone \?\? 'dark'\}`\}/);
    expect(src).not.toMatch(/data-highlight/);
  });

  it('category tags on light and Paper are deepened toward navy for contrast (a regression: a later edit once dropped the rule)', () => {
    expect(readFileSync('src/styles/home.css', 'utf8')).toMatch(
      /:is\(\[data-theme='paper'\], \[data-theme='light'\]\) :is\(\.ml-ecomore__cat\[data-tag\], \.ml-gallery__tag\) \{\s*color: color-mix\(in srgb, var\(--tag-c\) 42%, var\(--ml-navy-900\)\);/,
    );
  });
});
