/**
 * The home hero's map style: the extra layers it draws (3D buildings, data-driven roads, vehicles,
 * the trail, the Earth imagery), the lights and skies of each stop, the switches that turn relief,
 * terrain and the Sun on and off, `augment()`, which turns a base style into the hero's style, and
 * the summit flag marker. Plain module (no 'use client'): it is bundled with the Hero island
 * (src/components/sections/Hero.tsx). The tour state it reads comes from heroTour.ts.
 */
import type { LayerSpecification, LightSpecification, StyleSpecification } from 'maplibre-gl';
import { CITY_LIGHTS, DAY_SKY, LIGHTS_SOURCE, NIGHT_SKY, TERRAIN_SOURCE } from '@/lib/mapStyles';
import type { MLMap } from '@/lib/maplibre';
import { easeInOutQuad, lerp } from '@/lib/ease';
import { sunLight } from '@/lib/sun';
import { EARTH_TILES } from '@/lib/earth';
import { LOGO_BASE, LOGO_PIN } from '@/components/site/logoPaths';
import { ROUTE_SRC, EMPTY_FC, SUN, newTour, type Mode, type TourState } from './heroTour';

const NIGHT_BUILDINGS: LayerSpecification = {
  id: 'ml-night-buildings',
  type: 'fill-extrusion',
  source: 'openmaptiles',
  'source-layer': 'building',
  minzoom: 13,
  paint: {
    'fill-extrusion-color': [
      'interpolate',
      ['linear'],
      ['coalesce', ['get', 'render_height'], 10],
      0,
      '#16243d',
      40,
      '#24447a',
      120,
      '#3d74c9',
      250,
      '#82b4fe',
    ],
    'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 10],
    'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
    'fill-extrusion-opacity': 0.92,
  },
};

/** Major roads coloured and sized by their `class` attribute (data-driven styling). */
const ROAD_CLASSES = ['motorway', 'trunk', 'primary', 'secondary'];
const roadColor = ['match', ['get', 'class'], ['motorway', 'trunk'], '#ffb86b', 'primary', '#f06cbc', '#82b4fe'];
export const ROADS_BY_CLASS: LayerSpecification = {
  id: 'ml-roads-class',
  type: 'line',
  source: 'openmaptiles',
  'source-layer': 'transportation',
  minzoom: 9,
  filter: ['in', ['get', 'class'], ['literal', ROAD_CLASSES]],
  layout: { 'line-cap': 'round', 'line-join': 'round', visibility: 'none' },
  paint: {
    'line-color': roadColor,
    // zoom must be the input of the top-level interpolate; the class match sits inside each stop
    'line-width': [
      'interpolate',
      ['exponential', 1.5],
      ['zoom'],
      12,
      ['match', ['get', 'class'], ['motorway', 'trunk'], 1.6, 'primary', 1.1, 0.7],
      17,
      ['match', ['get', 'class'], ['motorway', 'trunk'], 9, 'primary', 6, 3.5],
    ],
    'line-blur': 1,
    'line-opacity': 0.75,
  },
} as unknown as LayerSpecification;
/** Simulated vehicles moving along real roads; illustrative, not live traffic data. */
export const VEHICLE_SRC = 'ml-vehicles';
const VEHICLES_GLOW: LayerSpecification = {
  id: 'ml-vehicles-glow',
  type: 'circle',
  source: VEHICLE_SRC,
  paint: { 'circle-radius': 7, 'circle-color': ['get', 'c'], 'circle-opacity': 0.35, 'circle-blur': 1 },
} as unknown as LayerSpecification;
const VEHICLES: LayerSpecification = {
  id: 'ml-vehicles',
  type: 'circle',
  source: VEHICLE_SRC,
  paint: { 'circle-radius': 2.2, 'circle-color': '#ffffff', 'circle-stroke-width': 1.2, 'circle-stroke-color': ['get', 'c'] },
} as unknown as LayerSpecification;
export const DATA_LAYERS = [ROADS_BY_CLASS.id];

