'use client';

import { useEffect } from 'react';
import type { MLMap } from '@/lib/maplibre';
import { useReducedMotion } from '@/lib/hooks';

export type MapMotion = 'spin' | 'orbit' | 'none';

/**
 * Gentle ambient camera motion: `spin` rotates the globe, `orbit` circles the camera.
 * Pauses while the visitor holds the map, when `enabled` is false (e.g. offscreen),
 * and entirely under prefers-reduced-motion.
 */
export function useMapMotion(
  map: MLMap | null,
  mode: MapMotion,
  { enabled = true, speed = 1 }: { enabled?: boolean; speed?: number } = {},
) {
  const reduced = useReducedMotion();
  useEffect(() => {
    if (!map || mode === 'none' || reduced || !enabled) return;
    let raf = 0;
    let held = false;
    const down = () => (held = true);
    const up = () => (held = false);
    const events = [
      ['mousedown', down],
      ['touchstart', down],
      ['mouseup', up],
      ['touchend', up],
    ] as const;
    events.forEach(([e, fn]) => map.on(e, fn));
    const tick = () => {
      if (!held && !map.isMoving()) {
        if (mode === 'spin') {
          if (map.getZoom() < 4) {
            const c = map.getCenter();
            map.jumpTo({ center: [c.lng - 0.04 * speed, c.lat] });
          }
        } else map.setBearing(map.getBearing() + 0.06 * speed);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      events.forEach(([e, fn]) => map.off(e, fn));
    };
  }, [map, mode, reduced, enabled, speed]);
}
