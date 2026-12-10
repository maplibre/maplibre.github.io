'use client';

/*
 * The live maps on the product pages: ShowcaseMap (a slow cinematic map used as a visual),
 * StoryMap (one map that changes camera and content as a StickyStory advances, including the
 * drawn route and turn-by-turn overlay; route maths in storyRoute.ts), StyleStoryMap (the same map
 * rebuilt from sources to layers to expressions to state) and MartinDemoMap (Martin's live trips demo
 * as a slowly orbiting picture).
 */

import { useEffect, useRef, useState } from 'react';
import type { LayerSpecification } from 'maplibre-gl';
import { useInView, useMapLibre, useReducedMotion } from '@/lib/hooks';
import { decorateStyle, MAPTERHORN_SOURCE, SATELLITE_SOURCE, STYLE } from '@/lib/mapStyles';
import { LiveMap } from '@/components/maps/LiveMap';
import { MapFrame } from '@/components/maps/MapFrame';
import { cartographyStyle } from '@/components/demos/gallery/demos';
import { useStoryStep } from './StickyStory';
import { MUNICH_ROUTE } from '@/content/munich-route';
import {
  ROUTE_DRIVE_MS,
  ROUTE_EASE_MS,
  ROUTE_GROW_MS,
  along,
  bearingOf,
  puckImage,
  routeShape,
  type StoryRoute,
} from './storyRoute';
import { TRIPS_DEFAULT, TRIPS_LAYERS, TRIPS_SOURCE, tripsTileJSON } from '@/components/demos/martinTrips';

interface Stop {
  center: [number, number];
  zoom: number;
  pitch?: number;
  bearing?: number;
}

const EARTHQUAKES = 'https://maplibre.org/maplibre-gl-js/docs/assets/earthquakes.geojson';

/** A slow, non-interactive cinematic map used as a product visual. Pauses when offscreen. */
export function ShowcaseMap({
  stop,
  style = STYLE.liberty,
  globe,
  terrain,
  night,
  motion = 'orbit',
  label,
}: {
  stop: Stop;
  style?: string;
  globe?: boolean;
  terrain?: boolean;
  night?: boolean;
  motion?: 'orbit' | 'spin' | 'none';
  label: string;
}) {
  return (
    <LiveMap
      className="ml-pmap"
      label={label}
      camera={stop}
      style={style}
      globe={globe}
      terrain={terrain}
      sky={night ? 'night' : 'day'}
      interactive={false}
      motion={motion}
    />
  );
}

const ARROWS = {
  straight: 'M12 20V5M7 10l5-5 5 5',
  right: 'M7 20v-7a4 4 0 0 1 4-4h7M14 5l4 4-4 4',
  left: 'M17 20v-7a4 4 0 0 0-4-4H6M10 5L6 9l4 4',
  sharpRight: 'M8 20V9l9 9M17 11v7h-7',
  sharpLeft: 'M16 20V9l-9 9M7 11v7h7',
  uRight: 'M8 20V10a4 4 0 0 1 8 0v4M13 11l3 3 3-3',
  uLeft: 'M16 20V10a4 4 0 0 0-8 0v4M11 11l-3 3-3-3',
  flag: 'M6 21V4M6 4h11l-2.5 4L17 12H6',
};

