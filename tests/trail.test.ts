import { describe, expect, it } from 'vitest';
import { bearingBetween, lengths, profileAt, railHeading, routeTo, smoothPath, smoothProfile, type LngLat } from '@/lib/trail';
import { TRAILS } from '@/components/sections/heroTrails';

const metres = (a: LngLat, b: LngLat) =>
  Math.hypot((a[0] - b[0]) * 111320 * Math.cos((a[1] * Math.PI) / 180), (a[1] - b[1]) * 110574);

describe('trail geometry', () => {
  const square: LngLat[] = [
    [0, 0],
    [0, 1],
    [1, 1],
  ];
  it('measures cumulative length', () => {
    const len = lengths(square);
    expect(len[0]).toBe(0);
    expect(len[1]).toBeCloseTo(1);
    expect(len[2]).toBeCloseTo(2);
  });
  it('places the head at an even fraction of the length', () => {
    const len = lengths(square);
    expect(routeTo(square, len, 0).head).toEqual([0, 0]);
    expect(routeTo(square, len, 0.25).head[1]).toBeCloseTo(0.5);
    expect(routeTo(square, len, 0.75).head[0]).toBeCloseTo(0.5);
    expect(routeTo(square, len, 1).head).toEqual([1, 1]);
    // clamps outside 0–1
    expect(routeTo(square, len, 2).head).toEqual([1, 1]);
  });
  it('returns the line drawn so far, ending at the head', () => {
    const len = lengths(square);
    const { line, head } = routeTo(square, len, 0.75);
    expect(line.slice(0, 2)).toEqual(square.slice(0, 2));
    expect(line[line.length - 1]).toEqual(head);
  });
  it('gives compass bearings', () => {
    expect(bearingBetween([0, 0], [0, 1])).toBeCloseTo(0);
    expect(bearingBetween([0, 0], [1, 0])).toBeCloseTo(90);
    expect(bearingBetween([0, 0], [0, -1])).toBeCloseTo(180);
  });
});

describe('railHeading', () => {
  it('keeps the direction of travel all the way to the end (no swing to north on arrival)', () => {
    const east: LngLat[] = [
      [0, 0],
      [1, 0],
      [2, 0],
    ];
    const len = lengths(east);
    for (const t of [0, 0.5, 0.95, 1]) expect(railHeading(east, len, t)).toBeCloseTo(90);
  });
});

describe('smoothPath', () => {
  // A zigzag heading east: every other vertex 20 m off the centreline.
  const zig: LngLat[] = Array.from({ length: 40 }, (_, i) => [7.6 + i * 0.0005, 46 + (i % 2 ? 0.00018 : 0)]);

  it('is a no-op without a window', () => {
    expect(smoothPath(zig, 0)).toBe(zig);
  });
  it('keeps both ends exactly on the line', () => {
    const s = smoothPath(zig, 300);
    expect(s[0]).toEqual(zig[0]);
    expect(s[s.length - 1][0]).toBeCloseTo(zig[zig.length - 1][0], 9);
    expect(s[s.length - 1][1]).toBeCloseTo(zig[zig.length - 1][1], 9);
  });
  it('irons out the zigzag', () => {
    const s = smoothPath(zig, 300);
    const lat = s.slice(5, -5).map((p) => p[1]);
    const spread = (Math.max(...lat) - Math.min(...lat)) * 110574;
    expect(spread).toBeLessThan(6); // from 20 m of zigzag to a few metres
  });
  it('steadies the heading', () => {
    const raw = zig;
    const s = smoothPath(zig, 300);
    const turn = (p: LngLat[]) => {
      const len = lengths(p);
      let max = 0;
      let prev = railHeading(p, len, 0.1);
      for (let t = 0.1; t <= 0.8; t += 0.01) {
        const h = railHeading(p, len, t);
        max = Math.max(max, Math.abs(((h - prev + 540) % 360) - 180));
        prev = h;
      }
      return max;
    };
    expect(turn(s)).toBeLessThan(turn(raw));
  });
});

describe('hero trails', () => {
  it('climbs the Matterhorn along the border ridge to the rendered summit', () => {
    const alps = TRAILS.alps;
    const end = alps.path[alps.path.length - 1];
    // The DEM's highest point (4354 m), where the flag is planted.
    expect(end).toEqual([7.657, 45.9766]);
    const len = lengths(alps.path);
    const total = (len[len.length - 1] * 110574) | 0;
    expect(total).toBeGreaterThan(1500);
    expect(total).toBeLessThan(3500);
    // Simplified to a few metres, so no gaps big enough to cut corners off the ridge.
    for (let i = 1; i < alps.path.length; i++) expect(metres(alps.path[i - 1], alps.path[i])).toBeLessThan(300);
    // Still camera while the line draws, then one full circle around the flag.
    expect(alps.view).toBeDefined();
    expect(alps.finale.degrees).toBe(360);
  });
  it('keeps every trail on Earth and long enough to follow', () => {
    for (const [id, t] of Object.entries(TRAILS)) {
      expect(t.path.length, id).toBeGreaterThan(2);
      for (const [lng, lat] of t.path) {
        expect(Math.abs(lng), id).toBeLessThanOrEqual(180);
        expect(Math.abs(lat), id).toBeLessThanOrEqual(85);
      }
      expect(t.ms, id).toBeGreaterThan(3000);
    }
  });
});

describe('smoothProfile', () => {
  it('fills gaps and smooths bumps but keeps the true ends', () => {
    const noisy = Array.from({ length: 41 }, (_, i) => 1000 + i * 10 + (i % 2 ? 15 : -15));
    noisy[10] = null as unknown as number;
    const s = smoothProfile(noisy, 6)!;
    expect(s).not.toBeNull();
    expect(s[0]).toBe(noisy[0]);
    expect(s[40]).toBe(noisy[40]);
    // the ±15 m sawtooth is mostly gone in the middle
    for (let i = 8; i < 33; i++) expect(Math.abs(s[i] - (1000 + i * 10))).toBeLessThan(4);
  });
  it('gives up when most samples are missing (terrain not loaded yet)', () => {
    expect(smoothProfile([1, null, null, null, null], 2)).toBeNull();
  });
  it('interpolates between samples', () => {
    expect(profileAt([0, 10, 20], 0.25)).toBeCloseTo(5);
    expect(profileAt([0, 10, 20], 1)).toBe(20);
    expect(profileAt([0, 10, 20], -1)).toBe(0);
  });
});
