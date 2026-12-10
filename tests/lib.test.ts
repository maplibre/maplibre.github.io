import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { LayerSpecification, StyleSpecification } from 'maplibre-gl';
import { avatarSrc } from '@/lib/avatars';
import { BLACK_MARBLE, BLUE_MARBLE, gibsUrl } from '@/lib/gibs';
import { decorateStyle, layerGroup, withTerrain } from '@/lib/mapStyles';
import { example, newsCategoryHref, newsPostHref, links } from '@/content/links';
import { roleLines } from '@/components/heroes/ProductLineup';
import { platforms } from '@/content/platforms';
import { projects } from '@/content/projects';

const layer = (l: Partial<LayerSpecification> & { id: string; type: string }) => l as LayerSpecification;
const style = (): StyleSpecification => ({
  version: 8,
  sources: { omt: { type: 'vector', url: 'https://t.example/omt' } },
  layers: [
    layer({ id: 'background', type: 'background' }),
    layer({ id: 'water', type: 'fill', source: 'omt', 'source-layer': 'water' } as never),
    layer({ id: 'building', type: 'fill', source: 'omt', 'source-layer': 'building' } as never),
    layer({ id: 'place', type: 'symbol', source: 'omt', 'source-layer': 'place' } as never),
  ],
});

describe('avatarSrc', () => {
  it('asks GitHub for a retina-sharp avatar, capped at 460 px', () => {
    const u = new URL(avatarSrc('https://avatars.githubusercontent.com/u/1?v=4', 96));
    expect(u.searchParams.get('s')).toBe('192');
    expect(u.searchParams.get('v')).toBe('4');
    expect(new URL(avatarSrc('https://avatars.githubusercontent.com/u/1', 400)).searchParams.get('s')).toBe('460');
  });
  it('leaves other images and empty sources alone', () => {
    expect(avatarSrc('/people/a.jpg', 96)).toBe('/people/a.jpg');
    expect(avatarSrc('', 96)).toBe('');
  });
});

describe('gibsUrl', () => {
  it('fills z/x/y, keeping the GIBS row-before-column order', () => {
    expect(gibsUrl(BLUE_MARBLE, 3, 5, 2)).toMatch(/\/3\/2\/5\.jpeg$/);
    expect(gibsUrl(BLACK_MARBLE, 1, 0, 1)).toMatch(/\/1\/1\/0\.png$/);
  });
});

describe('map style helpers', () => {
  it('classifies layers by what they draw', () => {
    const [bg, water, building, place] = style().layers;
    expect(layerGroup(bg)).toBe('style');
    expect(layerGroup(water)).toBe('style');
    expect(layerGroup(building)).toBe('buildings');
    expect(layerGroup(place)).toBe('labels');
    expect(layerGroup(layer({ id: 'r', type: 'line', 'source-layer': 'transportation' } as never))).toBe('roads');
  });
  it('adds terrain with hillshade under buildings and labels, without touching the input', () => {
    const input = style();
    const out = withTerrain(input, 2);
    const ids = out.layers.map((l) => l.id);
    expect(ids.indexOf('hillshade')).toBe(ids.indexOf('building') - 1);
    expect(out.terrain).toEqual({ source: 'terrain', exaggeration: 2 });
    expect(input.layers.map((l) => l.id)).not.toContain('hillshade');
    expect(withTerrain(input, 1, false).layers).toHaveLength(input.layers.length);
  });
  it('decorates a style with globe, sky and terrain only when asked', () => {
    expect(decorateStyle(style())).toEqual(style());
    const d = decorateStyle(style(), { globe: true, sky: 'night', terrain: 2.5 });
    expect(d.projection).toEqual({ type: 'globe' });
    expect(d.sky).toBeTruthy();
    expect(d.terrain).toEqual({ source: 'ml-terrain', exaggeration: 2.5 });
    expect(decorateStyle(style(), { terrain: true }).terrain?.exaggeration).toBe(1.4);
  });
});

describe('links', () => {
  it('builds example and news URLs, passing absolute URLs through', () => {
    expect(example('add-3d-model')).toBe(`${links.gljsExamples}add-3d-model/`);
    expect(example('https://x.example/a')).toBe('https://x.example/a');
    expect(newsPostHref('2026-01-01-post')).toMatch(/\/2026-01-01-post\/$/);
    expect(newsCategoryHref('newsletter')).toMatch(/\/categories\/newsletter\/$/);
  });
});

describe('products lineup', () => {
  it('splits every role into two balanced, non-empty lines', () => {
    for (const p of projects) {
      if (!p.role) continue;
      const [a, b] = roleLines(p.role);
      expect(`${a} ${b}`.trim(), p.slug).toBe(p.role);
      if (p.role.includes(' ')) expect(b, p.slug).not.toBe('');
      expect(Math.abs(a.split(' ').length - b.split(' ').length), p.slug).toBeLessThanOrEqual(1);
    }
  });
  it('keeps platform names unique', () => {
    expect(new Set(platforms.map((p) => p.name)).size).toBe(platforms.length);
  });
});

describe('navigation', () => {
  it('takes its colours from the section under the bar, and keeps listening for changes', () => {
    const nav = readFileSync('src/components/site/Nav.tsx', 'utf8');
    expect(nav).toContain('data-theme={effectiveTheme}');
    expect(nav).toContain("attributeFilter: ['data-nav-theme']");
    expect(nav).toContain('mo.disconnect()');
  });
  it('keeps white items on a soft gradient over the home hero', () => {
    const css = readFileSync('src/styles/site.css', 'utf8');
    expect(css).toMatch(/html:has\(main > \.ml-hero\) \.ml-nav:not\(\[data-scrolled='true'\]\)/);
  });
});