/** Turn-by-turn guidance over the route step, as a navigation app shows it. */
function NavOverlay({ t, route, driveMs }: { t: number; route: StoryRoute; driveMs: number }) {
  const { total, moves, streetAt } = routeShape(route);
  const speed = total / (driveMs / 1000); // metres per second, as the puck moves
  const ahead = (f: number) => (route.loop ? (((f - t) % 1) + 1) % 1 : f - t);
  const next = moves.filter((mv) => ahead(mv.at) > 0.002).sort((x, y) => ahead(x.at) - ahead(y.at))[0];
  const left = total * (1 - t);
  const finish = !next || ahead(next.at) > 1 - t;
  const toNext = finish ? left : total * ahead(next.at);
  const arrowOf = (turn: number): keyof typeof ARROWS => {
    const m = Math.abs(turn);
    const r = turn > 0;
    return m > 140
      ? r
        ? 'uRight'
        : 'uLeft'
      : m > 100
        ? r
          ? 'sharpRight'
          : 'sharpLeft'
        : m > 55
          ? r
            ? 'right'
            : 'left'
          : 'straight';
  };
  const kind = finish ? 'flag' : arrowOf(next.turn);
  // the manoeuvre after the next one, shown under the banner when it follows soon (within 250 m)
  const after = finish
    ? undefined
    : moves.filter((mv) => ahead(mv.at) > ahead(next.at) + 0.002).sort((x, y) => ahead(x.at) - ahead(y.at))[0];
  const then = after && (ahead(after.at) - ahead(next.at)) * total < 250 ? after : undefined;
  const road = streetAt(t);
  const street = finish ? (route.loop ? 'Start / finish line' : 'Destination') : streetAt((next.at + 0.004) % 1);
  const round = (d: number) => (d >= 1000 ? `${(d / 1000).toFixed(1)} km` : `${Math.max(10, Math.round(d / 10) * 10)} m`);
  const secs = left / speed;
  const min = Math.max(1, Math.round(secs / 60));
  const eta = new Date(Date.now() + secs * 1000).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const dist = round(left);
  return (
    <div className="ml-pnav" aria-hidden>
      <div className="ml-pnav__top">
        <div className="ml-pnav__banner">
          <svg
            viewBox="0 0 24 24"
            width="40"
            height="40"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d={ARROWS[kind]} />
          </svg>
          <span>
            <strong>{round(toNext)}</strong>
            <span>{street}</span>
          </span>
        </div>
        {then && (
          <div className="ml-pnav__then">
            Then
            <svg
              viewBox="0 0 24 24"
              width="18"
              height="18"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d={ARROWS[arrowOf(then.turn)]} />
            </svg>
          </div>
        )}
      </div>
      <span className="ml-pnav__road">{road}</span>
      <div className="ml-pnav__low">
        <div className="ml-pnav__footer">
          <span className="ml-pnav__stats">
            <span>
              <strong>{eta}</strong>arrival
            </span>
            <span>
              <strong>{min}</strong>min
            </span>
            <span>
              <strong>{dist.replace(/ k?m$/, '')}</strong>
              {dist.endsWith('km') ? 'km' : 'm'}
            </span>
          </span>
          <span className="ml-pnav__end">End</span>
        </div>
        <span className="ml-pnav__limit">50</span>
      </div>
    </div>
  );
}