const ROUTE_CASING: LayerSpecification = {
  id: 'ml-route-casing',
  type: 'line',
  source: ROUTE_SRC,
  filter: ['==', ['geometry-type'], 'LineString'],
  layout: { 'line-cap': 'round', 'line-join': 'round' },
  paint: { 'line-color': '#ffffff', 'line-width': 9, 'line-opacity': 0.85 },
} as unknown as LayerSpecification;
const ROUTE_GLOW: LayerSpecification = {
  id: 'ml-route-glow',
  type: 'line',
  source: ROUTE_SRC,
  filter: ['==', ['geometry-type'], 'LineString'],
  layout: { 'line-cap': 'round', 'line-join': 'round' },
  paint: { 'line-color': ['get', 'c'], 'line-width': 16, 'line-blur': 10, 'line-opacity': 0.55 },
} as unknown as LayerSpecification;
const ROUTE_LINE: LayerSpecification = {
  id: 'ml-route',
  type: 'line',
  source: ROUTE_SRC,
  filter: ['==', ['geometry-type'], 'LineString'],
  layout: { 'line-cap': 'round', 'line-join': 'round' },
  paint: { 'line-color': ['get', 'c'], 'line-width': 4.5 },
} as unknown as LayerSpecification;
const ROUTE_HEAD: LayerSpecification = {
  id: 'ml-route-head',
  type: 'circle',
  source: ROUTE_SRC,
  filter: ['==', ['geometry-type'], 'Point'],
  paint: {
    'circle-radius': 7,
    'circle-color': ['get', 'c'],
    'circle-stroke-width': 3,
    'circle-stroke-color': '#ffffff',
    'circle-pitch-alignment': 'map',
  },
} as unknown as LayerSpecification;

/**
 * From space the globe is the real Earth as it is right now: NASA Blue Marble by day, dimmed as the
 * Sun gets low, and NASA Black Marble city lights where it has set, lit by an atmosphere glowing
 * from where the Sun is. The imagery is composed per pixel in a Web Worker (lib/earth.worker.ts) into
 * one raster layer, so the main thread stays free; it fades into the vector map as the camera comes
 * in. Adapted from Make with MapLibre's "A realistic globe" (makewithmaplibre.com/globe, CC BY 4.0).
 */

const EARTH_SRC = 'ml-earth';
const EARTH_LAYERS: LayerSpecification[] = [
  {
    id: 'ml-earth',
    type: 'raster',
    source: EARTH_SRC,
    maxzoom: 6.4,
    paint: {
      'raster-opacity': ['interpolate', ['linear'], ['zoom'], 5.1, 1, 6.3, 0],
      'raster-fade-duration': 250,
    },
  },
] as unknown as LayerSpecification[];
/** Everything driven by the Sun: shown on the globe stop only, never on the close-ups. */
const SUN_LAYERS = EARTH_LAYERS.map((l) => l.id);
/** The Sun's light on the atmosphere: on for the globe stop only. */
export function showSun(t: TourState, m: MLMap, on: boolean) {
  m.setLight(on ? sunLight(SUN) : lookLight(t));
}
/** MapLibre's default light, for the close-up stops (the Sun's light would flatten 3D buildings). */
const DEFAULT_LIGHT: LightSpecification = { anchor: 'viewport', position: [1.15, 210, 30] };
/** Golden hour in New York: a low, warm sun raking across the towers. */
const GOLDEN_LIGHT: LightSpecification = { anchor: 'viewport', color: '#ffebd6', intensity: 0.42, position: [1.3, 250, 42] };
/** Day sky with haze only near the ground: from space the globe stays clear, not washed out. */
const DAY_SKY_HERO = {
  ...DAY_SKY,
  // Neutral daylight: a plain sky, white haze kept far off at the horizon — no blue cast.
  'sky-color': '#9cc3ef',
  'horizon-color': '#f4f6f8',
  'fog-color': '#f4f6f8',
  // From globe distances (mid-flight) no white haze ring: fog and glow come in near the ground.
  'fog-ground-blend': ['interpolate', ['linear'], ['zoom'], 4, 0, 6, 1, 9, 0.75],
  'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 0.12, 5, 0.25, 7, 0],
} as unknown as StyleSpecification['sky'];

