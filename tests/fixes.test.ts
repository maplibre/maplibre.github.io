// Pure logic, tested without a browser: tile maths (lib/tiles), map style loading
// failures and shuffle (lib/hooks), keyboard tabs (lib/tabs), the Studio's undo history
// (components/studio/useHistory) and the home hero's prefetch and state (components/sections/Hero).
import { describe, expect, it } from 'vitest';
import type { StyleSpecification } from 'maplibre-gl';
import { lat2y, MAX_LAT, tileGrid, y2lat, lng2x, x2lng } from '@/lib/tiles';
import { isStyleFailure, shuffle } from '@/lib/hooks';
import { nextTab, tabProps } from '@/lib/tabs';
import { HISTORY_LIMIT, recordChange, stepHistory, type History } from '@/components/studio/useHistory';
import { heroInternals as H } from '@/components/sections/Hero';

const ids = (fc: GeoJSON.FeatureCollection) => fc.features.map((f) => f.properties?.id).filter(Boolean) as string[];

describe('tile maths', () => {
  it('round-trips between degrees and tile coordinates', () => {
    for (const n of [1, 16, 4096]) {
      expect(x2lng(lng2x(12.5, n), n)).toBeCloseTo(12.5, 9);
      expect(y2lat(lat2y(48.1, n), n)).toBeCloseTo(48.1, 9);
    }
  });
  it('stays finite at and beyond the poles', () => {
    expect(Number.isFinite(lat2y(90, 4))).toBe(true);
    expect(lat2y(90, 4)).toBeCloseTo(0, 6);
    expect(lat2y(-90, 4)).toBeCloseTo(4, 6);
    expect(y2lat(0, 1)).toBeCloseTo(MAX_LAT, 6);
  });
  it('lists only real tiles, naming wrapped columns by their real x', () => {
    const fc = tileGrid({ west: 170, south: -10, east: 190, north: 10 }, 3);
    for (const id of ids(fc)) {
      const [z, x, y] = id.split('/').map(Number);
      expect(z).toBe(3);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(8);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThan(8);
    }
    expect(ids(fc)).toEqual(expect.arrayContaining(['3/7/3', '3/0/3']));
  });
  it('caps the tile count for very wide or pitched views', () => {
    const fc = tileGrid({ west: -540, south: -90, east: 540, north: 90 }, 10, 64);
    expect(ids(fc).length).toBeLessThanOrEqual(64);
    expect(tileGrid({ west: -180, south: -85, east: 180, north: 85 }, 0).features).toHaveLength(2);
  });
});

describe('map loading', () => {
  const map = (loaded: boolean) => ({ loaded: () => loaded });
  it('treats an error before the first load as a failed style, unless it is about a tile or source', () => {
    expect(isStyleFailure({ error: new Error('404') }, map(false))).toBe(true);
    expect(isStyleFailure({ sourceId: 'omt' }, map(false))).toBe(false);
    expect(isStyleFailure({ tile: {} }, map(false))).toBe(false);
    expect(isStyleFailure({ error: new Error('x') }, map(true))).toBe(false); // already drawn: keep it
    expect(isStyleFailure({}, null)).toBe(false);
  });
});

describe('shuffle', () => {
  it('returns a permutation and leaves the input alone', () => {
    const list = [1, 2, 3, 4, 5, 6];
    const out = shuffle(list);
    expect([...out].sort()).toEqual(list);
    expect(list).toEqual([1, 2, 3, 4, 5, 6]);
  });
  it('is Fisher–Yates: a fixed random source gives a fixed order', () => {
    expect(shuffle([1, 2, 3, 4], () => 0)).toEqual([2, 3, 4, 1]);
    expect(shuffle([1, 2, 3, 4], () => 0.999)).toEqual([1, 2, 3, 4]);
  });
});