/** A map that flies to a new camera as the surrounding StickyStory advances. */
export function StoryMap({
  stops,
  dataStep,
  route,
  label,
  globe = true,
  terrain = true,
  satelliteStep,
  orbitStep,
}: {
  stops: Stop[];
  /** The step that shows the Earth as imagery (Sentinel-2 cloudless), the vector map hidden under it. */
  satelliteStep?: number | number[];
  /** A step whose camera slowly circles once it has arrived (the terrain view). */
  orbitStep?: number;
  dataStep?: number;
  route?: StoryRoute;
  label: string;
  globe?: boolean;
  terrain?: boolean;
}) {
  const step = useStoryStep();
  const satSteps = satelliteStep === undefined ? [] : ([] as number[]).concat(satelliteStep);
  const satKey = satSteps.join(',');
  const wrap = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLDivElement>(null);
  const near = useInView(wrap, { once: true, rootMargin: '400px' });
  const reduced = useReducedMotion();
  const { map, status, load } = useMapLibre(
    ref,
    (ml, el) => {
      const m = new ml.Map({
        container: el,
        style: STYLE.liberty,
        ...stops[0],
        interactive: false,
        maxPitch: 80,
        // the credits are in the page's footnotes (Map data); a map that shows the satellite imagery also credits it
        // on the map itself, expanded, as EOX's licence asks (clearly visible wherever the imagery is shown)
        attributionControl: satSteps.length ? { compact: false } : false,
        // high-resolution Mapterhorn elevation under the story's terrain
        transformStyle: (_p, s) => decorateStyle(s, { globe, terrain, sky: 'day', dem: MAPTERHORN_SOURCE }),
      });
      if (satSteps.length) {
        m.on('load', () => {
          const vis = { visibility: satSteps.includes(0) ? 'visible' : 'none' } as const;
          m.addSource('p-sat', SATELLITE_SOURCE);
          m.addLayer({ id: 'p-sat', type: 'raster', source: 'p-sat', layout: vis, paint: { 'raster-fade-duration': 0 } });
          // a soft relief shading over the imagery, from the same Mapterhorn elevation
          m.addSource('p-relief', MAPTERHORN_SOURCE);
          m.addLayer({
            id: 'p-relief',
            type: 'hillshade',
            source: 'p-relief',
            layout: vis,
            paint: {
              'hillshade-method': 'igor',
              'hillshade-exaggeration': 0.35,
              'hillshade-shadow-color': '#0b1220',
              'hillshade-highlight-color': 'rgba(255,255,255,0.25)',
            },
          });
        });
      }
      if (route) {
        const coords = route.coords ?? MUNICH_ROUTE;
        m.on('load', () => {
          const hidden = { visibility: 'none' } as const;
          const before = m.getStyle().layers.find((l) => l.type === 'symbol')?.id;
          m.addSource('p-route', {
            type: 'geojson',
            lineMetrics: true,
            data: { type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: coords } },
          });
          m.addSource('p-route-dot', {
            type: 'geojson',
            data: { type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: coords[0] } },
          });
          m.addSource('p-route-ends', {
            type: 'geojson',
            data: {
              type: 'FeatureCollection',
              features: [coords[0], coords[coords.length - 1]].map((c, i) => ({
                type: 'Feature',
                properties: { end: i },
                geometry: { type: 'Point', coordinates: c },
              })),
            },
          });
          const round = { ...hidden, 'line-cap': 'round', 'line-join': 'round' } as const;
          m.addLayer(
            {
              id: 'p-route-casing',
              type: 'line',
              source: 'p-route',
              layout: round,
              paint: {
                'line-color': '#1d4fa8',
                'line-width': 13,
                'line-gradient': ['interpolate', ['linear'], ['line-progress'], 0, '#1d4fa8', 1, '#1d4fa8'],
              },
            },
            before,
          );
          m.addLayer(
            {
              id: 'p-route',
              type: 'line',
              source: 'p-route',
              layout: round,
              paint: {
                'line-width': 8,
                'line-gradient': ['interpolate', ['linear'], ['line-progress'], 0, '#4f8ff7', 1, '#4f8ff7'],
              },
            },
            before,
          );
          if (route.kind === 'directions')
            m.addLayer({
              id: 'p-route-ends',
              type: 'circle',
              source: 'p-route-ends',
              layout: hidden,
              paint: {
                'circle-radius': 9,
                'circle-color': ['match', ['get', 'end'], 0, '#ffffff', '#1d4fa8'],
                'circle-stroke-color': ['match', ['get', 'end'], 0, '#1d4fa8', '#ffffff'],
                'circle-stroke-width': 3,
              },
            });
          if (!m.hasImage('p-puck')) m.addImage('p-puck', puckImage(), { pixelRatio: 2 });
          m.addLayer({
            id: 'p-route-dot',
            type: 'symbol',
            source: 'p-route-dot',
            layout: {
              ...hidden,
              'icon-image': 'p-puck',
              'icon-rotate': ['get', 'bearing'],
              'icon-rotation-alignment': 'map',
              'icon-pitch-alignment': 'map',
              'icon-allow-overlap': true,
              'icon-ignore-placement': true,
            },
          });
        });
      }
      if (dataStep !== undefined) {
        m.on('load', () => {
          m.addSource('p-quakes', { type: 'geojson', data: EARTHQUAKES });
          m.addLayer({
            id: 'p-quakes',
            type: 'circle',
            source: 'p-quakes',
            layout: { visibility: 'none' },
            paint: {
              'circle-radius': ['interpolate', ['linear'], ['get', 'mag'], 1, 2, 6, 9],
              'circle-color': ['interpolate', ['linear'], ['get', 'mag'], 1, '#82b4fe', 4, '#ffb86b', 6, '#ff6b8a'],
              'circle-opacity': 0.8,
              'circle-stroke-color': '#fff',
              'circle-stroke-width': 0.6,
            },
          });
        });
      }
      return m;
    },
    near,
  );
  useEffect(() => {
    if (!map) return;
    const s = stops[Math.min(step, stops.length - 1)];
    if (reduced) map.jumpTo(s);
    else map.flyTo({ ...s, duration: 2600, essential: false });
    if (dataStep !== undefined && map.getLayer('p-quakes'))
      map.setLayoutProperty('p-quakes', 'visibility', step === dataStep ? 'visible' : 'none');
    const sat = () => {
      if (!map.getLayer('p-sat')) return;
      const on = satKey.split(',').map(Number).includes(step);
      for (const id of ['p-sat', 'p-relief'])
        if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none');
      // labels off over the imagery, so none peek out at the globe's edge
      for (const l of map.getStyle().layers)
        if (l.type === 'symbol' && !l.id.startsWith('p-')) map.setLayoutProperty(l.id, 'visibility', on ? 'none' : 'visible');
    };
    if (map.getLayer('p-sat')) sat();
    else if (satKey) map.once('idle', sat);
  }, [map, step, stops, reduced, dataStep, satKey]);

  // The globe step: once the camera has arrived, the Earth turns slowly (west to east) until the
  // story moves on; still with reduced motion.
  useEffect(() => {
    const spin = globe && step === 0;
    const orbit = step === orbitStep;
    if (!map || reduced || !(spin || orbit)) return;
    let raf = 0;
    let last = 0;
    const turn = (t: number) => {
      if (last) {
        const dt = (t - last) / 1000;
        if (spin) {
          const c = map.getCenter();
          map.setCenter([c.lng - dt * 6, c.lat]);
        } else map.setBearing(map.getBearing() + dt * 3);
      }
      last = t;
      raf = requestAnimationFrame(turn);
    };
    const start = () => {
      last = 0;
      raf = requestAnimationFrame(turn);
    };
    if (map.isMoving()) map.once('moveend', start);
    else start();
    return () => {
      map.off('moveend', start);
      cancelAnimationFrame(raf);
    };
  }, [map, globe, step, reduced, orbitStep]);

  // The route step: show the route layers, grow the line in, then drive the dot along it
  const [drive, setDrive] = useState<number | null>(null);
  useEffect(() => {
    if (!map || !route) return;
    const ids = ['p-route-casing', 'p-route', 'p-route-ends', 'p-route-dot'];
    const on = step === route.step;
    const coords = route.coords ?? MUNICH_ROUTE;
    let raf = 0;
    const apply = () => {
      for (const id of ids) if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none');
      // guidance shows streets, not shops: points of interest are hidden while driving
      for (const l of map.getStyle().layers)
        if (/poi/.test(l.id)) map.setLayoutProperty(l.id, 'visibility', on ? 'none' : 'visible');
      if (!on || !map.getLayer('p-route')) return;
      const grow = (t: number) => {
        const cut = Math.min(0.9999, Math.max(0.0001, t));
        const g = (c: string) => ['step', ['line-progress'], c, cut, 'rgba(0,0,0,0)'];
        map.setPaintProperty('p-route', 'line-gradient', g('#4f8ff7') as never);
        map.setPaintProperty('p-route-casing', 'line-gradient', g('#1d4fa8') as never);
      };
      // while driving, the part already travelled turns grey
      const travelled = (t: number) => {
        const cut = Math.min(0.9999, Math.max(0.0001, t));
        map.setPaintProperty('p-route', 'line-gradient', ['step', ['line-progress'], '#aab2c0', cut, '#4f8ff7'] as never);
        map.setPaintProperty('p-route-casing', 'line-gradient', ['step', ['line-progress'], '#848c9b', cut, '#1d4fa8'] as never);
      };
      const wrap = (t: number) => (route.loop ? ((t % 1) + 1) % 1 : Math.min(1, Math.max(0, t)));
      const heading = (t: number) => bearingOf(along(coords, wrap(t - 0.002)), along(coords, wrap(t + 0.006)));
      const dot = (t: number, b = heading(t)) =>
        (map.getSource('p-route-dot') as { setData?: (d: unknown) => void } | undefined)?.setData?.({
          type: 'Feature',
          properties: { bearing: b },
          geometry: { type: 'Point', coordinates: along(coords, t) },
        });
      if (reduced) {
        grow(1);
        dot(0.35);
        setDrive(0.35);
        return;
      }
      // the navigation camera: heading-up, tilted, the puck low on the screen
      const follow = (t: number, b: number) => ({
        center: along(coords, t),
        bearing: b,
        pitch: 60,
        zoom: 17.3,
        padding: { top: map.getContainer().clientHeight * 0.42, bottom: 0, left: 0, right: 0 },
      });
      let shown = -1;
      let cam = heading(0);
      let lap = -1;
      const t0 = performance.now();
      const frame = (now: number) => {
        const e = now - t0;
        if (e < ROUTE_GROW_MS) {
          const t = e / ROUTE_GROW_MS;
          grow(1 - (1 - t) ** 3);
          dot(0);
          if (shown !== 0) setDrive((shown = 0));
        } else {
          const d = e - ROUTE_GROW_MS;
          if (lap < 0) {
            // glide from the overview into the driver's view at the start
            lap = 0;
            cam = heading(0);
            map.easeTo({ ...follow(0, cam), duration: ROUTE_EASE_MS });
          }
          const k = d - ROUTE_EASE_MS;
          const t = k < 0 ? 0 : route.loop ? (k % ROUTE_DRIVE_MS) / ROUTE_DRIVE_MS : Math.min(1, k / ROUTE_DRIVE_MS);
          const want = heading(t);
          // turn the camera smoothly through corners (shortest way round)
          const turn = ((((want - cam) % 360) + 540) % 360) - 180;
          cam += Math.max(-1.6, Math.min(1.6, turn));
          travelled(t);
          dot(t, want);
          if (k >= 0) map.jumpTo(follow(t, cam));
          // the guidance updates in 0.4% steps, not every frame
          const q = Math.round(t * 250) / 250;
          if (q !== shown) setDrive((shown = q));
        }
        raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    };
    if (map.getLayer('p-route')) apply();
    else map.once('idle', apply);
    return () => {
      cancelAnimationFrame(raf);
      map.off('idle', apply);
      map.stop();
      map.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
      setDrive(null);
    };
  }, [map, step, route, reduced]);
  return (
    <div ref={wrap} className="ml-pmap" data-floating={step === 0 && globe ? '' : undefined}>
      <MapFrame ref={ref} status={status} load={load} className="ml-pmap__frame" label={label} />
      {route && step === route.step && drive !== null && <NavOverlay t={drive} route={route} driveMs={ROUTE_DRIVE_MS} />}
    </div>
  );
}

