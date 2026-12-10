/**
 * `earth://{z}/{x}/{y}` — the globe's real-Earth tiles (Blue Marble by day, Black Marble lights by
 * night, for the Sun at page load), composed in a Web Worker (earth.worker.ts) and handed to
 * MapLibre as ImageBitmaps. The page's main thread only forwards requests.
 */
import type { MapLibre } from './maplibre';
import type { LngLat } from './sun';
import { BLACK_MARBLE, BLUE_MARBLE, gibsUrl } from './gibs';

let worker: Worker | null = null;
let nextId = 0;
const pending = new Map<number, { resolve: (b: ImageBitmap) => void; reject: (e: Error) => void }>();

function getWorker() {
  if (!worker) {
    worker = new Worker(new URL('./earth.worker.ts', import.meta.url), { type: 'module' });
    worker.onmessage = (e: MessageEvent<{ id: number; bitmap?: ImageBitmap; error?: string }>) => {
      const job = pending.get(e.data.id);
      if (!job) return e.data.bitmap?.close();
      pending.delete(e.data.id);
      if (e.data.bitmap) job.resolve(e.data.bitmap);
      else job.reject(new Error(e.data.error ?? 'earth tile failed'));
    };
  }
  return worker;
}

export const EARTH_TILES = ['earth://{z}/{x}/{y}'];

let registered = false;
/** Registers the earth:// protocol once per page, for the Sun at `sun`. */
export function registerEarth(ml: MapLibre, sun: LngLat) {
  if (registered) return;
  registered = true;
  ml.addProtocol('earth', (params) => {
    const m = /^earth:\/\/(\d+)\/(\d+)\/(\d+)/.exec(params.url);
    if (!m) return Promise.reject(new Error(`Bad earth URL ${params.url}`));
    const [, z, x, y] = m.map(Number);
    const id = ++nextId;
    return new Promise((resolve, reject) => {
      pending.set(id, { resolve: (bitmap) => resolve({ data: bitmap }), reject });
      getWorker().postMessage({ id, z, x, y, sun });
    });
  });
}

const warmed = new Set<string>();
/**
 * Fetches the imagery for zoom `z` ahead of time, at low priority, so the next globe move draws
 * from the tile cache (public/tile-sw.js keeps GIBS responses). `lng` and `span` limit it to the
 * part of the globe the camera is heading for (and `latMin`/`latMax` the band of rows); tiles are
 * fetched once per page.
 */
export function warmEarth(z: number, lng?: number, span = 200, latMin = -85, latMax = 85) {
  if (typeof window === 'undefined') return;
  const n = 2 ** z;
  for (let x = 0; x < n; x++) {
    const mid = ((x + 0.5) / n) * 360 - 180;
    if (lng != null && Math.abs(((mid - lng + 540) % 360) - 180) > span / 2) continue;
    for (let y = 0; y < n; y++) {
      const lat = (Math.atan(Math.sinh(Math.PI * (1 - (2 * (y + 0.5)) / n))) * 180) / Math.PI;
      if (lat < latMin || lat > latMax) continue;
      for (const tpl of [BLUE_MARBLE, BLACK_MARBLE]) {
        const u = gibsUrl(tpl, z, x, y);
        if (warmed.has(u)) continue;
        warmed.add(u);
        void fetch(u, { mode: 'cors', priority: 'low' } as RequestInit).catch(() => warmed.delete(u));
      }
    }
  }
}
