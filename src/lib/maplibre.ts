'use client';

import type * as ML from 'maplibre-gl';

export type MapLibre = typeof ML;
export type MLMap = ML.Map;

/** A camera position as the site's maps and demos declare it: where to look, and optionally the tilt and rotation. */
export type CameraView = { center: [number, number]; zoom: number; pitch?: number; bearing?: number };

let modPromise: Promise<MapLibre> | null = null;

/**
 * Tile caching defaults for every map on the site. MapLibre keeps decoded tiles in an in-memory
 * cache per source; keeping more zoom levels means a camera tour that revisits a place (or a
 * style switch that keeps the same source) redraws from memory instead of re-requesting tiles,
 * and the browser HTTP cache serves repeat requests across maps and pages.
 * (Pending requests are still cancelled during flights: letting them finish floods the shared
 * image-request queue with terrain tiles and starves other maps on the page.)
 */
const TILE_CACHE = {
  maxTileCacheZoomLevels: 12,
  refreshExpiredTiles: false,
} as const;

/**
 * Lazily loads MapLibre GL JS once per page. The worker is served from /public so that
 * MapLibre's `new URL(..., import.meta.url)` worker resolution works under any bundler.
 */
export function loadMapLibre(): Promise<MapLibre> {
  if (!modPromise) {
    modPromise = import('maplibre-gl').then((m) => {
      const ml = ((m as unknown as { default?: MapLibre }).default ?? m) as MapLibre;
      const base = import.meta.env.PUBLIC_BASE_PATH ?? '';
      ml.setWorkerUrl(new URL(`${base}/maplibre-gl-worker.mjs`, window.location.origin).href);
      // Every map created through this loader gets the shared tile-cache defaults, and its attribution is MapLibre's
      // compact control (the ⓘ button), folded until the visitor opens it, whatever width the map is.
      class CachedMap extends ml.Map {
        constructor(options: ML.MapOptions) {
          const a = options.attributionControl;
          // left out, it stays MapLibre's default (compact, with its own credit); false stays false
          super({ ...TILE_CACHE, ...options, ...(a && { attributionControl: { ...a, compact: true } }) });
          this.once('remove', foldAttribution(this.getContainer()));
        }
      }
      return { ...ml, Map: CachedMap } as MapLibre;
    });
  }
  return modPromise;
}

/**
 * Keeps every attribution control under `root` folded to its ⓘ button until the visitor opens it. MapLibre opens a
 * compact control itself the first time it turns compact (as its credits arrive, or when a control is added later,
 * as the Studio does), so each control is folded once at that moment; after that only the visitor's ⓘ click (and
 * MapLibre folding it on a drag) changes it. Returns the function that stops watching.
 */
export function foldAttribution(root: HTMLElement): () => void {
  const folded = new WeakSet<Element>();
  const fold = () =>
    root.querySelectorAll('.maplibregl-ctrl-attrib').forEach((el) => {
      // a control that leaves compact mode (one without compact: true, on a map widening past 640 px) folds again when
      // it turns compact once more
      if (!el.classList.contains('maplibregl-compact')) return void folded.delete(el);
      if (folded.has(el)) return;
      folded.add(el);
      el.classList.remove('maplibregl-compact-show');
      el.removeAttribute('open');
    });
  fold();
  const watch = new MutationObserver(fold);
  // only the controls' corner, so markers and popups changing their classes as the map moves never wake it
  watch.observe(root.querySelector('.maplibregl-control-container') ?? root, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ['class'],
  });
  return () => watch.disconnect();
}

let webglSupport: boolean | null = null;
export function supportsWebGL2(): boolean {
  if (webglSupport !== null) return webglSupport;
  try {
    const c = document.createElement('canvas');
    webglSupport = !!c.getContext('webgl2');
  } catch {
    webglSupport = false;
  }
  return webglSupport;
}

/** Resolves on the next `idle` event, with a timeout so slow networks never hang a sequence. */
export function waitForIdle(map: MLMap, timeout = 15000): Promise<void> {
  return new Promise((resolve) => {
    const t = window.setTimeout(done, timeout);
    function done() {
      window.clearTimeout(t);
      map.off('idle', done);
      resolve();
    }
    map.once('idle', done);
    map.triggerRepaint();
  });
}