const STEP_LAYERS: ((l: LayerSpecification) => boolean)[] = [
  (l) => ['bg', 'water', 'landuse', 'park'].includes(l.id),
  (l) => ['bg', 'water', 'landuse', 'park', 'building', 'paths', 'roads', 'rail'].includes(l.id),
  () => true,
  () => true,
];
const THEMES = ['blueprint', 'ink', 'neon'];

/** Style Specification story: the same map is rebuilt from sources → layers → expressions → state. */
export function StyleStoryMap() {
  const step = useStoryStep();
  const wrap = useRef<HTMLDivElement>(null);
  const ref = useRef<HTMLDivElement>(null);
  const near = useInView(wrap, { once: true, rootMargin: '400px' });
  const reduced = useReducedMotion();
  const { map, status, load } = useMapLibre(
    ref,
    (ml, el) =>
      new ml.Map({
        container: el,
        style: cartographyStyle(),
        center: [-0.1015, 51.5125],
        zoom: 14.2,
        interactive: false,
        attributionControl: { compact: true },
      }),
    near,
  );
  useEffect(() => {
    if (!map) return;
    const keep = STEP_LAYERS[step] ?? STEP_LAYERS[3];
    for (const l of map.getStyle()?.layers ?? []) map.setLayoutProperty(l.id, 'visibility', keep(l) ? 'visible' : 'none');
    map.setGlobalStateProperty('theme', 'blueprint');
    if (step < 3 || reduced) return;
    let i = 0;
    const t = window.setInterval(() => map.setGlobalStateProperty('theme', THEMES[++i % THEMES.length]), 1800);
    return () => window.clearInterval(t);
  }, [map, step, reduced]);
  return (
    <div ref={wrap} className="ml-pmap">
      <MapFrame
        ref={ref}
        status={status}
        load={load}
        className="ml-pmap__frame"
        label="Map rebuilt step by step from a MapLibre style"
      />
    </div>
  );
}

/** Martin's own live demo (martin.maplibre.org) as a still, slowly orbiting picture: trips by area. */
export function MartinDemoMap({ interactive = false }: { interactive?: boolean }) {
  return (
    <LiveMap
      className="ml-pmap ml-pmap--martin"
      label="Martin's live demo: taxi trips from each area of New York City in 2017, drawn as columns from vector tiles Martin builds on request"
      camera={{ center: [-73.98, 40.735], zoom: 10.6, pitch: 55, bearing: -20 }}
      style={STYLE.dark}
      interactive={interactive}
      motion={interactive ? 'none' : 'orbit'}
      transform={(s) => {
        // Under the first label layer, so place names stay on top of the columns
        const at = s.layers.findIndex((l) => l.type === 'symbol');
        const layers = [...s.layers];
        layers.splice(at < 0 ? layers.length : at, 0, TRIPS_LAYERS.trips);
        return { ...s, sources: { ...s.sources, [TRIPS_SOURCE]: { type: 'vector', url: tripsTileJSON(TRIPS_DEFAULT) } }, layers };
      }}
    />
  );
}