describe('tabs', () => {
  it('moves with arrows (wrapping) and jumps with Home/End', () => {
    expect(nextTab('ArrowRight', 3, 4)).toBe(0);
    expect(nextTab('ArrowLeft', 0, 4)).toBe(3);
    expect(nextTab('ArrowDown', 1, 4)).toBe(2);
    expect(nextTab('Home', 2, 4)).toBe(0);
    expect(nextTab('End', 0, 4)).toBe(3);
    expect(nextTab('a', 0, 4)).toBeNull();
  });
  it('only the selected tab is in the tab order, and each names its panel', () => {
    expect(tabProps('t', 1, 1, 'p')).toMatchObject({ id: 't-1', tabIndex: 0, 'aria-selected': true, 'aria-controls': 'p' });
    expect(tabProps('t', 0, 1, 'p')).toMatchObject({ tabIndex: -1, 'aria-selected': false });
  });
});

describe('Studio undo history', () => {
  const fresh = (): History<number> => ({ past: [], future: [], lastPush: 0 });
  it('merges quick edits into one step and starts a new one after a pause', () => {
    const h = fresh();
    recordChange(h, 0, 1, 1000, 600);
    recordChange(h, 1, 2, 1200, 600); // within 600 ms: same step
    recordChange(h, 2, 3, 2000, 600); // after a pause: new step
    expect(h.past).toEqual([0, 2]);
  });
  it('ignores a change to the same value', () => {
    const h = fresh();
    expect(recordChange(h, 5, 5, 1000, 600)).toBe(false);
    expect(h.past).toEqual([]);
  });
  it('undoes and redoes, and a new edit clears redo', () => {
    const h = fresh();
    recordChange(h, 0, 1, 1000, 0);
    recordChange(h, 1, 2, 2000, 0);
    expect(stepHistory(h, 2, -1)).toBe(1);
    expect(stepHistory(h, 1, 1)).toBe(2);
    expect(stepHistory(h, 2, -1)).toBe(1);
    recordChange(h, 1, 9, 3000, 0);
    expect(h.future).toEqual([]);
    expect(stepHistory(h, 9, 1)).toBeUndefined();
  });
  it(`keeps at most ${HISTORY_LIMIT} steps`, () => {
    const h = fresh();
    for (let i = 0; i < HISTORY_LIMIT + 20; i++) recordChange(h, i, i + 1, i * 1000, 0);
    expect(h.past).toHaveLength(HISTORY_LIMIT);
    expect(h.past[0]).toBe(20);
  });
});

describe('hero prefetch and state', () => {
  it('prefetches the next stop unless data-saver is on or the link is slow', () => {
    expect(H.prefetchAllowed(undefined)).toBe(true);
    expect(H.prefetchAllowed({ effectiveType: '4g' })).toBe(true);
    expect(H.prefetchAllowed({ saveData: true, effectiveType: '4g' })).toBe(false);
    for (const t of ['slow-2g', '2g', '3g']) expect(H.prefetchAllowed({ effectiveType: t }), t).toBe(false);
  });
  it('builds each style from the hero’s own tour state, not a shared one', () => {
    const base = {
      version: 8,
      sources: { openmaptiles: { type: 'vector', url: 'https://t.example/omt' } },
      layers: [{ id: 'background', type: 'background', paint: { 'background-color': '#111' } }],
    } as StyleSpecification;
    const a = H.newTour();
    const b = { ...H.newTour(), lookId: 'alps', sunLit: false, terrainOn: true, terrainExag: 0.8 };
    expect(H.augment(base, 'night', a).terrain).toBeUndefined();
    expect(H.augment(base, 'day', b).terrain?.exaggeration).toBe(0.8);
    expect(a.terrainOn).toBe(false); // b's state never leaked into a
    // a city stop keeps the navy globe background off
    const bg = (t: ReturnType<typeof H.newTour>) =>
      (H.augment(base, 'night', t).layers.find((l) => l.type === 'background')?.paint as Record<string, unknown>)?.[
        'background-color'
      ];
    expect(bg(a)).toBe('#0b1626');
    expect(bg({ ...a, lookId: 'tokyo' })).not.toBe('#0b1626');
  });
});
