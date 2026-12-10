import { describe, expect, it } from 'vitest';
import type { StyleSpecification } from 'maplibre-gl';
import { heroInternals as H } from '@/components/sections/Hero';

const el = (w: number, h: number) => ({ clientWidth: w, clientHeight: h }) as HTMLElement;
const wrap = (lng: number) => ((((lng + 180) % 360) + 360) % 360) - 180;

/** A small stand-in for an OpenMapTiles style: background, water, roads, POI labels, places, buildings. */
const baseStyle = (): StyleSpecification => ({
  version: 8,
  sources: { openmaptiles: { type: 'vector', url: 'https://tiles.example/planet' } },
  layers: [
    { id: 'background', type: 'background', paint: { 'background-color': '#111' } },
    { id: 'water', type: 'fill', source: 'openmaptiles', 'source-layer': 'water' },
    { id: 'road', type: 'line', source: 'openmaptiles', 'source-layer': 'transportation' },
    { id: 'boundary', type: 'line', source: 'openmaptiles', 'source-layer': 'boundary' },
    { id: 'building-3d', type: 'fill-extrusion', source: 'openmaptiles', 'source-layer': 'building' },
    { id: 'poi', type: 'symbol', source: 'openmaptiles', 'source-layer': 'poi' },
    { id: 'place', type: 'symbol', source: 'openmaptiles', 'source-layer': 'place' },
  ],
});

describe('hero tour', () => {
  it('runs globe → Alps → New York → Tokyo, day stops between the night ones', () => {
    expect(H.STOPS.map((s) => s.id)).toEqual(['globe', 'alps', 'nyc', 'tokyo']);
    expect(H.STOPS.map((s) => s.mode)).toEqual(['night', 'day', 'day', 'night']);
    for (const s of H.STOPS) expect(s.hold, s.id).toBeGreaterThan(5000);
  });
  it('times each stop from its flight, hold and (for the globe) the spin and the move in', () => {
    const [globe, alps, nyc] = H.STOPS;
    expect(H.stopMs(alps)).toBe(H.flightMs(alps) + alps.hold);
    expect(H.flightMs(nyc)).toBeGreaterThan(H.flightMs(alps)); // the long Atlantic crossing
    expect(H.stopMs(globe)).toBeGreaterThan(H.flightMs(globe) + globe.hold);
  });
  it('switches style early in a flight to the globe or the Alps, near the top otherwise', () => {
    for (const s of H.STOPS) {
      const k = H.switchAt(s);
      expect(k).toBeGreaterThan(0);
      expect(k).toBeLessThan(1);
    }
    expect(H.switchAt(H.STOPS[0])).toBeLessThan(0.2);
    expect(H.switchAt(H.STOPS[1])).toBeLessThan(0.2);
  });
});

describe('globe framing', () => {
  it('opens on the night side, smaller than the corner view', () => {
    const small = H.smallGlobe(false);
    expect(small.center[0]).toBeCloseTo(wrap(H.SUN[0] + H.GLOBE_NIGHT), 6);
    expect(small.zoom).toBeLessThan(H.STOPS[0].camera.zoom);
    expect(H.smallGlobe(true).zoom).toBeLessThan(small.zoom); // phones get a smaller Earth
  });
  it('the corner view puts the Earth’s centre near the bottom-right corner', () => {
    const p = H.cornerPadding(el(1440, 900));
    // MapLibre centres the camera in the unpadded area: [left, width] × [top, height].
    expect((p.left + 1440) / 2).toBeGreaterThan(1440 * 0.9);
    expect((p.top + 900) / 2).toBeGreaterThan(900 * 0.9);
  });
  it('keeps the subject clear of the headline: right of it on desktop, above it on phones', () => {
    expect(H.basePadding(el(1440, 900)).left).toBeGreaterThan(0);
    expect(H.basePadding(el(390, 844)).bottom).toBeGreaterThan(0);
  });
  it('the night camera faces the night side, the glide ends on the day side', () => {
    const c = H.globeCamera(H.STOPS[0].camera);
    expect(c.center[0]).toBeCloseTo(wrap(H.SUN[0] + H.GLOBE_NIGHT), 6);
    expect(H.GLOBE_NIGHT).toBeGreaterThan(90); // past the terminator
    expect(Math.abs(H.GLOBE_DAY)).toBeLessThan(90); // in daylight
  });
});

