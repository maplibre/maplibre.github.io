// @vitest-environment jsdom
// The satellite imagery is EOX's 2016 Sentinel-2 cloudless layer (s2cloudless_3857), released under CC BY 4.0, so the
// site can be published as the official maplibre.org. EOX's layers from 2018 onwards are CC BY-NC-SA 4.0, non-commercial
// only. Licence and attribution are as EOX's WMTS capabilities give them for this layer
// (https://tiles.maps.eox.at/wmts/1.0.0/WMTSCapabilities.xml), and the credit is visible wherever the imagery is shown.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { SATELLITE_SOURCE } from '@/lib/mapStyles';
import { demos } from '@/components/demos/gallery/demos';

const TILES = 'https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg';
const CREDIT = 'by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016)';
const CC_BY = 'https://creativecommons.org/licenses/by/4.0/';
const read = (p: string) => readFileSync(p, 'utf8');
const files = (dir: string): string[] =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? files(p) : /\.(ts|tsx|mjs|js|json|css|astro|md)$/.test(n) ? [p] : [];
  });

describe('satellite imagery: EOX Sentinel-2 cloudless 2016, CC BY 4.0', () => {
  it('the live maps load the 2016 layer and credit it as EOX asks', () => {
    expect(SATELLITE_SOURCE).toMatchObject({ type: 'raster', tiles: [TILES], tileSize: 256, maxzoom: 14 });
    const a = (SATELLITE_SOURCE as { attribution: string }).attribution;
    expect(a).toContain(
      'EOxCloudless <a href="https://cloudless.eox.at" target="_blank" rel="noopener">https://cloudless.eox.at</a>',
    );
    expect(a).toContain(CREDIT);
    expect(a).toContain(`<a href="${CC_BY}" target="_blank" rel="noopener">CC BY 4.0</a>`);
    expect(a).not.toMatch(/BY-NC|commercial/i);
  });

  it('the gallery code samples visitors copy use the same layer and credit', () => {
    for (const f of ['src/components/demos/gallery/demos.ts', 'src/components/demos/gallery/pages.ts']) {
      const src = read(f);
      expect(src, f).toContain(`tiles: ['${TILES}']`);
      expect(src, f).toContain('EOxCloudless <a href="https://cloudless.eox.at">https://cloudless.eox.at</a> ' + CREDIT);
      expect(src, f).toContain(`<a href="${CC_BY}">CC BY 4.0</a>`);
    }
  });

  it('both footnote credits link EOX and the CC BY 4.0 licence, and say nothing of a non-commercial licence', () => {
    const notes = read('src/content/footnotes.tsx');
    expect(
      notes.match(
        /EOxCloudless(?:\s|\{' '\})+<SmartLink href="https:\/\/cloudless\.eox\.at">cloudless\.eox\.at<\/SmartLink>\s+by EOX IT Services\s+GmbH/g,
      ),
    ).toHaveLength(2);
    expect(notes.match(/Copernicus\s+Sentinel data 2016/g)).toHaveLength(2);
    expect(
      notes.match(/<SmartLink href="https:\/\/creativecommons\.org\/licenses\/by\/4\.0\/">CC BY 4\.0<\/SmartLink>/g),
    ).toHaveLength(2);
    expect(notes).not.toMatch(/BY-NC|non-?commercial|s2maps\.eu/i);
  });

  it('a story map with a satellite step credits the imagery on the map itself, not only in the footnotes', () => {
    expect(read('src/components/product/LiveMaps.tsx')).toMatch(
      /attributionControl: satSteps\.length \? \{ compact: false \} : false,/,
    );
  });

  it('the gallery keeps the credits open while the satellite demo shows the imagery, drags and resizes included', () => {
    const satellite = demos.find((d) => d.id === 'satellite')!;
    const el = document.createElement('div');
    el.innerHTML = '<details class="maplibregl-ctrl maplibregl-ctrl-attrib maplibregl-compact"></details>';
    const attrib = el.querySelector('.maplibregl-ctrl-attrib')!;
    let width = 960;
    Object.defineProperty(el, 'offsetWidth', { get: () => width });
    const handlers = new Map<string, Set<() => void>>();
    const map = {
      getContainer: () => el,
      on: (t: string, f: () => void) => handlers.set(t, (handlers.get(t) ?? new Set()).add(f)),
      off: (t: string, f: () => void) => handlers.get(t)?.delete(f),
      fire: (t: string) => handlers.get(t)?.forEach((f) => f()),
    };
    const shown = () => attrib.classList.contains('maplibregl-compact-show') && attrib.hasAttribute('open');
    const rt = satellite.setup!({ map, ml: {}, reduced: false, setStatus: () => {} } as never);
    expect(shown()).toBe(true);
    // MapLibre folds a compact control on drag; the demo opens it again when the drag ends
    attrib.classList.remove('maplibregl-compact-show');
    map.fire('dragend');
    expect(shown()).toBe(true);
    // a map at or under MapLibre's compact breakpoint keeps the credits button, and opens again when it widens
    width = 600;
    map.fire('resize');
    expect(attrib.classList.contains('maplibregl-compact-show')).toBe(false);
    width = 900;
    map.fire('resize');
    expect(shown()).toBe(true);
    rt?.cleanup?.();
    expect(attrib.classList.contains('maplibregl-compact-show')).toBe(false);
    expect([...handlers.values()].every((s) => s.size === 0)).toBe(true);
  });

  it('no source, script, test or doc (archived history aside) uses a non-commercial EOX layer or the old s2maps.eu credit', () => {
    const docs = readdirSync('docs')
      .filter((n) => n !== 'history')
      .map((n) => join('docs', n));
    const offenders = ['src', 'scripts', 'tests', ...docs]
      .flatMap((p) => (statSync(p).isDirectory() ? files(p) : [p]))
      .concat(['README.md', 'DEVELOPMENT.md', 'DEPLOYMENT.md'])
      .filter((f) => !f.endsWith('imagery-licence.test.ts'))
      .filter((f) => /s2cloudless-20\d\d|s2maps\.eu/.test(read(f)));
    expect(offenders).toEqual([]);
  });
});
