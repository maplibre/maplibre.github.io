// The tile grid (src/content/tileGrid.ts): every layout follows the rules of the design guidelines'
// Tile grid section, and the product and overview tiles use it.
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  TILE_COLUMNS,
  TILE_LAYOUTS,
  TILE_MAX,
  TILE_MIN,
  TILE_ROWS,
  tabletSpans,
  tileBoxes,
  tileLayout,
} from '@/content/tileGrid';
import { GUIDE, GROUPS } from '@/content/designGuidelines';

const read = (f: string) => readFileSync(f, 'utf8');

describe('tile grid', () => {
  it('has one layout for each count from three to nine, 3 × 3, every cell used', () => {
    expect(Object.keys(TILE_LAYOUTS).map(Number)).toEqual([3, 4, 5, 6, 7, 8, 9]);
    expect([TILE_MIN, TILE_MAX, TILE_COLUMNS, TILE_ROWS]).toEqual([3, 9, 3, 3]);
    for (const [n, layout] of Object.entries(TILE_LAYOUTS)) {
      const boxes = tileBoxes(layout);
      expect(boxes).toHaveLength(Number(n));
      expect(boxes.reduce((t, b) => t + b.cols * b.rows, 0)).toBe(9);
      for (const b of boxes) {
        expect(b.cols).toBeGreaterThanOrEqual(1);
        expect(b.rows).toBeGreaterThanOrEqual(1);
        expect(b.cols * b.rows).toBeLessThanOrEqual(boxes[0].cols * boxes[0].rows);
      }
      // the pinwheel (five tiles) has no single anchor: its arms are all the same size
      // the anchor is top left; at most one band and one tall tile; a band only on the bottom row
      expect([boxes[0].col, boxes[0].row]).toEqual([0, 0]);
      const bands = boxes.filter((b) => b.cols === 3);
      expect(bands.length).toBeLessThanOrEqual(1);
      for (const b of bands) expect(b.row + b.rows).toBe(3);
      expect(boxes.filter((b) => b.rows > b.cols).length).toBeLessThanOrEqual(2);
    }
  });

  it('rejects layouts that break the rules', () => {
    expect(() => tileBoxes(['aa', 'bb', 'cc'])).toThrow(/3 rows of 3/);
    expect(() => tileBoxes(['abb', 'abb', 'aab'])).toThrow(/rectangle/);
    expect(() => tileBoxes(['bba', 'bba', 'ccc'])).toThrow(/reading order/);
    expect(() => tileBoxes(['abb', 'abb', 'cbb'])).toThrow(/first tile is the largest/);
    expect(() => tileBoxes(['aaa', 'aaa', 'aaa'])).not.toThrow();
    expect(tileLayout(2)).toBeUndefined();
    expect(tileLayout(10)).toBeUndefined();
    expect(tileLayout(5)?.areas).toBe('"a a b" "c d b" "c e e"'); // the pinwheel
    // a page's own layout may break the anchor rule (the community tile in the centre)
    expect(tileLayout(7, ['abc', 'dec', 'dfg'])?.boxes).toHaveLength(7);
  });

  it('on tablets, rows of two columns have no holes', () => {
    for (const layout of Object.values(TILE_LAYOUTS)) {
      const spans = tabletSpans(tileBoxes(layout));
      let used = 0;
      for (const s of spans) {
        expect(used + s, layout.join('/')).toBeLessThanOrEqual(2); // a two-column tile never follows a lone one
        used = (used + s) % 2;
      }
      expect(used, layout.join('/')).toBe(0);
    }
    expect(tabletSpans([{ cols: 1 }, { cols: 2 }, { cols: 1 }])).toEqual([2, 2, 2]);
  });

  it('is written up on the first guideline page, and the site uses it', () => {
    const s = GUIDE.find((x) => x.id === 'tile-grid')!;
    expect(s.title).toBe('Tile grid');
    expect(GROUPS[0].ids).toContain('tile-grid');
    expect(GROUPS[0].key).toContain('tile-grid');
    expect(s.rules.length).toBeGreaterThanOrEqual(6);
    expect(s.tables?.[0].rows).toHaveLength(7);
    expect(read('src/components/product/ProductTileGrid.tsx')).toMatch(/tileLayout\(items\.length, layout\)/);
    expect(read('src/components/site/SectionCards.tsx')).toMatch(/tileLayout\(items\.length\)/);
    expect(read('src/styles/product.css')).toMatch(/grid-template-areas: var\(--areas\)/);
    expect(read('src/styles/pages.css')).toMatch(/grid-template-areas: var\(--areas\)/);
    // no half-width tiles left in any product's feature grid
    for (const f of ['gl-js', 'martin', 'native', 'style-spec', 'tile-spec'])
      expect(read(`src/components/product/content/${f}.tsx`)).not.toMatch(/\bspan: \d/);
  });
});
