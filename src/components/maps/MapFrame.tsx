'use client';

import { forwardRef, type CSSProperties, type ReactNode } from 'react';
import type { MapStatus } from '@/lib/hooks';
import { links } from '@/content/links';
import { MapLoader } from './MapLoader';

interface Props {
  status: MapStatus;
  label: string;
  className?: string;
  style?: CSSProperties;
  children?: ReactNode;
  /** Shown instead of the map when WebGL 2 is unavailable. */
  fallback?: ReactNode;
  /** The map is up but re-loading (e.g. switching styles): shows the loader over it. */
  busy?: boolean | string;
  /** Set by useMapLibre while status is 'held': loads the map when the visitor asks for it. */
  load?: () => void;
  /** A decorative backdrop (the copy sits over it): hold silently, with no notice and no button. */
  decorative?: boolean;
}

/**
 * Accessible container for a live MapLibre map, with loading and no-WebGL fallbacks.
 * The map canvas itself is keyboard-focusable (arrow keys pan, +/- zoom).
 */
export const MapFrame = forwardRef<HTMLDivElement, Props>(function MapFrame(
  { status, label, className = '', style, children, fallback, busy, load, decorative },
  ref,
) {
  const failed = status === 'unsupported' || status === 'error';
  return (
    <div className={`ml-map-frame ${className}`} style={style} role="region" aria-label={label}>
      <div ref={ref} className="ml-map-frame__canvas" />
      {status === 'held' ? (
        decorative ? null : (
          <div className="ml-map-frame__status ml-map-frame__status--fallback" data-theme="dark">
            <div className="ml-map-frame__fallback-inner">
              <strong>Live map</strong>
              <span>Your browser is set to save data, so the map tiles have not been downloaded.</span>
              <button type="button" className="ml-btn ml-btn--sm" onClick={load}>
                Load the live map
              </button>
            </div>
          </div>
        )
      ) : failed ? (
        <div className="ml-map-frame__status ml-map-frame__status--fallback" data-theme="dark">
          {fallback ?? (
            <div className="ml-map-frame__fallback-inner">
              <strong>Interactive map unavailable</strong>
              <span>
                {status === 'unsupported'
                  ? 'This demo needs WebGL 2, which is not available in this browser or device.'
                  : 'The map could not be loaded. Check your connection and try again.'}
              </span>
              <a className="ml-link-arrow" href={links.gljsExamples}>
                Browse the GL JS examples
              </a>
            </div>
          )}
        </div>
      ) : (
        <>
          <div className="ml-map-frame__status" data-hidden={status === 'ready'} aria-hidden="true">
            <MapLoader />
          </div>
          {status === 'ready' && (
            <div className="ml-map-frame__busy" data-hidden={!busy} aria-hidden="true">
              <MapLoader size="sm" label={typeof busy === 'string' ? busy : 'Loading style'} />
            </div>
          )}
        </>
      )}
      {children}
    </div>
  );
});
