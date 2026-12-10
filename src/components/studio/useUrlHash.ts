/**
 * The URL hash GL JS would write with `hash: true`, for the Studio's browser frame to show in its
 * address bar. Plain module (no 'use client'): it is bundled with the Studio island that calls it.
 */
import { useEffect, useState } from 'react';
import type { MLMap } from '@/lib/maplibre';

/**
 * The map's view as `#zoom/lat/lng[/bearing[/pitch]]`, formatted the way GL JS writes it (same
 * rounding), updated at most once a frame while the map moves. While `on` is false it stops updating
 * and keeps the last value.
 */
export function useUrlHash(map: MLMap | null, on: boolean) {
  const [hash, setHash] = useState('');
  useEffect(() => {
    if (!map || !on) return;
    let raf = 0;
    const write = () => {
      raf = 0;
      const z = Math.round(map.getZoom() * 100) / 100;
      const m = 10 ** Math.ceil((z * Math.LN2 + Math.log(512 / 360 / 0.5)) / Math.LN10);
      const ctr = map.getCenter();
      const b = Math.round(map.getBearing() * 10) / 10;
      const pt = Math.round(map.getPitch());
      let h = `#${z}/${Math.round(ctr.lat * m) / m}/${Math.round(ctr.lng * m) / m}`;
      if (b || pt) h += `/${b}`;
      if (pt) h += `/${pt}`;
      setHash(h);
    };
    const onMove = () => {
      if (!raf) raf = requestAnimationFrame(write);
    };
    write();
    map.on('move', onMove);
    return () => {
      map.off('move', onMove);
      cancelAnimationFrame(raf);
    };
  }, [map, on]);

  return hash;
}
