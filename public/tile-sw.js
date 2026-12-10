/*
 * Map tile cache for maplibre.org's live maps.
 *
 * Cache-first for public map assets only — vector tiles, styles, fonts and sprites from
 * OpenFreeMap, NASA GIBS imagery for the globe, terrain tiles from the AWS Open Data terrain bucket, and the site's own city-lights
 * data. Everything else (pages, scripts, APIs) passes straight through untouched. Repeat visits and
 * tour stops draw from disk; the hero's background prefetch fills this cache ahead of the camera.
 */
const CACHE = 'ml-tiles-v2';
/** Upper bound on cached responses; the oldest are dropped first. */
const MAX_ENTRIES = 2500;

const CACHEABLE = [
  (u) => u.hostname === 'tiles.openfreemap.org',
  // NASA GIBS (Blue Marble, Black Marble) sends no-store; keeping it here makes repeat visits instant.
  (u) => u.hostname === 'gibs.earthdata.nasa.gov' && u.pathname.startsWith('/wmts/epsg3857/best/'),
  (u) => u.hostname === 's3.amazonaws.com' && u.pathname.startsWith('/elevation-tiles-prod/'),
  (u) => u.origin === self.location.origin && u.pathname.endsWith('/data/city-lights.geojson'),
];

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // Drop caches from older versions of this worker.
      for (const key of await caches.keys()) if (key.startsWith('ml-tiles-') && key !== CACHE) await caches.delete(key);
      await self.clients.claim();
    })(),
  );
});

let puts = 0;
async function trim(cache) {
  const keys = await cache.keys();
  for (let i = 0; i < keys.length - MAX_ENTRIES; i++) await cache.delete(keys[i]);
}

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;
  let url;
  try {
    url = new URL(req.url);
  } catch {
    return;
  }
  if (!CACHEABLE.some((test) => test(url))) return;
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE);
      const hit = await cache.match(req, { ignoreVary: true });
      if (hit) return hit;
      const res = await fetch(req);
      // Only keep complete, successful responses (CORS or same-origin; never opaque errors).
      if (res.ok && (res.type === 'cors' || res.type === 'basic')) {
        const copy = res.clone();
        event.waitUntil(
          cache.put(req, copy).then(() => {
            if (++puts % 100 === 0) return trim(cache);
          }),
        );
      }
      return res;
    })(),
  );
});
