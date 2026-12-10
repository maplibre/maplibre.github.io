'use client';

import { useEffect, useRef, useState } from 'react';
import type { Map as MLMap } from 'maplibre-gl';
import { prefersReducedMotion } from '@/lib/motion';
import { useMapLibre } from '@/lib/hooks';
import type { CameraView } from '@/lib/maplibre';
import { FONT_BOLD, STYLE } from '@/lib/mapStyles';
import { hexToRgb } from '@/lib/colour';
import { MapFrame } from '@/components/maps/MapFrame';
import { CodeBlock } from '@/components/site/CodeBlock';
import { LiveMenu, type MenuGroup } from './LiveMenu';

const EARTHQUAKES = 'https://maplibre.org/maplibre-gl-js/docs/assets/earthquakes.geojson';
const SRC = 'ldm-quakes';
const AGG = 'ldm-agg';
const OMT = 'openmaptiles';

/* ---------- Colour ---------- */

const toHex = (rgb: number[]) => `#${rgb.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
/** Mix two colours: t = 0 gives a, t = 1 gives b. */
const mix = (a: string, b: string, t: number) => toHex(hexToRgb(a).map((v, i) => v + (hexToRgb(b)[i] - v) * t));

/** A monochrome ramp from one palette colour: seven steps from a pale tint to a deep shade. */
const mono = (base: string) => [
  mix(base, '#ffffff', 0.88),
  mix(base, '#ffffff', 0.7),
  mix(base, '#ffffff', 0.48),
  mix(base, '#ffffff', 0.24),
  base,
  mix(base, '#111725', 0.3),
  mix(base, '#111725', 0.55),
];

/**
 * Colour themes, from the palette (Data on maps), seven steps low to high. Sequential themes run
 * light to dark on light maps and reverse on dark ones, so high values always stand out; diverging
 * and categorical themes keep their order. Spectrum is the rainbow the guide says to avoid, kept here
 * so its problem can be seen.
 */
const THEMES: Record<string, { steps: string[]; reverse: boolean }> = {
  Blue: { steps: mono('#285daa'), reverse: true },
  Green: { steps: mono('#2eb67d'), reverse: true },
  Violet: { steps: mono('#8e6cef'), reverse: true },
  Amber: { steps: mono('#e9a23b'), reverse: true },
  Pink: { steps: mono('#ea4aaa'), reverse: true },
  Grey: { steps: mono('#626b7b'), reverse: true },
  'Multi-hue': { steps: ['#ffb86b', '#e9a23b', '#ea4aaa', '#8e6cef', '#5b3fc4', '#285daa', '#173a6e'], reverse: true },
  'High contrast': { steps: ['#dde1e7', '#9aa2b0', '#626b7b', '#474f5e', '#262f43', '#111725', '#0a0e17'], reverse: true },
  Diverging: { steps: ['#173a6e', '#285daa', '#95befa', '#c4c9d2', '#ffb86b', '#e9a23b', '#7f4b00'], reverse: false },
  Categories: { steps: ['#285daa', '#2eb67d', '#e9a23b', '#8e6cef', '#ea4aaa', '#626b7b', '#9aa2b0'], reverse: false },
  'Spectrum (avoid)': { steps: ['#d7263d', '#f46036', '#f9c80e', '#2eb67d', '#1b98e0', '#5b3fc4', '#8e6cef'], reverse: false },
};
const THEME_GROUPS: MenuGroup[] = [
  {
    heading: 'Monochrome',
    items: ['Blue', 'Green', 'Violet', 'Amber', 'Pink', 'Grey'].map((v) => ({ value: v, label: `Monochrome: ${v}` })),
  },
  { heading: 'Multi-colour', items: [{ value: 'Multi-hue', label: 'Hue (multi-hue)' }, { value: 'High contrast' }] },
  { heading: 'Around a midpoint or by kind', items: [{ value: 'Diverging' }, { value: 'Categories' }] },
  { heading: 'Not recommended', items: [{ value: 'Spectrum (avoid)', label: 'RGB spectrum (rainbow)' }] },
];
const ramp = (theme: string, dark: boolean): string[] => {
  const t = THEMES[theme];
  return dark && t.reverse ? [...t.steps].reverse() : [...t.steps];
};

/* ---------- Techniques ---------- */

const WORLD: CameraView = { center: [150, 10], zoom: 1.4 };
const PARIS_ROADS: CameraView = { center: [2.35, 48.86], zoom: 11.2 };
const PARIS_BLDG: CameraView = { center: [2.336, 48.861], zoom: 14.6 };

/** The techniques shown live, grouped as in the guide. */
export const TECHNIQUES = {
  pins: {
    label: 'Pin / dot map',
    cam: WORLD,
    summary: 'A month of earthquakes worldwide, one uniform dot each, at its exact location.',
  },
  bubbles: {
    label: 'Proportional symbols',
    cam: WORLD,
    summary: 'A month of earthquakes worldwide, each circle sized by area to its magnitude.',
  },
  clusters: {
    label: 'Clusters',
    cam: WORLD,
    summary: 'A month of earthquakes worldwide, grouped into clusters that show how many quakes each holds.',
  },
  routes: {
    label: 'Routes and paths',
    cam: PARIS_ROADS,
    summary: 'The roads of Paris, wider and darker by class, from motorways to minor streets.',
  },
  choropleth: {
    label: 'Choropleth',
    cam: PARIS_BLDG,
    summary: 'The buildings of central Paris, filled by height in five classes.',
  },
  boundaries: {
    label: 'Boundary lines',
    cam: { center: [10, 50], zoom: 3.4 },
    summary: 'The countries and regions of Europe: national borders bold, regional ones dashed.',
  },
  heatmap: {
    label: 'Heatmap',
    cam: WORLD,
    summary: 'A month of earthquakes worldwide as a heatmap: brighter where quakes are denser and stronger.',
  },
  hexbin: {
    label: 'Hexbins',
    cam: WORLD,
    summary: 'A month of earthquakes counted in equal hexagons, darker where there were more.',
  },
  extrusion: {
    label: '3D extrusion',
    cam: { center: [2.3, 48.875], zoom: 14.8, pitch: 58, bearing: -25 },
    summary: 'The buildings of Paris raised to their height and coloured by it.',
  },
  time: { label: 'Animated time series', cam: WORLD, summary: 'The month of earthquakes day by day.' },
} as const;
type View = keyof typeof TECHNIQUES;

const t = (v: View) => ({ value: v, label: TECHNIQUES[v].label });
const VIEW_GROUPS: MenuGroup[] = [
  { heading: 'Points', items: [t('pins'), t('bubbles'), t('clusters')] },
  { heading: 'Lines and areas', items: [t('routes'), t('choropleth'), t('boundaries')] },
  { heading: 'Density', items: [t('heatmap'), t('hexbin')] },
  { heading: '3D and time', items: [t('extrusion'), t('time')] },
];

/* ---------- Data ---------- */

type Quake = { lng: number; lat: number; mag: number; time: number };
let quakes: Promise<Quake[]> | null = null;
/** The earthquakes, fetched once for the views computed in the browser (hexbins, time). */
const loadQuakes = () =>
  (quakes ??= fetch(EARTHQUAKES)
    .then((r) => r.json())
    .then((fc: { features: { geometry: { coordinates: number[] }; properties: { mag: number; time: number } }[] }) =>
      fc.features.map((f) => ({
        lng: f.geometry.coordinates[0],
        lat: f.geometry.coordinates[1],
        mag: f.properties.mag ?? 0,
        time: f.properties.time,
      })),
    ));

const mercX = (lng: number) => (lng + 180) / 360;
const mercY = (lat: number) =>
  (1 - Math.log(Math.tan((lat * Math.PI) / 180) + 1 / Math.cos((lat * Math.PI) / 180)) / Math.PI) / 2;
const unX = (x: number) => x * 360 - 180;
const unY = (y: number) => (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI;

type Bin = { ring: [number, number][]; count: number; mag: number };
/** Equal-area-on-screen hexagons (pointy, in Web Mercator), each with its quake count and mean magnitude. */
function hexbins(qs: Quake[], size = 0.0125): Bin[] {
  const bins = new Map<string, { q: number; r: number; count: number; sum: number }>();
  for (const k of qs) {
    if (Math.abs(k.lat) > 84) continue;
    const x = mercX(k.lng);
    const y = mercY(k.lat);
    const fq = ((Math.sqrt(3) / 3) * x - y / 3) / size;
    const fr = ((2 / 3) * y) / size;
    // round in cube coordinates
    let rq = Math.round(fq);
    let rr = Math.round(fr);
    const rs = Math.round(-fq - fr);
    const dq = Math.abs(rq - fq);
    const dr = Math.abs(rr - fr);
    const ds = Math.abs(rs + fq + fr);
    if (dq > dr && dq > ds) rq = -rr - rs;
    else if (dr > ds) rr = -rq - rs;
    const key = `${rq}:${rr}`;
    const b = bins.get(key) ?? { q: rq, r: rr, count: 0, sum: 0 };
    b.count++;
    b.sum += k.mag;
    bins.set(key, b);
  }
  return [...bins.values()].map((b) => {
    const cx = size * Math.sqrt(3) * (b.q + b.r / 2);
    const cy = size * 1.5 * b.r;
    const ring = Array.from({ length: 7 }, (_, i) => {
      const a = (Math.PI / 180) * (60 * (i % 6) - 30);
      return [unX(cx + size * Math.cos(a)), unY(cy + size * Math.sin(a))] as [number, number];
    });
    return { ring, count: b.count, mag: b.sum / b.count };
  });
}

const binsGeoJSON = (bins: Bin[]) => ({
  type: 'FeatureCollection' as const,
  features: bins.map((b) => ({
    type: 'Feature' as const,
    properties: { count: b.count, mag: Math.round(b.mag * 100) / 100 },
    geometry: { type: 'Polygon' as const, coordinates: [b.ring] },
  })),
});

/* ---------- Drawing ---------- */

const LAYERS = [
  'ldm-heat',
  'ldm-points',
  'ldm-clusters',
  'ldm-count',
  'ldm-single',
  'ldm-lines',
  'ldm-polygons',
  'ldm-b4',
  'ldm-b2',
  'ldm-agg-fill',
  'ldm-agg-line',
  'ldm-ext',
];

function clear(map: MLMap) {
  for (const id of LAYERS) if (map.getLayer(id)) map.removeLayer(id);
  for (const s of [SRC, AGG]) if (map.getSource(s)) map.removeSource(s);
}

const COUNT_STEPS = [2, 4, 8, 16, 32, 64];

type LayerSpec = Record<string, unknown>;
/** Where a technique's source and layers go: onto the live map, or into the code shown beside it. */
interface Sink {
  addSource(id: string, spec: LayerSpec): void;
  addLayer(spec: LayerSpec, before?: string): void;
}

/** One technique's source and layers, with the theme for the map's tone, handed to `out`. */
function build(out: Sink, view: View, dark: boolean, theme: string, day: number, firstSymbol?: string, bins?: unknown) {
  const r = ramp(theme, dark);
  const ring = dark ? '#111725' : '#ffffff';
  const countColour = ['step', ['get', 'count'], r[0], ...COUNT_STEPS.flatMap((s, i) => [s, r[i + 1]])];

  if (view === 'routes') {
    out.addLayer(
      {
        id: 'ldm-lines',
        type: 'line',
        source: OMT,
        'source-layer': 'transportation',
        filter: ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor']]],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': [
            'match',
            ['get', 'class'],
            'motorway',
            r[6],
            'trunk',
            r[5],
            'primary',
            r[4],
            'secondary',
            r[3],
            'tertiary',
            r[2],
            r[1],
          ],
          'line-width': [
            'match',
            ['get', 'class'],
            'motorway',
            5,
            'trunk',
            4,
            'primary',
            3,
            'secondary',
            2.2,
            'tertiary',
            1.6,
            0.8,
          ],
        },
      },
      firstSymbol,
    );
    return;
  }
  if (view === 'choropleth') {
    out.addLayer(
      {
        id: 'ldm-polygons',
        type: 'fill',
        source: OMT,
        'source-layer': 'building',
        paint: {
          'fill-color': ['step', ['coalesce', ['get', 'render_height'], 0], r[1], 10, r[2], 20, r[3], 30, r[4], 50, r[6]],
          'fill-outline-color': dark ? 'rgba(17,23,37,0.4)' : 'rgba(255,255,255,0.4)',
        },
      },
      firstSymbol,
    );
    return;
  }
  if (view === 'extrusion') {
    out.addLayer({
      id: 'ldm-ext',
      type: 'fill-extrusion',
      source: OMT,
      'source-layer': 'building',
      paint: {
        'fill-extrusion-color': ['step', ['coalesce', ['get', 'render_height'], 0], r[1], 10, r[2], 20, r[3], 30, r[4], 50, r[6]],
        'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 6],
        'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
        'fill-extrusion-opacity': 0.92,
      },
    });
    return;
  }
  if (view === 'boundaries') {
    out.addLayer(
      {
        id: 'ldm-b4',
        type: 'line',
        source: OMT,
        'source-layer': 'boundary',
        filter: ['all', ['==', ['get', 'admin_level'], 4], ['!=', ['get', 'maritime'], 1]],
        paint: { 'line-color': r[3], 'line-width': 1, 'line-dasharray': [2, 2] },
      },
      firstSymbol,
    );
    out.addLayer(
      {
        id: 'ldm-b2',
        type: 'line',
        source: OMT,
        'source-layer': 'boundary',
        filter: ['all', ['==', ['get', 'admin_level'], 2], ['!=', ['get', 'maritime'], 1]],
        layout: { 'line-join': 'round' },
        paint: { 'line-color': r[5], 'line-width': 2.2 },
      },
      firstSymbol,
    );
    return;
  }

  // Techniques computed in the browser from the earthquakes (the hexagons are `bins`, built from them)
  if (view === 'hexbin') {
    out.addSource(AGG, { type: 'geojson', data: bins });
    out.addLayer(
      { id: 'ldm-agg-fill', type: 'fill', source: AGG, paint: { 'fill-color': countColour as never, 'fill-opacity': 0.85 } },
      firstSymbol,
    );
    out.addLayer(
      { id: 'ldm-agg-line', type: 'line', source: AGG, paint: { 'line-color': ring, 'line-width': 0.5, 'line-opacity': 0.6 } },
      firstSymbol,
    );
    return;
  }

  out.addSource(SRC, {
    type: 'geojson',
    data: EARTHQUAKES,
    ...(view === 'clusters' ? { cluster: true, clusterRadius: 48, clusterMaxZoom: 9 } : {}),
  });

  if (view === 'pins' || view === 'time') {
    out.addLayer(
      {
        id: 'ldm-points',
        type: 'circle',
        source: SRC,
        ...(view === 'time' ? { filter: dayFilter(day) as never } : {}),
        paint: {
          'circle-radius':
            view === 'time' ? ['interpolate', ['linear'], ['sqrt', ['max', ['get', 'mag'], 0]], 1, 3, 2.6, 10] : 3.5,
          'circle-color': view === 'time' ? ['step', ['get', 'mag'], r[2], 3, r[3], 4, r[4], 5, r[5], 6, r[6]] : r[4],
          'circle-stroke-width': 1,
          'circle-stroke-color': ring,
        },
      },
      firstSymbol,
    );
  }
  if (view === 'bubbles') {
    out.addLayer(
      {
        id: 'ldm-points',
        type: 'circle',
        source: SRC,
        paint: {
          // area by magnitude: radius grows with the square root
          'circle-radius': ['interpolate', ['linear'], ['sqrt', ['max', ['get', 'mag'], 0]], 1, 2, 2.6, 9],
          'circle-color': ['step', ['get', 'mag'], r[2], 3, r[3], 4, r[4], 5, r[5], 6, r[6]],
          'circle-stroke-width': 1,
          'circle-stroke-color': ring,
          'circle-opacity': 0.9,
        },
      },
      firstSymbol,
    );
  }
  if (view === 'clusters') {
    out.addLayer({
      id: 'ldm-clusters',
      type: 'circle',
      source: SRC,
      filter: ['has', 'point_count'],
      paint: {
        'circle-color': ['step', ['get', 'point_count'], r[3], 50, r[4], 200, r[6]],
        'circle-radius': ['step', ['get', 'point_count'], 14, 50, 19, 200, 25],
        'circle-stroke-width': 2,
        'circle-stroke-color': ring,
      },
    });
    out.addLayer({
      id: 'ldm-count',
      type: 'symbol',
      source: SRC,
      filter: ['has', 'point_count'],
      layout: { 'text-field': ['get', 'point_count_abbreviated'], 'text-font': FONT_BOLD, 'text-size': 12 },
      paint: { 'text-color': '#ffffff', 'text-halo-color': 'rgba(17,23,37,0.5)', 'text-halo-width': 1 },
    });
    out.addLayer({
      id: 'ldm-single',
      type: 'circle',
      source: SRC,
      filter: ['!', ['has', 'point_count']],
      paint: { 'circle-color': r[4], 'circle-radius': 4, 'circle-stroke-width': 1.5, 'circle-stroke-color': ring },
    });
  }
  if (view === 'heatmap') {
    out.addLayer(
      {
        id: 'ldm-heat',
        type: 'heatmap',
        source: SRC,
        maxzoom: 9,
        paint: {
          'heatmap-weight': ['interpolate', ['linear'], ['get', 'mag'], 0, 0, 6, 1],
          'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 0, 1, 9, 3],
          'heatmap-color': [
            'interpolate',
            ['linear'],
            ['heatmap-density'],
            0,
            'rgba(0,0,0,0)',
            0.2,
            r[1],
            0.4,
            r[2],
            0.6,
            r[3],
            0.8,
            r[4],
            1,
            r[6],
          ],
          'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 0, 4, 9, 22],
          'heatmap-opacity': ['interpolate', ['linear'], ['zoom'], 7, 0.9, 9, 0],
        },
      },
      firstSymbol,
    );
  }
}

/** Draw one technique on the map. Returns once its data is on the map. */
async function draw(map: MLMap, view: View, dark: boolean, theme: string, day: number) {
  clear(map);
  const firstSymbol = map.getStyle().layers?.find((l) => l.type === 'symbol')?.id;
  const cam = TECHNIQUES[view].cam as CameraView;
  map.jumpTo({ center: cam.center, zoom: cam.zoom, pitch: cam.pitch ?? 0, bearing: cam.bearing ?? 0 });
  const bins = view === 'hexbin' ? binsGeoJSON(hexbins(await loadQuakes())) : undefined;
  if (!map.getStyle()) return;
  build(map as unknown as Sink, view, dark, theme, day, firstSymbol, bins);
}

/* ---------- The code beside the map ---------- */

const LABELS = '\u0000labels';
const PAD = '  ';

/** A value as JavaScript source: single quotes, bare keys, short arrays and objects on one line. */
function js(v: unknown, depth = 0): string {
  if (typeof v === 'string') return v === LABELS ? 'labels' : `'${v.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
  if (v === null || typeof v !== 'object') return String(v);
  const items = Array.isArray(v)
    ? v.map((x) => js(x, depth + 1))
    : Object.entries(v).map(([k, x]) => `${/^[a-z_$][\w$]*$/i.test(k) ? k : `'${k}'`}: ${js(x, depth + 1)}`);
  const [open, close] = Array.isArray(v) ? ['[', ']'] : ['{', '}'];
  const inline = `${open}${Array.isArray(v) ? '' : ' '}${items.join(', ')}${Array.isArray(v) ? '' : ' '}${close}`;
  if (items.length === 0) return `${open}${close}`;
  if (!inline.includes('\n') && inline.length + depth * 2 <= 78) return inline;
  const pad = PAD.repeat(depth + 1);
  return `${open}\n${items.map((i) => `${pad}${i},`).join('\n')}\n${PAD.repeat(depth)}${close}`;
}

