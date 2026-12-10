'use client';

import { onTabKeys, tabProps } from '@/lib/tabs';
import { useEffect, useRef, useState } from 'react';
import { platforms } from '@/content/platforms';
import { maintainerLabel } from '@/content/projects';
import { useInView, useMapLibre } from '@/lib/hooks';
import { STYLE } from '@/lib/mapStyles';
import { MapFrame } from '@/components/maps/MapFrame';
import { CodeBlock } from '@/components/site/CodeBlock';
import { RepoLine } from '@/components/ui';
import { FootnoteRef } from '@/components/footnotes';
import { MUNICH_PUCK_BEARING, MUNICH_PUCK_INDEX, MUNICH_ROUTE } from '@/content/munich-route';
import { nightLook, routeBounds } from './platformMap';

/**
 * Every platform shows the same view of central Munich, so switching tabs only changes the device:
 * a car on Thomas-Wimmer-Ring, heading for the turn onto Maximilianstraße, with the route ahead.
 */
const VIEW = { center: [11.5843, 48.1366] as [number, number], zoom: 15.7, pitch: 62, bearing: MUNICH_PUCK_BEARING };

export function Platforms({ compact = false, initial }: { compact?: boolean; initial?: string }) {
  const wrap = useRef<HTMLDivElement>(null);
  const container = useRef<HTMLDivElement>(null);
  const near = useInView(wrap, { rootMargin: '400px', once: true });
  const [active, setActive] = useState(
    Math.max(
      0,
      platforms.findIndex((x) => x.id === initial),
    ),
  );
  const p = platforms[active];
  const [moved, setMoved] = useState(false);

  const { map, ml, status, load } = useMapLibre(
    container,
    (ml, el) =>
      new ml.Map({
        container: el,
        style: STYLE.liberty,
        ...VIEW,
        cooperativeGestures: true,
        attributionControl: { compact: true },
        maxPitch: 75,
        // a small area around the route: the preview never wanders off central Munich
        maxBounds: routeBounds(),
        minZoom: 14,
      }),
    near,
    { park: true },
  );

  // The route (driven part faded, the rest in blue) under the labels, and the car's location puck
  useEffect(() => {
    if (!map || !ml) return;
    const line = (coordinates: [number, number][]) => ({
      type: 'Feature' as const,
      properties: {},
      geometry: { type: 'LineString' as const, coordinates },
    });
    const add = () => {
      if (map.getSource('plat-route')) return;
      const before = map.getStyle().layers.find((l) => l.type === 'symbol')?.id;
      map.addSource('plat-route', { type: 'geojson', data: line(MUNICH_ROUTE.slice(MUNICH_PUCK_INDEX)) });
      map.addSource('plat-route-done', { type: 'geojson', data: line(MUNICH_ROUTE.slice(0, MUNICH_PUCK_INDEX + 1)) });
      const round = { 'line-cap': 'round', 'line-join': 'round' } as const;
      map.addLayer(
        {
          id: 'plat-route-done',
          type: 'line',
          source: 'plat-route-done',
          layout: round,
          paint: { 'line-color': '#8a93a3', 'line-width': 8, 'line-opacity': 0.55 },
        },
        before,
      );
      map.addLayer(
        {
          id: 'plat-route-casing',
          type: 'line',
          source: 'plat-route',
          layout: round,
          paint: { 'line-color': '#1d4fa8', 'line-width': 12 },
        },
        before,
      );
      map.addLayer(
        {
          id: 'plat-route',
          type: 'line',
          source: 'plat-route',
          layout: round,
          paint: { 'line-color': '#4f8ff7', 'line-width': 8 },
        },
        before,
      );
    };
    if (map.isStyleLoaded()) add();
    else map.once('load', add);
    // The puck lies flat on the map and points along the road
    const el = document.createElement('div');
    el.className = 'ml-plat__puck';
    el.setAttribute('aria-hidden', 'true');
    const puck = new ml.Marker({ element: el, rotation: MUNICH_PUCK_BEARING, rotationAlignment: 'map', pitchAlignment: 'map' })
      .setLngLat(MUNICH_ROUTE[MUNICH_PUCK_INDEX])
      .addTo(map);
    return () => {
      puck.remove();
      map.off('load', add);
    };
  }, [map, ml]);

  // Moving the map away from the drive shows Recenter
  useEffect(() => {
    if (!map) return;
    const start = (e: { originalEvent?: unknown }) => {
      if (e.originalEvent) setMoved(true);
    };
    map.on('movestart', start);
    return () => {
      map.off('movestart', start);
    };
  }, [map]);

  // In the car, the map takes the in-car night look: dark and quiet, so the route stands out
  const night = p.device === 'dashboard';
  useEffect(() => {
    if (!map || !night) return;
    let undo: ReturnType<typeof nightLook>;
    const on = () => (undo = nightLook(map));
    if (map.isStyleLoaded()) on();
    else map.once('load', on);
    return () => {
      map.off('load', on);
      if (undo && map.getStyle()) nightLook(map, undo);
    };
  }, [map, night]);

  const recenter = () => {
    map?.easeTo({ ...VIEW, duration: 900 });
    setMoved(false);
  };

  // The device frame changes size; the map just fills it, without moving.
  useEffect(() => {
    map?.resize();
  }, [map, p]);

  return (
    <div ref={wrap} className="ml-plat">
      <div className="ml-segmented ml-plat__tabs" role="tablist" aria-label="Platforms">
        {platforms.map((pl, i) => (
          <button
            key={pl.id}
            type="button"
            {...tabProps('platform-tab', i, active, 'platform-panel')}
            onClick={() => setActive(i)}
            onKeyDown={(e) => onTabKeys(e, i, platforms.length, setActive, 'platform-tab')}
          >
            {pl.name}
          </button>
        ))}
      </div>

      <div className="ml-plat__body">
        {/* Fixed-size stage: switching platforms swaps the frame inside it, nothing around it moves */}
        <div className="ml-plat__stage ml-fx-rise">
          <div className={`ml-plat__device ml-plat__device--${p.device}`}>
            {/* Hardware buttons sit outside the screen, on the frame's edges */}
            {(p.device === 'iphone' || p.device === 'android') && (
              <span className="ml-plat__buttons" aria-hidden>
                <i />
                <i />
                <i />
              </span>
            )}
            <div className="ml-plat__screen">
              <MapFrame
                ref={container}
                status={status}
                load={load}
                className="ml-plat__map"
                label={`Live map preview inside a ${p.name} device frame`}
              />
              {/* Recenter, once the map is moved away from the drive */}
              <div className={`ml-plat__ctrls ml-plat__ctrls--${p.device}`}>
                {moved && (
                  <button
                    type="button"
                    className="ml-plat__ctrl ml-plat__recenter"
                    onClick={recenter}
                    aria-label="Recenter"
                    title="Recenter"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      width="18"
                      height="18"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden
                    >
                      <path d="M12 3l7 18-7-4-7 4z" />
                    </svg>
                  </button>
                )}
              </div>
              {p.device === 'iphone' && (
                <>
                  <span className="ml-plat__island" aria-hidden />
                  <div className="ml-plat__status ml-plat__status--ios" aria-hidden>
                    <span>9:41</span>
                    <span className="ml-plat__sicons">
                      <i className="ml-plat__signal" />
                      <i className="ml-plat__wifi" />
                      <i className="ml-plat__battery" />
                    </span>
                  </div>
                  <span className="ml-plat__homebar" aria-hidden />
                </>
              )}
              {p.device === 'android' && (
                <>
                  <span className="ml-plat__punch" aria-hidden />
                  <div className="ml-plat__status ml-plat__status--android" aria-hidden>
                    <span>12:30</span>
                    <span className="ml-plat__sicons">
                      <i className="ml-plat__wifi" />
                      <i className="ml-plat__signal" />
                      <i className="ml-plat__battery ml-plat__battery--android" />
                    </span>
                  </div>
                  <span className="ml-plat__navbar" aria-hidden />
                </>
              )}
              {p.device === 'atablet' && (
                <>
                  <span className="ml-plat__punch ml-plat__punch--tablet" aria-hidden />
                  <div className="ml-plat__status ml-plat__status--android" aria-hidden>
                    <span>12:30</span>
                    <span className="ml-plat__sicons">
                      <i className="ml-plat__wifi" />
                      <i className="ml-plat__battery ml-plat__battery--android" />
                    </span>
                  </div>
                  <span className="ml-plat__navbar" aria-hidden />
                </>
              )}
              {p.device === 'tablet' && (
                <>
                  <div className="ml-plat__status ml-plat__status--tablet" aria-hidden>
                    <span>9:41 Tue 4 Nov</span>
                    <span className="ml-plat__sicons">
                      <i className="ml-plat__wifi" />
                      <i className="ml-plat__battery" />
                    </span>
                  </div>
                  <span className="ml-plat__homebar ml-plat__homebar--tablet" aria-hidden />
                </>
              )}
              {p.device === 'dashboard' && <CarUi />}
            </div>
            {p.device === 'laptop' && <div className="ml-plat__base" aria-hidden />}
            {p.device === 'tablet' && <span className="ml-plat__tcam" aria-hidden />}
          </div>
        </div>

        <div id="platform-panel" role="tabpanel" aria-labelledby={`platform-tab-${active}`} className="ml-plat__info">
          <div className="ml-plat__meta">
            <span className={`ml-tag ml-tag--${p.maintainer}`}>{maintainerLabel[p.maintainer]}</span>
            <span className="ml-tag">{p.engine}</span>
          </div>
          <h3 className="ml-h3">
            {p.name}
            <FootnoteRef k="platform-preview" />
          </h3>
          <div className="ml-plat__install">
            <CodeBlock code={p.install.code} lang={p.install.lang} title="Install" />
            {/* What the command leaves you with, as a terminal would answer */}
            <p className="ml-plat__result">
              <span aria-hidden>✓</span> {p.install.result}
            </p>
          </div>
          {!compact && <CodeBlock code={p.code.code} lang={p.code.lang} title={p.code.file} maxHeight={260} />}
          <RepoLine
            key={p.id}
            repo={p.repo}
            links={[{ label: p.docs.label, href: p.docs.href }]}
            stats={['stars', 'release', 'issues']}
            releasePrefix={p.id === 'ios' ? 'ios-v' : p.id === 'android' ? 'android-v' : undefined}
          />
        </div>
      </div>
    </div>
  );
}

