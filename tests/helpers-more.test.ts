// Small helpers used by components: code highlighting (components/site/CodeBlock), GitHub counts
// (components/sections/Community), the Studio config (components/studio/config) and the exploded
// view's style capture (components/exploded/capture).
import { describe, expect, it } from 'vitest';
import type { LayerSpecification, StyleSpecification } from 'maplibre-gl';
import { highlight } from '@/components/site/CodeBlock';
import { fmt } from '@/components/sections/Community';
import { changedIn, frameOf, hostOf, INITIAL } from '@/components/studio/config';
import { captureStyle, visibleFor } from '@/components/exploded/capture';

describe('code highlighting', () => {
  it('escapes HTML so code can never inject markup', () => {
    const out = highlight('<script>alert(1)</script>', 'html');
    expect(out).not.toContain('<script>');
    expect(highlight('a < b && c', 'text')).toBe('a &lt; b &amp;&amp; c');
  });
  it('marks keywords, strings, numbers and comments', () => {
    const out = highlight("const zoom = 12; // city\nimport x from 'maplibre-gl';", 'ts');
    expect(out).toContain('<span class="ml-tok-k">const</span>');
    expect(out).toContain('<span class="ml-tok-n">12</span>');
    expect(out).toContain('<span class="ml-tok-c">// city</span>');
    expect(out).toContain('<span class="ml-tok-s">\'maplibre-gl\'</span>');
  });
  it('treats # as a comment only in shell-like languages', () => {
    expect(highlight('# install', 'bash')).toContain('tok-c');
    expect(highlight('color: #fff;', 'css')).not.toContain('tok-c');
  });
  it('tells JSON keys from JSON values', () => {
    const out = highlight('{ "version": 8, "name": "Liberty" }', 'json');
    expect(out).toContain('<span class="ml-tok-p">"version"</span>');
    expect(out).toContain('<span class="ml-tok-s">"Liberty"</span>');
  });
});

describe('GitHub counts', () => {
  it('shows small numbers as they are and thousands compactly', () => {
    expect(fmt(undefined)).toBe('—');
    expect(fmt(999)).toBe('999');
    expect(fmt(1000)).toBe('1.0k');
    expect(fmt(12345)).toBe('12.3k');
  });
});

describe('Studio config', () => {
  it('picks the device frame for each platform and form factor', () => {
    expect(frameOf('ios', 'phone')).toBe('iphone');
    expect(frameOf('ios', 'tablet')).toBe('ipad');
    expect(frameOf('android', 'phone')).toBe('android');
    expect(frameOf('android', 'tablet')).toBe('atablet');
    expect(frameOf('browser', 'tablet')).toBe('browser');
    expect(frameOf('embedded', 'phone')).toBe('embedded');
  });
  it('shows a style URL by its host, and anything else as typed', () => {
    expect(hostOf('https://tiles.openfreemap.org/styles/liberty')).toBe('tiles.openfreemap.org');
    expect(hostOf('my-style.json')).toBe('my-style.json');
  });
  it('flags a tab as changed only when one of its own settings differs from the start', () => {
    for (const t of ['init', 'interaction', 'controls', 'marker', 'more'] as const) expect(changedIn(INITIAL, t), t).toBe(false);
    const zoomed = { ...INITIAL, maxZoom: INITIAL.maxZoom - 1 };
    expect(changedIn(zoomed, 'init')).toBe(true);
    expect(changedIn(zoomed, 'controls')).toBe(false);
    expect(changedIn({ ...INITIAL, marker: { ...INITIAL.marker, on: true } }, 'marker')).toBe(true);
  });
});

describe('exploded view capture', () => {
  const style: StyleSpecification = {
    version: 8,
    sources: { openmaptiles: { type: 'vector', url: 'https://t.example/omt' } },
    layers: [
      { id: 'background', type: 'background' },
      { id: 'road', type: 'line', source: 'openmaptiles', 'source-layer': 'transportation' },
      { id: 'building', type: 'fill', source: 'openmaptiles', 'source-layer': 'building' },
      { id: 'building-3d', type: 'fill-extrusion', source: 'openmaptiles', 'source-layer': 'building' },
      { id: 'road_one_way', type: 'symbol', source: 'openmaptiles', 'source-layer': 'transportation' },
      { id: 'place', type: 'symbol', source: 'openmaptiles', 'source-layer': 'place' },
    ] as LayerSpecification[],
  };
  const cap = captureStyle(style);
  const byId = (id: string) => cap.layers.find((l) => l.id === id)!;

  it('flattens the map: no 3D buildings, terrain first, wireframe on top', () => {
    const ids = cap.layers.map((l) => l.id);
    expect(ids).not.toContain('building-3d');
    expect(ids[0]).toBe('cap-terrain-bg');
    expect(ids.indexOf('cap-hillshade')).toBeLessThan(ids.findIndex((i) => i.startsWith('cap-wire')));
    expect(Object.keys(cap.sources)).toEqual(expect.arrayContaining(['cap-dem', 'cap-hs']));
  });
  it('shows each layer of the stack in exactly its own slice', () => {
    expect(visibleFor('terrain', byId('cap-hillshade'))).toBe(true);
    expect(visibleFor('data', byId('cap-wire-points'))).toBe(true);
    expect(visibleFor('roads', byId('road'))).toBe(true);
    expect(visibleFor('buildings', byId('building'))).toBe(true);
    expect(visibleFor('labels', byId('place'))).toBe(true);
    expect(visibleFor('labels', byId('road_one_way'))).toBe(false); // arrows are not labels
    expect(visibleFor('style', byId('road'))).toBe(false);
  });
});
