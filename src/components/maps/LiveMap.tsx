'use client';

import { useEffect, useRef, type CSSProperties } from 'react';
import type { StyleSpecification } from 'maplibre-gl';
import { useInView, useMapLibre } from '@/lib/hooks';
import type { CameraView, MapLibre, MLMap } from '@/lib/maplibre';
import { decorateStyle, STYLE } from '@/lib/mapStyles';
import { MapFrame } from './MapFrame';
import { useMapMotion, type MapMotion } from './useMapMotion';

interface LiveMapProps {
  /** Accessible description of what the map shows. */
  label: string;
  camera: CameraView;
  style?: string | StyleSpecification;
  globe?: boolean;
  sky?: 'day' | 'night';
  terrain?: boolean | number;
  /** Extra style transform applied after globe/sky/terrain. */
  transform?: (style: StyleSpecification) => StyleSpecification;
  /** true: gestures (cooperative) + navigation control. false: a non-interactive visual. */
  interactive?: boolean;
  motion?: MapMotion;
  /** Defer creating the map until it is near the viewport. */
  lazy?: boolean;
  className?: string;
  frameStyle?: CSSProperties;
  /** Called once the map has loaded. May return a cleanup function. */
  onReady?: (map: MLMap, ml: MapLibre) => void | (() => void);
}

/**
 * The standard live MapLibre map: lazy creation, WebGL fallback, loading state, ambient motion
 * that pauses offscreen, and consistent defaults (cooperative gestures, compact attribution).
 */
export function LiveMap({
  label,
  camera,
  style = STYLE.liberty,
  globe,
  sky,
  terrain,
  transform,
  interactive = true,
  motion = 'none',
  lazy = true,
  className = '',
  frameStyle,
  onReady,
}: LiveMapProps) {
  const wrap = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLDivElement>(null);
  const near = useInView(wrap, { once: true, rootMargin: '400px' });
  const visible = useInView(wrap);
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  const { map, ml, status, load } = useMapLibre(
    ref,
    (lib, el) => {
      const m = new lib.Map({
        container: el,
        style,
        ...camera,
        interactive,
        cooperativeGestures: interactive,
        maxPitch: 80,
        attributionControl: { compact: true },
        transformStyle: (_p, s) => {
          const d = decorateStyle(s, { globe, sky, terrain });
          return transform ? transform(d) : d;
        },
      });
      if (interactive) m.addControl(new lib.NavigationControl({ visualizePitch: true }), 'top-right');
      return m;
    },
    lazy ? near : true,
    { park: true },
  );

  useEffect(() => {
    if (!map || !ml) return;
    return onReadyRef.current?.(map, ml) || undefined;
  }, [map, ml]);

  useMapMotion(map, motion, { enabled: visible });

  return (
    <div ref={wrap} className={`ml-live-map ${className}`.trim()}>
      <MapFrame ref={ref} status={status} className="ml-live-map__frame" label={label} style={frameStyle} load={load} />
    </div>
  );
}