/** The look of each stop: its sky and the light on its 3D buildings and terrain. */
const lookLight = (t: TourState) => (t.lookId === 'nyc' ? GOLDEN_LIGHT : DEFAULT_LIGHT);
/** From space: a thin atmosphere rim instead of a haze over the whole day side. */
const GLOBE_SKY = {
  ...NIGHT_SKY,
  'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 0.5, 4, 0.35, 7, 0],
} as unknown as StyleSpecification['sky'];
export const lookSky = (t: TourState, mode: Mode) =>
  mode === 'night' ? (t.lookId === 'globe' ? GLOBE_SKY : NIGHT_SKY) : DAY_SKY_HERO;
/**
 * 3D terrain (and its hillshade) only where there is relief to show: the globe and the Alps. In the
 * cities the elevation tiles' piers and seawalls would draw as walls and slabs in the water.
 */
export function showRelief(t: TourState, m: MLMap, on: boolean) {
  t.reliefOn = on;
  for (const id of RELIEF_LAYERS) if (m.getLayer(id)) m.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none');
}
const RELIEF_LAYERS = ['ml-hillshade'];
export const TERRAIN = { source: 'ml-terrain', exaggeration: 1.35 } as const;

/**
 * Relief grows in or flattens out over ~2.4 s instead of switching, so the camera never jumps when
 * terrain comes or goes mid-flight.
 */
export function showTerrain(t: TourState, m: MLMap, on: boolean) {
  if (t.terrainOn === on) return;
  t.terrainOn = on;
  cancelAnimationFrame(t.terrainRamp);
  if (on) {
    t.terrainExag = 0.01;
    m.setTerrain({ ...TERRAIN, exaggeration: t.terrainExag });
  }
  const from = m.getTerrain()?.exaggeration ?? 0;
  const to = on ? TERRAIN.exaggeration : 0;
  const t0 = performance.now();
  const step = (now: number) => {
    const k = easeInOutQuad(Math.min(1, (now - t0) / 2400));
    t.terrainExag = Math.max(0.01, lerp(from, to, k));
    if (k < 1) {
      m.setTerrain({ ...TERRAIN, exaggeration: t.terrainExag });
      t.terrainRamp = requestAnimationFrame(step);
    } else m.setTerrain(on ? { ...TERRAIN } : null);
  };
  t.terrainRamp = requestAnimationFrame(step);
}
const heroLight = (t: TourState) => (t.sunLit ? sunLight(SUN) : lookLight(t));

const HERO_LAYERS = new Set([
  ...SUN_LAYERS,
  'ml-hillshade',
  NIGHT_BUILDINGS.id,
  ...CITY_LIGHTS.map((l) => l.id),
  ...DATA_LAYERS,
  VEHICLES_GLOW.id,
  VEHICLES.id,
  ROUTE_CASING.id,
  ROUTE_GLOW.id,
  ROUTE_LINE.id,
  ROUTE_HEAD.id,
]);

