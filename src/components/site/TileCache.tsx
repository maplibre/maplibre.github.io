'use client';

import { useEffect } from 'react';

/**
 * Registers the map tile cache (public/tile-sw.js): a cache-first service worker for public map
 * assets only, so tiles the maps (and the hero's prefetch) have loaded are served from disk on the
 * next visit. Skipped where service workers are unavailable; failures are silent.
 */
export function TileCache() {
  useEffect(() => {
    if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
    const base = import.meta.env.PUBLIC_BASE_PATH ?? '';
    // Register once the page has settled, so it never competes with first paint.
    const register = () => navigator.serviceWorker.register(`${base}/tile-sw.js`, { scope: `${base}/` }).catch(() => {});
    if (document.readyState === 'complete') register();
    else window.addEventListener('load', register, { once: true });
  }, []);
  return null;
}
