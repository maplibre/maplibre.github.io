// @vitest-environment jsdom
// Every gallery demo run against the fake MapLibre, as the gallery runs it: its style transform, its
// setup (sources, layers, controls, animations), each of its options, map events (clicks, hovers,
// moves) and its cleanup. Checks what a visitor sees: each demo links its official example, has a
// title and code, adds the layers it styles, offers working options and leaves nothing running.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { demos } from '@/components/demos/gallery/demos';
import maplibre, { FakeMap, created } from './fakes/maplibre';
import type { MapLibre, MLMap } from '@/lib/maplibre';
import type { StyleSpecification } from 'maplibre-gl';

const ml = maplibre as unknown as MapLibre;
const settle = (ms = 30) => new Promise((r) => setTimeout(r, ms));

afterEach(() => {
  vi.useRealTimers();
  created.length = 0;
});

describe('gallery demos', () => {
  it('every demo links its official example and has a title, a blurb and code', () => {
    expect(demos.length).toBeGreaterThanOrEqual(10);
    for (const d of demos) {
      expect(d.title, d.id).toMatch(/\S/);
      expect(d.blurb, d.id).toMatch(/\S/);
      expect(d.code, d.id).toMatch(/maplibregl|new Map|map\./);
      // an official GL JS example (its slug) or the plugin's own page
      expect(d.example, d.id).toMatch(/^([a-z0-9-]+|https:\/\/maplibre\.org\/\S+)$/);
      expect(d.exampleLabel, d.id).toMatch(/\S/);
      expect(d.camera.zoom, d.id).toBeGreaterThanOrEqual(0);
    }
  });

  for (const d of demos) {
    it(`${d.id}: style, setup, options, events, cleanup`, async () => {
      const container = document.createElement('div');
      document.body.appendChild(container);
      const base = {
        version: 8,
        sources: { openmaptiles: { type: 'vector', url: 'x' } },
        layers: [
          { id: 'background', type: 'background' },
          { id: 'place', type: 'symbol', source: 'openmaptiles' },
        ],
      } as unknown as StyleSpecification;
      const style = d.transform ? d.transform(typeof d.style === 'object' ? d.style : base) : d.style;
      expect(style, d.id).toBeTruthy();
      const map = new FakeMap({
        container,
        style: typeof style === 'object' ? style : undefined,
        center: d.camera.center,
        zoom: d.camera.zoom,
      }) as unknown as MLMap & FakeMap;
      await settle(5);
      const status: string[] = [];
      const rt = d.setup?.({ map, ml, reduced: false, setStatus: (t) => status.push(t) }) ?? undefined;
      await settle(40);
      // Map events the demos listen to: clicks, hovers, moves, loads, data
      const feature = {
        type: 'Feature',
        id: 1,
        properties: { mag: 4, name: 'x', cluster_id: 1, point_count: 3, title: 't' },
        geometry: { type: 'Point', coordinates: [0, 0] },
        layer: { id: 'l' },
        source: 's',
      };
      for (const type of [
        'click',
        'mousemove',
        'mouseenter',
        'mouseleave',
        'move',
        'moveend',
        'zoom',
        'zoomend',
        'data',
        'sourcedata',
        'idle',
        'render',
        'styledata',
        'load',
        'contextmenu',
        'dblclick',
      ]) {
        map.fire(type, {
          lngLat: { lng: 1, lat: 1, wrap: () => ({ lng: 1, lat: 1 }) },
          point: { x: 10, y: 10 },
          features: [feature],
          originalEvent: new MouseEvent(type),
          sourceId: 'x',
          isSourceLoaded: true,
        });
      }
      await settle(40);
      // Every option the demo offers runs without throwing
      const options = [...(d.options ?? []), ...(rt?.options ?? [])];
      for (const o of options) {
        expect(o.label, d.id).toMatch(/\S/);
        o.run(map);
      }
      await settle(40);
      // The layers a demo adds are well-formed
      for (const l of map.layers as { id?: string; type?: string }[]) {
        expect(l.id, d.id).toBeTruthy();
        expect(l.type, d.id).toMatch(
          /^(background|fill|line|symbol|circle|heatmap|fill-extrusion|raster|hillshade|color-relief|sky|custom|model)$/,
        );
      }
      rt?.cleanup?.();
      map.remove();
      container.remove();
    });
  }

  it('demos honour reduced motion (no animation loop keeps running after cleanup)', async () => {
    for (const d of demos) {
      const map = new FakeMap({ container: document.createElement('div') }) as unknown as MLMap & FakeMap;
      await settle(2);
      const rt = d.setup?.({ map, ml, reduced: true, setStatus: () => {} });
      rt?.cleanup?.();
      const before = map.calls.length;
      await settle(60);
      // after cleanup, nothing keeps moving the camera or updating data
      const after = map.calls.slice(before).filter((c) => /flyTo|easeTo|jumpTo|setData|rotateTo/.test(c.name));
      expect(after, d.id).toEqual([]);
      map.remove();
    }
  });
});