export function augment(style: StyleSpecification, mode: Mode, t: TourState = newTour()): StyleSpecification {
  const layers = style.layers
    // A cinematic frame: no shop and amenity icons or labels behind the headline.
    .filter((l) => !HERO_LAYERS.has(l.id) && !('source-layer' in l && l['source-layer'] === 'poi'))
    // The globe is Earth imagery only: the vector map comes in as the camera descends (the imagery
    // fades out from zoom 5.1), and place labels and borders a little later.
    .map((l) => {
      // Under the Earth imagery the background only shows through the hairline seam MapLibre's
      // globe leaves at the antimeridian: make it the Blue Marble ocean's navy so it disappears.
      if (l.type === 'background' && t.lookId === 'globe')
        return { ...l, paint: { ...(l.paint ?? {}), 'background-color': '#0b1626' } } as LayerSpecification;
      if (l.type === 'background' || !('source-layer' in l)) return l;
      const late =
        (l.type === 'symbol' && ['place', 'water_name'].includes(l['source-layer'] as string)) ||
        l['source-layer'] === 'boundary';
      return { ...l, minzoom: Math.max(l.minzoom ?? 0, late ? 5.6 : 5) } as LayerSpecification;
    });
  const firstSymbol = layers.findIndex((l) => l.type === 'symbol');
  const insertAt = firstSymbol === -1 ? layers.length : firstSymbol;
  const hillshade: LayerSpecification = {
    id: 'ml-hillshade',
    type: 'hillshade',
    source: 'ml-hillshade',
    paint:
      mode === 'night'
        ? {
            'hillshade-exaggeration': 0.5,
            'hillshade-shadow-color': '#000000',
            'hillshade-highlight-color': '#3a5378',
            'hillshade-accent-color': '#0c1424',
          }
        : {
            // Natural daylight relief: neutral grey shade, white highlights.
            'hillshade-exaggeration': 0.3,
            'hillshade-shadow-color': '#5c6470',
            'hillshade-highlight-color': '#ffffff',
            'hillshade-accent-color': '#8f96a0',
          },
  };
  layers.splice(
    insertAt,
    0,
    { ...hillshade, layout: { visibility: t.reliefOn ? 'visible' : 'none' } } as LayerSpecification,
    // The Earth imagery is always there at globe zooms (it fades out by itself as the camera nears
    // the ground), so every flight between stops passes over the real Earth, never a blank disc.
    ...EARTH_LAYERS,
  );
  if (mode === 'night') {
    layers.splice(
      insertAt + 1 + EARTH_LAYERS.length,
      0,
      ...CITY_LIGHTS.map((l) => ({ ...l, minzoom: 5.5 }) as LayerSpecification),
    );
    // Data layers and 3D buildings go above the base roads (the last non-label layer), so the
    // class colours and vehicles are not covered, and buildings still occlude them.
    let top = layers.length - 1;
    while (top >= 0 && layers[top].type === 'symbol') top--;
    // Baked into the style (not toggled afterwards) so Tokyo arrives already coloured by class —
    // a visibility change sent while the new style is still loading would be lost.
    const roads = {
      ...ROADS_BY_CLASS,
      layout: { ...ROADS_BY_CLASS.layout, visibility: t.lookId === 'tokyo' ? 'visible' : 'none' },
    };
    layers.splice(top + 1, 0, roads as LayerSpecification, VEHICLES_GLOW, VEHICLES, NIGHT_BUILDINGS);
  }
  // The trail sits on the ground: above roads and relief, below 3D buildings (so towers hide it, as
  // they would a real street) and below labels.
  const firstExtrusion = layers.findIndex((l) => l.type === 'fill-extrusion');
  const firstLabel = layers.findIndex((l) => l.type === 'symbol');
  const trailAt = firstExtrusion !== -1 ? firstExtrusion : firstLabel !== -1 ? firstLabel : layers.length;
  layers.splice(trailAt, 0, ROUTE_CASING, ROUTE_GLOW, ROUTE_LINE, ROUTE_HEAD);
  return {
    ...style,
    projection: { type: 'globe' },
    sky: lookSky(t, mode),
    sources: {
      ...style.sources,
      'ml-terrain': TERRAIN_SOURCE,
      'ml-hillshade': TERRAIN_SOURCE,
      'ml-lights': LIGHTS_SOURCE,
      [EARTH_SRC]: {
        type: 'raster',
        tiles: EARTH_TILES,
        tileSize: 256,
        maxzoom: 6,
        attribution:
          '<a href="https://earthobservatory.nasa.gov/features/BlueMarble">NASA Blue Marble</a>, <a href="https://earthobservatory.nasa.gov/features/NightLights">NASA Black Marble</a>',
      },
      [VEHICLE_SRC]: { type: 'geojson', data: EMPTY_FC },
      [ROUTE_SRC]: { type: 'geojson', data: EMPTY_FC },
    },
    ...(t.terrainOn ? { terrain: { ...TERRAIN, exaggeration: t.terrainExag || TERRAIN.exaggeration } } : {}),
    // Anchored to the map over the subsolar point, so the atmosphere glows on the day side only.
    light: heroLight(t),
    layers,
  };
}