/** The MapLibre GL JS code that draws the current technique, theme and base map, as the live map does. */
export function snippet(view: View, dark: boolean, theme: string, day: number) {
  const calls: string[] = [];
  let usesLabels = false;
  const sink: Sink = {
    addSource: (id, spec) => calls.push(`map.addSource(${js(id)}, ${js(spec)});`),
    addLayer: (spec, before) => {
      if (before) usesLabels = true;
      calls.push(`map.addLayer(${js(spec)}${before ? ', labels' : ''});`);
    },
  };
  build(sink, view, dark, theme, day, LABELS, 'hexbins.geojson');
  const cam = TECHNIQUES[view].cam as CameraView;
  const camera = [
    `center: ${js(cam.center)}`,
    `zoom: ${cam.zoom}`,
    ...(cam.pitch ? [`pitch: ${cam.pitch}`] : []),
    ...(cam.bearing ? [`bearing: ${cam.bearing}`] : []),
  ];
  const body = [
    ...(usesLabels
      ? [
          '// the first label layer: data goes under the place names',
          "const labels = map.getStyle().layers.find((l) => l.type === 'symbol')?.id;",
          '',
        ]
      : []),
    ...(view === 'hexbin' ? ['// hexbins.geojson: the earthquakes counted into equal hexagons (see Techniques)'] : []),
    ...calls.flatMap((c, i) => (i ? ['', c] : [c])),
  ];
  return [
    "import maplibregl from 'maplibre-gl';",
    '',
    'const map = new maplibregl.Map({',
    "  container: 'map',",
    `  style: ${js(dark ? STYLE.dark : STYLE.positron)},`,
    ...camera.map((c) => `  ${c},`),
    '});',
    '',
    "map.on('load', () => {",
    ...body.map((l) => (l ? `  ${l.replace(/\n/g, '\n  ')}` : '')),
    '});',
  ].join('\n');
}

