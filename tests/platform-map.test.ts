// The platform previews' map: the small area it may move in, Recenter, and the
// in-car night look (on, then fully undone when leaving the Car tab).
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';

const read = (f: string) => readFileSync(f, 'utf8');
import { nightLook, routeBounds } from '@/components/sections/platformMap';
import { MUNICH_ROUTE } from '@/content/munich-route';

function fakeMap() {
  const layers = [
    { id: 'background', type: 'background', paint: { 'background-color': '#f8f4f0' } },
    { id: 'water', type: 'fill', 'source-layer': 'water', paint: { 'fill-color': '#a0c8f0' } },
    { id: 'park', type: 'fill', 'source-layer': 'park', paint: { 'fill-color': '#d8e8c8' } },
    { id: 'highway-primary', type: 'line', 'source-layer': 'transportation', paint: { 'line-color': '#fea' } },
    { id: 'highway-minor', type: 'line', 'source-layer': 'transportation', paint: { 'line-color': '#fff' } },
    {
      id: 'building-3d',
      type: 'fill-extrusion',
      'source-layer': 'building',
      paint: { 'fill-extrusion-color': '#ddd', 'fill-extrusion-opacity': 0.6 },
    },
    {
      id: 'poi_r1',
      type: 'symbol',
      'source-layer': 'poi',
      layout: { 'text-field': '{name}', 'icon-image': 'x' },
      paint: { 'text-color': '#666', 'text-halo-color': '#fff', 'icon-opacity': 1 },
    },
    {
      id: 'poi_transit',
      type: 'symbol',
      'source-layer': 'poi',
      layout: { 'text-field': '{name}' },
      paint: { 'text-color': '#4898ff', 'text-halo-color': '#fff' },
    },
    {
      id: 'highway-name-minor',
      type: 'symbol',
      'source-layer': 'transportation_name',
      layout: { 'text-field': '{name}' },
      paint: { 'text-color': '#765', 'text-halo-color': '#fff' },
    },
    { id: 'plat-route', type: 'line', paint: { 'line-color': '#4f8ff7' } },
  ] as { id: string; type: string; 'source-layer'?: string; paint: Record<string, unknown>; layout?: Record<string, unknown> }[];
  const find = (id: string) => layers.find((l) => l.id === id)!;
  return {
    layers,
    getStyle: () => ({ layers }),
    getLayer: (id: string) => find(id),
    getPaintProperty: (id: string, p: string) => find(id).paint[p],
    setPaintProperty: (id: string, p: string, v: unknown) => void (find(id).paint[p] = v),
    getLayoutProperty: (id: string, p: string) => find(id).layout?.[p],
    setLayoutProperty: (id: string, p: string, v: unknown) => void ((find(id).layout ??= {})[p] = v),
  };
}

describe('platform preview map', () => {
  it('may move only in a small box around the route', () => {
    const [[w, s], [e, n]] = routeBounds();
    for (const [x, y] of MUNICH_ROUTE) expect(x > w && x < e && y > s && y < n).toBe(true);
    expect(e - w).toBeLessThan(0.05); // about 1.5 km across, not the whole city
    expect(n - s).toBeLessThan(0.03);
  });

  it('the night look darkens the map but not the route, and undoing it restores every colour', () => {
    const m = fakeMap();
    const before = JSON.stringify(m.layers.map((l) => l.paint));
    const undo = nightLook(m as never);
    const lum = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).reduce((a, b) => a + b) / 3;
    expect(lum(m.getPaintProperty('background', 'background-color') as string)).toBeLessThan(30);
    expect(lum(m.getPaintProperty('building-3d', 'fill-extrusion-color') as string)).toBeLessThan(50);
    expect(lum(m.getPaintProperty('highway-primary', 'line-color') as string)).toBeGreaterThan(
      lum(m.getPaintProperty('highway-minor', 'line-color') as string),
    );
    expect(m.getPaintProperty('plat-route', 'line-color')).toBe('#4f8ff7');
    expect(m.getPaintProperty('poi_r1', 'icon-opacity')).toBe(0.7);
    nightLook(m as never, undo);
    expect(JSON.stringify(m.layers.map((l) => l.paint))).toBe(before);
  });

  it('the car tab turns the night look on; a black icon-only Recenter shows once the map is moved; the map is bounded', () => {
    const src = read('src/components/sections/Platforms.tsx');
    expect(src).toMatch(/const night = p\.device === 'dashboard';/);
    expect(src).toMatch(/maxBounds: routeBounds\(\)/);
    expect(src).toMatch(/if \(e\.originalEvent\) setMoved\(true\)/);
    // Recenter is an icon button with its name in aria-label; there is no layers panel
    expect(src).toMatch(/\{moved && \(\s*<button[^>]*ml-plat__recenter[^>]*aria-label="Recenter"/);
    expect(src).not.toMatch(/plat-layers|Layers<\/button>|>\s*Recenter\s*</);
    expect(read('src/styles/home.css')).toMatch(/\.ml-plat__recenter \{[^}]*background: var\(--ml-ink\);/);
  });
});
