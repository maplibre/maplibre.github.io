// @vitest-environment jsdom
// The satellite imagery is EOX's 2016 Sentinel-2 cloudless layer (s2cloudless_3857), released under CC BY 4.0, so the
// site can be published as the official maplibre.org. EOX's layers from 2018 onwards are CC BY-NC-SA 4.0, non-commercial
// only. Licence and attribution are as EOX's WMTS capabilities give them for this layer
// (https://tiles.maps.eox.at/wmts/1.0.0/WMTSCapabilities.xml). The credit is in each map's (i) attribution control and in
// the page footnotes.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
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

  // The site's rule: no map opens its credits on its own. Every map's attribution is MapLibre's
  // compact control, folded to its (i) button at every width until the visitor opens it; the EOX credit is in that
  // control and in the page footnotes (above).
  describe('every map: the compact (i) attribution control, folded until the visitor opens it', () => {
    const tick = () => new Promise((r) => setTimeout(r, 0));
    const shown = (el: Element) => el.classList.contains('maplibregl-compact-show');
    // MapLibre's own AttributionControl (the test setup fakes the rest of MapLibre) on a map stub of the given width
    const real = async () => {
      const m = await vi.importActual<typeof import('maplibre-gl')>('maplibre-gl');
      return ((m as unknown as { default?: typeof m }).default ?? m).AttributionControl;
    };
    const stubMap = (width: number) => {
      const handlers = new Map<string, Set<(e?: unknown) => void>>();
      const map = {
        width,
        style: undefined as unknown,
        _getUIString: () => 'Toggle attribution',
        getCanvasContainer: () => ({ offsetWidth: map.width }),
        on: (t: string, f: (e?: unknown) => void) => handlers.set(t, (handlers.get(t) ?? new Set()).add(f)),
        off: (t: string, f: (e?: unknown) => void) => handlers.get(t)?.delete(f),
        fire: (t: string, e?: unknown) => handlers.get(t)?.forEach((f) => f(e)),
        // the credits arrive with the first source, after the control is in place
        credits: () => {
          map.style = {
            stylesheet: {},
            tileManagers: {
              sat: { used: true, getSource: () => ({ attribution: (SATELLITE_SOURCE as { attribution: string }).attribution }) },
            },
          };
          map.fire('sourcedata', { dataType: 'source', sourceDataType: 'metadata' });
        },
      };
      return map;
    };
    const mapRoot = () => {
      const root = document.createElement('div');
      root.innerHTML = '<div class="maplibregl-control-container"><div class="maplibregl-ctrl-bottom-right"></div></div>';
      return { root, corner: root.querySelector('.maplibregl-ctrl-bottom-right')! };
    };

    it.each([390, 768, 1024, 1440])('starts folded at %i px, and stays so as credits arrive and the map resizes', async (w) => {
      const AttributionControl = await real();
      const { foldAttribution } = await import('@/lib/maplibre');
      const { root, corner } = mapRoot();
      const map = stubMap(w);
      // as in a map's constructor: the control is added (MapLibre opens it as it turns compact), then the fold starts
      const ctrl = new AttributionControl({ compact: true });
      const el = ctrl.onAdd(map as never);
      corner.appendChild(el);
      expect(shown(el)).toBe(true);
      const stop = foldAttribution(root);
      expect(shown(el) || el.hasAttribute('open')).toBe(false);
      map.credits();
      expect(el.textContent).toContain(CREDIT);
      for (const width of [w, 600, 1200, w]) {
        map.width = width;
        map.fire('resize');
        await tick();
        expect(shown(el), `${width}px`).toBe(false);
      }
      // the visitor opens it with (i), and it stays open; MapLibre folds it on a drag
      el.querySelector('summary')!.click();
      await tick();
      expect(shown(el)).toBe(true);
      expect(el.textContent).toContain(CREDIT);
      map.fire('drag');
      await tick();
      expect(shown(el)).toBe(false);
      // a control added later (the Studio adds its own) starts folded too
      const late = new AttributionControl({ compact: true }).onAdd(stubMap(w) as never);
      corner.appendChild(late);
      await tick();
      expect(shown(late)).toBe(false);
      // once stopped (the map's remove), nothing is watched any more
      stop();
      const after = new AttributionControl({ compact: true }).onAdd(stubMap(w) as never);
      corner.appendChild(after);
      await tick();
      expect(shown(after)).toBe(true);
    });

    it('the shared map loader makes every attribution control compact, and folds it', async () => {
      const { loadMapLibre } = await import('@/lib/maplibre');
      const ml = await loadMapLibre();
      const opts = (o: Record<string, unknown>) =>
        (
          new ml.Map({ container: document.createElement('div'), ...o } as never) as unknown as {
            options: Record<string, unknown>;
          }
        ).options;
      expect(opts({ attributionControl: { compact: false } }).attributionControl).toEqual({ compact: true });
      expect(opts({ attributionControl: { customAttribution: 'x' } }).attributionControl).toEqual({
        customAttribution: 'x',
        compact: true,
      });
      expect(opts({ attributionControl: false }).attributionControl).toBe(false);
      // left out, MapLibre's own default (compact, with its credit) applies
      expect('attributionControl' in opts({})).toBe(false);
      // and the fold is on for the map's container
      const map = new ml.Map({ container: document.createElement('div') } as never);
      const el = document.createElement('details');
      el.className = 'maplibregl-ctrl maplibregl-ctrl-attrib';
      map.getContainer().appendChild(el);
      await tick();
      el.setAttribute('open', '');
      el.classList.add('maplibregl-compact', 'maplibregl-compact-show');
      await tick();
      expect(shown(el) || el.hasAttribute('open')).toBe(false);
    });

    it('only the shared loader loads MapLibre, so no map is made outside it', () => {
      const loaders = files('src').filter((f) => /import\(\s*'maplibre-gl'\s*\)/.test(read(f)));
      expect(loaders).toEqual(['src/lib/maplibre.ts']);
    });

    it('every map sets the compact control, or none (the off-screen capture map; the Studio adds its own)', () => {
      const settings = files('src')
        .filter((f) => /\.tsx?$/.test(f))
        .flatMap((f) => [...read(f).matchAll(/attributionControl: ([^,\n]+(?:\})?)/g)].map((m) => `${f}: ${m[1].trim()}`))
        // the code samples visitors copy (in template strings) are their own, not maps on this site
        .filter((s) => !/gallery\/pages\.ts|studio\/codegen\/|^src\/lib\/maplibre\.ts/.test(s));
      expect(settings.length).toBeGreaterThan(12);
      for (const s of settings)
        expect(s, s).toMatch(/: \{ compact: true \}$|^src\/components\/(exploded\/capture\.ts|studio\/useStudioMap\.ts): false$/);
      expect(settings.filter((s) => s.endsWith(': false'))).toHaveLength(2);
      // the Studio's own control takes the visitor's settings, compact by default
      expect(read('src/components/studio/config.ts')).toMatch(/attribution: \{ compact: true \}/);
    });

    it('nothing on the site opens a credit itself: no satellite step, demo or style rule does', () => {
      expect(read('src/components/product/LiveMaps.tsx')).not.toMatch(/compact: false/);
      const satellite = demos.find((d) => d.id === 'satellite')!;
      expect(satellite.setup).toBeUndefined();
      for (const f of files('src').filter((f) => /\.(tsx?|css)$/.test(f))) {
        const t = read(f);
        expect(t, f).not.toMatch(/classList\.add\(\s*'maplibregl-compact-show'/);
        expect(t, f).not.toMatch(/maplibregl-compact-show\s*\{/);
      }
    });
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