/**
 * A generic car centre console around the live map, as an in-car navigation app built on MapLibre
 * Native might look. Decorative only, and not based on any manufacturer's design.
 */
function CarUi() {
  const icon = (d: string) => (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={d} />
    </svg>
  );
  const seat = icon('M8 4v9a3 3 0 0 0 3 3h5M8 13h8l2 7M11 9h3');
  return (
    <div className="ml-car" aria-hidden>
      <div className="ml-car__panel">
        <div className="ml-car__gear">
          <span>P</span>
          <span>R</span>
          <span>N</span>
          <b>D</b>
        </div>
        <div className="ml-car__drive">
          <div className="ml-car__speed">
            <strong>48</strong>
            <span>km/h</span>
          </div>
          <span className="ml-car__limit">50</span>
        </div>
        {/* The car from above, in its lane */}
        <svg className="ml-car__top" viewBox="0 0 120 120">
          <path d="M30 0 L22 120 M90 0 L98 120" stroke="rgba(255,255,255,.18)" strokeWidth="2" strokeDasharray="10 9" />
          <rect x="44" y="30" width="32" height="62" rx="12" fill="#e5e5ea" />
          <rect x="48" y="44" width="24" height="14" rx="4" fill="#3a3d45" />
          <rect x="49" y="72" width="22" height="10" rx="3" fill="#3a3d45" />
          <path d="M60 18 l-5 8 h10 Z" fill="#34c759" />
        </svg>
        <div className="ml-car__range">
          <i style={{ width: '72%' }} />
          <span>312 km</span>
        </div>
        <div className="ml-car__media">
          <span className="ml-car__cover" />
          <span className="ml-car__track">
            <b>Radio Bayern 3</b>
            <small>Morning show</small>
          </span>
          {icon('M8 5v14l11-7Z')}
        </div>
      </div>
      <div className="ml-car__turn">
        <span className="ml-car__arrow">↱</span>
        <span>
          <strong>300 m</strong>
          <small>Maximilianstraße</small>
        </span>
      </div>
      <div className="ml-car__eta">
        <strong>12:19</strong>
        <span>arrival</span>
        <i />
        <strong>15 min</strong>
        <i />
        <strong>8.2 km</strong>
      </div>
      <div className="ml-car__status">
        <span>12:04</span>
        <span>18°C</span>
        <span className="ml-car__lte">LTE</span>
      </div>
      <div className="ml-car__dock">
        {icon('M5 17h14M6 17l1.5-5h9L18 17M7 17v2M17 17v2M8.5 12l1-3h5l1 3')}
        {seat}
        <span className="ml-car__temp">
          <em>‹</em>21.5°<em>›</em>
        </span>
        {icon('M12 12a3 3 0 1 0 0-.01M12 9V4M14.6 13.5l4.3 2.5M9.4 13.5 5.1 16')}
        {icon('M4 16c2-2 4-2 6 0s4 2 6 0 4-2 4-2M6 8l2 4M12 6v6M18 8l-2 4')}
        <span className="ml-car__temp">
          <em>‹</em>21.0°<em>›</em>
        </span>
        {seat}
        {icon('M4 10v4h3l5 4V6L7 10H4ZM16 9a4 4 0 0 1 0 6')}
      </div>
    </div>
  );
}