describe('hero style', () => {
  const style = H.augment(baseStyle(), 'night');
  const ids = style.layers.map((l) => l.id);

  it('draws the globe with the Earth imagery and the route source', () => {
    expect(style.projection).toEqual({ type: 'globe' });
    expect(ids).toContain('ml-earth');
    expect(Object.keys(style.sources)).toEqual(expect.arrayContaining(['ml-earth', 'ml-route']));
  });
  it('drops shop and amenity labels for a clean frame', () => {
    expect(ids).not.toContain('poi');
  });
  it('keeps the vector map off the globe and brings it in near the ground', () => {
    for (const l of style.layers) {
      if (l.id.startsWith('ml-') || l.type === 'background') continue;
      expect(l.minzoom ?? 0, l.id).toBeGreaterThanOrEqual(5);
    }
    const place = style.layers.find((l) => l.id === 'place')!;
    expect(place.minzoom).toBeGreaterThan(5); // labels a little later than shapes
  });
  it('draws the route on the ground: above roads, below 3D buildings and labels', () => {
    const route = ids.indexOf('ml-route');
    expect(route).toBeGreaterThan(ids.indexOf('road'));
    expect(route).toBeLessThan(ids.indexOf('building-3d'));
    expect(route).toBeLessThan(ids.indexOf('place'));
  });
});

describe('hero prefetch', () => {
  const tpl = 'https://t/{z}/{x}/{y}.pbf';
  it('plans tiles in range, wrapping around the antimeridian', () => {
    const urls = H.tilesFor(tpl, { center: [179.9, 10], zoom: 4, pitch: 0, bearing: 0 }, 512, 14, 1440, 900);
    expect(urls.length).toBeGreaterThan(0);
    for (const u of urls) {
      const [z, x, y] = u
        .match(/\/(\d+)\/(\d+)\/(\d+)\.pbf/)!
        .slice(1)
        .map(Number);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThan(2 ** z);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThan(2 ** z);
    }
    expect(urls.some((u) => u.includes('/4/0/'))).toBe(true); // across the date line
  });
  it('fetches only the sharp level for cameras in between, more levels at steep pitch', () => {
    const cam = { center: [7.65, 45.97] as [number, number], zoom: 13, pitch: 60, bearing: 0 };
    const zooms = (urls: string[]) => new Set(urls.map((u) => u.split('/')[3]));
    expect(zooms(H.tilesFor(tpl, cam, 512, 14, 1440, 900, true)).size).toBe(1);
    expect(zooms(H.tilesFor(tpl, cam, 512, 14, 1440, 900)).size).toBe(3);
    // a 256 px source is drawn one zoom deeper
    expect([...zooms(H.tilesFor(tpl, { ...cam, pitch: 0 }, 256, 15, 1440, 900, true))]).toEqual(['14']);
  });
  it('warms every view a stop will show', () => {
    const [globe, alps, , tokyo] = H.STOPS;
    expect(H.stopCameras(globe)).toHaveLength(2); // night start and day end of the glide
    const a = H.stopCameras(alps);
    expect(a.length).toBe(5); // the still view + four directions of the summit circle
    expect(new Set(a.slice(1).map((c) => Math.round(c.bearing - a[1].bearing)))).toEqual(new Set([0, 90, 180, 270]));
    const t = H.stopCameras(tokyo);
    expect(t.length).toBe(3); // arrival, half way, end of the drift
    expect(t[2].bearing).not.toBe(t[0].bearing);
  });
});

describe('hero camera motion', () => {
  const d = (f: (p: number) => number, p: number, h = 1e-5) => (f(p + h) - f(p - h)) / (2 * h);
  it('the route drift eases in, then holds a steady speed to the end', () => {
    expect(H.rampIn(0)).toBe(0);
    expect(H.rampIn(1)).toBeCloseTo(1, 9);
    expect(d(H.rampIn, 0.001)).toBeLessThan(0.1); // starts gently
    expect(d(H.rampIn, 0.6)).toBeCloseTo(d(H.rampIn, 0.99), 6); // constant speed
    expect(d(H.rampIn, 0.99)).toBeCloseTo(H.rampInEndSpeed, 4);
  });
  it('the summit circle starts at the drift’s speed and eases to a stop, never turning back', () => {
    const m0 = 0.4;
    const g = (p: number) => H.glideOut(p, m0);
    expect(g(0)).toBe(0);
    expect(g(1)).toBeCloseTo(1, 9);
    expect(d(g, 0.00001)).toBeCloseTo(m0, 3);
    expect(Math.abs(d(g, 0.99999))).toBeLessThan(1e-3);
    for (let p = 0; p < 1; p += 0.01) expect(g(p + 0.01)).toBeGreaterThanOrEqual(g(p));
  });
});