/**
 * A flag planted on the summit carrying the MapLibre square logo: the pole rises out of a puff
 * of snow, the cloth unfurls, then it keeps waving with light and shade moving through its folds
 * (SVG + CSS). Still under reduced motion.
 */
export function summitFlag(still: boolean): HTMLElement {
  const el = document.createElement('div');
  el.className = 'ml-summit-flag';
  el.setAttribute('aria-hidden', 'true');
  // A 3:2 cloth (48 × 32); its edges ripple in step.
  const wave = (a: number) =>
    `M6 6 C 22 ${6 - a} 38 ${6 + a} 54 ${6 - a * 0.4} L 54 ${38 - a * 0.4} C 38 ${38 + a} 22 ${38 - a} 6 38 Z`;
  const anim = (values: string) =>
    still
      ? ''
      : `<animate attributeName="d" dur="1.8s" repeatCount="indefinite" calcMode="spline" keySplines="0.45 0 0.55 1;0.45 0 0.55 1" values="${values}"/>`;
  const d = [wave(3.5), wave(-3.5), wave(3.5)].join(';');
  el.innerHTML = `<svg viewBox="0 0 60 124" width="87" height="180">
    <defs>
      <linearGradient id="sf-folds" x1="0" x2="1">
        <stop offset="0" stop-color="#000" stop-opacity="0"/>
        <stop offset="0.3" stop-color="#fff" stop-opacity="0.35"/>
        <stop offset="0.55" stop-color="#1c2a44" stop-opacity="0.14"/>
        <stop offset="0.8" stop-color="#fff" stop-opacity="0.25"/>
        <stop offset="1" stop-color="#1c2a44" stop-opacity="0.12"/>
        ${still ? '' : '<animateTransform attributeName="gradientTransform" type="translate" values="-0.25 0;0.25 0;-0.25 0" dur="1.8s" repeatCount="indefinite"/>'}
      </linearGradient>
      <linearGradient id="sf-pole" x1="0" x2="1"><stop offset="0" stop-color="#9aa3ad"/><stop offset="0.5" stop-color="#ffffff"/><stop offset="1" stop-color="#7d8792"/></linearGradient>
      <clipPath id="sf-clip"><path d="${wave(3.5)}">${anim(d)}</path></clipPath>
    </defs>
    <ellipse class="ml-summit-flag__puff" cx="5" cy="122" rx="16" ry="4" fill="#fff"/>
    <rect class="ml-summit-flag__pole" x="3" y="2" width="3.4" height="121" rx="1.7" fill="url(#sf-pole)"/>
    <circle cx="4.7" cy="2.6" r="3" fill="#d6dbe1"/>
  </svg>
  <svg class="ml-summit-flag__turn" viewBox="0 0 60 124" width="87" height="180">
    <g class="ml-summit-flag__cloth">
      <path fill="#ffffff" d="${wave(3.5)}">${anim(d)}</path>
      <g clip-path="url(#sf-clip)">
        <g transform="translate(23.4 9) scale(0.091)">
          <path fill="#82b4fe" fill-rule="evenodd" d="${LOGO_PIN}"/>
          <path fill="#295daa" d="${LOGO_BASE}"/>
        </g>
        <rect x="0" y="0" width="60" height="44" fill="url(#sf-folds)"/>
      </g>
    </g>
  </svg>`;
  return el;
}