/** The month starts on the earliest quake; a "day" is 24 hours from there. */
let monthStart = 0;
const dayFilter = (day: number) => [
  'all',
  ['>=', ['get', 'time'], monthStart + day * 864e5],
  ['<', ['get', 'time'], monthStart + (day + 1) * 864e5],
];

/**
 * A live data map for /design-guidelines/: the earthquakes and the base map's own data drawn with
 * the mapping techniques that matter most, in any colour theme, on a light or dark map.
 */
export function LiveDataMap() {
  const container = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>('clusters');
  const [dark, setDark] = useState(false);
  const [theme, setTheme] = useState('Blue');
  const [day, setDay] = useState(0);
  const [days, setDays] = useState(30);
  const [playing, setPlaying] = useState(true);
  const [code, setCode] = useState(false);

  const { map, status, load } = useMapLibre(
    container,
    (lib, el) =>
      new lib.Map({
        container: el,
        style: STYLE.positron,
        center: [150, 10],
        zoom: 1.4,
        cooperativeGestures: true,
        attributionControl: { compact: true },
      }),
    true,
    { park: true },
  );

  // The month's first day, for the time series
  useEffect(() => {
    loadQuakes().then((qs) => {
      const times = qs.map((k) => k.time);
      monthStart = Math.min(...times);
      setDays(Math.max(1, Math.ceil((Math.max(...times) - monthStart) / 864e5)));
    });
  }, []);

  // A new base map (tone): reload the style, then draw on it
  useEffect(() => {
    if (!map) return;
    const onLoad = () => void draw(map, view, dark, theme, day);
    map.once('style.load', onLoad);
    map.setStyle(dark ? STYLE.dark : STYLE.positron, { diff: false });
    return () => {
      map.off('style.load', onLoad);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a new base map reloads the style; view, theme and day changes are drawn by the effects below
  }, [map, dark]);

  // A new technique or theme on the same base map: redraw at once
  useEffect(() => {
    if (!map || !map.isStyleLoaded()) return;
    void draw(map, view, dark, theme, day);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- map and dark changes go through the style reload above, and day steps through the filter effect below
  }, [view, theme]);

  // The time series: step a day at a time, unless the visitor prefers reduced motion or paused it
  useEffect(() => {
    if (view !== 'time' || !playing || prefersReducedMotion()) return;
    const id = window.setInterval(() => setDay((d) => (d + 1) % days), 900);
    return () => window.clearInterval(id);
  }, [view, playing, days]);
  useEffect(() => {
    if (view === 'time' && map?.getLayer('ldm-points')) map.setFilter('ldm-points', dayFilter(day) as never);
  }, [map, view, day]);

  // the map follows its container when the code opens beside it
  useEffect(() => {
    const id = window.setTimeout(() => map?.resize(), 60);
    return () => window.clearTimeout(id);
  }, [map, code]);
  const source = code ? snippet(view, dark, theme, day) : '';

  const r = ramp(theme, dark);
  const scale = (labels: string[]): [string, string][] => [
    [r[1], labels[0]],
    [r[3], labels[1]],
    [r[6], labels[2]],
  ];
  const legend: Record<View, { label: string; steps: [string, string][] }> = {
    pins: { label: 'Earthquake', steps: [[r[4], 'One quake']] },
    bubbles: { label: 'Magnitude (circle area)', steps: scale(['< 3', '4', '6+']) },
    clusters: {
      label: 'Earthquakes per cluster',
      steps: [
        [r[3], '< 50'],
        [r[4], '50–199'],
        [r[6], '200+'],
      ],
    },
    routes: { label: 'Road class', steps: scale(['Minor', 'Primary', 'Motorway']) },
    choropleth: { label: 'Building height', steps: scale(['< 10 m', '20–30 m', '50 m +']) },
    boundaries: {
      label: 'Boundaries',
      steps: [
        [r[5], 'Country'],
        [r[3], 'Region (dashed)'],
      ],
    },
    heatmap: { label: 'Density × magnitude', steps: scale(['Low', '', 'High']) },
    hexbin: { label: 'Earthquakes per hexagon', steps: scale(['1', '8', '64 +']) },
    extrusion: { label: 'Building height', steps: scale(['< 10 m', '20–30 m', '50 m +']) },
    time: { label: `Day ${day + 1} of ${days}`, steps: scale(['< 3', '4', '6+']) },
  };

  return (
    <div className="ml-ldm" data-tone={dark ? 'dark' : 'light'}>
      <div className="ml-ldm__bar">
        <div className="ml-ldm__theme">
          <LiveMenu
            mode={dark ? 'default-dark' : 'default-light'}
            groups={VIEW_GROUPS}
            value={view}
            onChange={(v) => setView(v as View)}
            label="Technique"
            menuLabel="Mapping technique"
            defaultOpen={false}
          />
        </div>
        {/* The colour theme, between the technique and the base map */}
        <div className="ml-ldm__theme">
          <LiveMenu
            mode={dark ? 'default-dark' : 'default-light'}
            groups={THEME_GROUPS}
            value={theme}
            onChange={setTheme}
            label="Colours"
            menuLabel="Colour theme"
            defaultOpen={false}
          />
        </div>
        <div className="ml-segmented" role="group" aria-label="Show code beside the map">
          <button type="button" aria-pressed={!code} onClick={() => setCode(false)}>
            Map
          </button>
          <button type="button" aria-pressed={code} onClick={() => setCode(true)}>
            Map + code
          </button>
        </div>
        <div className="ml-segmented" role="group" aria-label="Base map">
          <button type="button" aria-pressed={!dark} onClick={() => setDark(false)}>
            Light
          </button>
          <button type="button" aria-pressed={dark} onClick={() => setDark(true)}>
            Dark
          </button>
        </div>
      </div>
      <div className="ml-ldm__body" data-code={code || undefined}>
        <div className="ml-ldm__frame">
          <MapFrame ref={container} status={status} load={load} label={TECHNIQUES[view].summary} className="ml-ldm__map" />
          <div className="ml-ldm__legend" data-surface={dark ? 'default-dark' : 'default-light'}>
            <strong>{legend[view].label}</strong>
            <span className="ml-ldm__steps" aria-hidden>
              {legend[view].steps.map(([c, txt], k) => (
                <span key={k}>
                  <i style={{ background: c }} />
                  {txt}
                </span>
              ))}
            </span>
            {view === 'time' && (
              <span className="ml-ldm__time">
                <button type="button" className="ml-ldm__play" onClick={() => setPlaying((p) => !p)} aria-pressed={playing}>
                  {playing ? 'Pause' : 'Play'}
                </button>
                <input
                  type="range"
                  min={0}
                  max={days - 1}
                  value={day}
                  onChange={(e) => {
                    setPlaying(false);
                    setDay(Number(e.target.value));
                  }}
                  aria-label="Day of the month"
                />
              </span>
            )}
          </div>
        </div>
        {code && <CodeBlock className="ml-ldm__code" code={source} lang="js" title="map.js" />}
      </div>
      <p className="ml-ldm__note">
        Live MapLibre GL JS: a month of earthquakes (USGS) and the base map’s own OpenStreetMap data. {TECHNIQUES[view].summary}
        {theme === 'Spectrum (avoid)' &&
          ' The rainbow spectrum has no order people can read, and fails for colour-blind readers: shown only as what not to use.'}
      </p>
    </div>
  );
}
