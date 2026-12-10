/**
 * Runnable source for each "What can you build?" demo: an index.html, main.js and style.css
 * that reproduce the live preview using MapLibre GL JS from a CDN, with no build step.
 * Keep each page in step with its demo's `setup` in demos.ts.
 */

const ML = 'https://unpkg.com/maplibre-gl@6/dist/maplibre-gl';
const IMPORT_ML = `import * as maplibregl from '${ML}.mjs';`;

interface Page {
  /** Complete module script (imports included). */
  js: string;
  /** Page-specific CSS, appended to the base stylesheet. */
  css?: string;
  /** Extra markup after the map container (controls, status line). */
  html?: string;
  /** Extra <link> stylesheets. */
  links?: string[];
}

const BASE_CSS = `html, body {
  margin: 0;
  height: 100%;
  font-family: system-ui, -apple-system, 'Segoe UI', sans-serif;
}
#map {
  position: absolute;
  inset: 0;
}`;

const CONTROLS_CSS = `
/* Option buttons over the map */
.controls {
  position: absolute;
  left: 12px;
  bottom: 32px;
  z-index: 1;
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 4px;
  border-radius: 999px;
  background: rgba(20, 24, 32, 0.75);
  backdrop-filter: blur(10px);
}
.controls button {
  padding: 6px 14px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: #f5f5f7;
  font: inherit;
  font-size: 13px;
  cursor: pointer;
}
.controls button[aria-pressed='true'] {
  background: rgba(255, 255, 255, 0.18);
}`;

const STATUS_CSS = `
/* Status line */
.status {
  position: absolute;
  right: 12px;
  bottom: 32px;
  z-index: 1;
  margin: 0;
  padding: 6px 12px;
  border-radius: 999px;
  background: rgba(20, 24, 32, 0.75);
  color: #f5f5f7;
  font-size: 12px;
}
.status:empty {
  display: none;
}`;

const CONTROLS_HTML = '<div class="controls" aria-label="Demo options"></div>';
const STATUS_HTML = '<p class="ml-status" aria-live="polite"></p>';

/** Shared JS for pages with option buttons. */
const BUTTONS_JS = `
// Takes [label, onClick] pairs. The first button starts selected.
function addButtons(options) {
  const bar = document.querySelector('.controls');
  options.forEach(([label, run], i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = label;
    b.setAttribute('aria-pressed', String(i === 0));
    b.onclick = () => {
      bar.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      run();
    };
    bar.append(b);
  });
}`;

const STATUS_JS = `
const setStatus = (text) => (document.querySelector('.ml-status').textContent = text);`;

const GLYPHS = 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf';
const OMT = "{ type: 'vector', url: 'https://tiles.openfreemap.org/planet' }";

/** The dark base style used by the data demos (same as the site's). */
const DATA_BASE = (bg: string) => `// A clean dark base style for data visualisation
const style = {
  version: 8,
  glyphs: '${GLYPHS}',
  sources: { openmaptiles: ${OMT} },
  layers: [
    { id: 'bg', type: 'background', paint: { 'background-color': '${bg}' } },
    { id: 'water', type: 'fill', source: 'openmaptiles', 'source-layer': 'water', paint: { 'fill-color': '#05080e' } },
    {
      id: 'countries', type: 'line', source: 'openmaptiles', 'source-layer': 'boundary',
      filter: ['==', ['get', 'admin_level'], 2],
      paint: { 'line-color': '#2a3550', 'line-width': 0.8 },
    },
    {
      id: 'roads', type: 'line', source: 'openmaptiles', 'source-layer': 'transportation', minzoom: 5,
      paint: { 'line-color': '#1a2233', 'line-width': ['interpolate', ['linear'], ['zoom'], 5, 0.3, 14, 2] },
    },
    {
      id: 'places', type: 'symbol', source: 'openmaptiles', 'source-layer': 'place',
      filter: ['in', ['get', 'class'], ['literal', ['country', 'city']]],
      layout: {
        'text-field': ['get', 'name:latin'],
        'text-font': ['Noto Sans Regular'],
        'text-size': ['interpolate', ['linear'], ['zoom'], 2, 10, 8, 14],
      },
      paint: { 'text-color': '#6b7a99', 'text-halo-color': '#0b0f17', 'text-halo-width': 1.2 },
    },
  ],
};`;

const NIGHT_SKY = `{
  'sky-color': '#0a1222',
  'horizon-color': '#27406b',
  'fog-color': '#0a1222',
  'sky-horizon-blend': 0.6,
  'horizon-fog-blend': 0.6,
  'fog-ground-blend': 0.4,
  'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 1, 7, 0],
}`;
const DAY_SKY = `{
  'sky-color': '#7fb4ff',
  'horizon-color': '#e8f1ff',
  'fog-color': '#e8f1ff',
  'sky-horizon-blend': 0.5,
  'horizon-fog-blend': 0.7,
  'fog-ground-blend': 0.35,
}`;
// Mapterhorn high-resolution elevation; its TileJSON carries the zoom range and the attribution
const TERRAIN = `{
  type: 'raster-dem',
  url: 'https://tiles.mapterhorn.com/tilejson.json',
}`;
// The same elevation capped at zoom 12, its worldwide depth (for places outside its detailed regions)
const TERRAIN_Z12 = `{
  type: 'raster-dem',
  tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
  encoding: 'terrarium',
  tileSize: 512,
  maxzoom: 12,
  attribution: '© Mapterhorn',
}`;

const EARTHQUAKES = 'https://maplibre.org/maplibre-gl-js/docs/assets/earthquakes.geojson';

const PAGES: Record<string, Page> = {
  vector: {
    html: CONTROLS_HTML,
    css: CONTROLS_CSS,
    js: `${IMPORT_ML}

const STYLES = {
  Liberty: 'https://tiles.openfreemap.org/styles/liberty',
  Positron: 'https://tiles.openfreemap.org/styles/positron',
  Bright: 'https://tiles.openfreemap.org/styles/bright',
  Dark: 'https://tiles.openfreemap.org/styles/dark',
};

const map = new maplibregl.Map({
  container: 'map', // the <div id="map"> in index.html
  maxZoom: 18, // building level
  style: STYLES.Liberty,
  center: [2.3417, 48.8575],
  zoom: 13.4,
  pitch: 35,
  bearing: -12,
});
map.addControl(new maplibregl.NavigationControl(), 'top-right');
${BUTTONS_JS}

// setStyle replaces the whole style at runtime; the camera stays where it is.
addButtons(Object.entries(STYLES).map(([name, url]) => [name, () => map.setStyle(url)]));`,
  },

  cartography: {
    html: CONTROLS_HTML,
    css: CONTROLS_CSS,
    js: `${IMPORT_ML}

// Three themes; every colour in the style reads the current one from global state.
const THEMES = {
  blueprint: { bg: '#0d2346', water: '#08172f', land: '#123060', major: '#ffd166', minor: '#82b4fe', path: '#5a86c8', building: '#1d4380', label: '#e8f1ff', halo: '#0d2346' },
  ink: { bg: '#f4f1ea', water: '#c9d6df', land: '#e7e2d6', major: '#d1495b', minor: '#3d405b', path: '#8d8a83', building: '#d8d1c2', label: '#2b2d42', halo: '#f4f1ea' },
  neon: { bg: '#07070c', water: '#000000', land: '#0f0f1a', major: '#ff2e88', minor: '#00e5ff', path: '#7a5cff', building: '#1b1b2e', label: '#f5f5f7', halo: '#07070c' },
};
const themed = (key) => [
  'match', ['global-state', 'theme'],
  'ink', THEMES.ink[key],
  'neon', THEMES.neon[key],
  THEMES.blueprint[key],
];
// Line widths that grow exponentially with zoom.
const width = (base) => ['interpolate', ['exponential', 1.6], ['zoom'], 10, base * 0.4, 14, base * 2, 18, base * 9];
// ['zoom'] may only be the input of a top-level interpolate or step, so the road class
// is matched inside each zoom stop rather than the other way round.
const roadWidth = [
  'interpolate', ['exponential', 1.6], ['zoom'],
  ...[10, 14, 18].flatMap((z, i) => {
    const k = [0.4, 2, 9][i];
    return [z, ['match', ['get', 'class'], ['motorway', 'trunk'], 1.6 * k, 'primary', 1.2 * k, ['secondary', 'tertiary'], 0.8 * k, 0.45 * k]];
  }),
];

const style = {
  version: 8,
  glyphs: '${GLYPHS}',
  state: { theme: { default: 'blueprint' } },
  sources: { openmaptiles: ${OMT} },
  layers: [
    { id: 'bg', type: 'background', paint: { 'background-color': themed('bg') } },
    { id: 'landuse', type: 'fill', source: 'openmaptiles', 'source-layer': 'landcover', paint: { 'fill-color': themed('land'), 'fill-opacity': 0.6 } },
    { id: 'park', type: 'fill', source: 'openmaptiles', 'source-layer': 'park', paint: { 'fill-color': themed('land') } },
    { id: 'water', type: 'fill', source: 'openmaptiles', 'source-layer': 'water', paint: { 'fill-color': themed('water') } },
    {
      id: 'building', type: 'fill', source: 'openmaptiles', 'source-layer': 'building', minzoom: 13,
      paint: {
        'fill-color': themed('building'),
        'fill-outline-color': themed('minor'),
        'fill-opacity': ['interpolate', ['linear'], ['zoom'], 13, 0, 15, 0.9],
      },
    },
    {
      id: 'paths', type: 'line', source: 'openmaptiles', 'source-layer': 'transportation',
      filter: ['in', ['get', 'class'], ['literal', ['path', 'track']]],
      paint: { 'line-color': themed('path'), 'line-width': width(0.4), 'line-dasharray': [2, 2] },
    },
    {
      id: 'roads', type: 'line', source: 'openmaptiles', 'source-layer': 'transportation',
      filter: ['!', ['in', ['get', 'class'], ['literal', ['path', 'track', 'rail', 'transit']]]],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: {
        'line-color': ['match', ['get', 'class'], ['motorway', 'trunk', 'primary'], themed('major'), themed('minor')],
        'line-width': roadWidth,
      },
    },
    {
      id: 'rail', type: 'line', source: 'openmaptiles', 'source-layer': 'transportation',
      filter: ['==', ['get', 'class'], 'rail'],
      paint: { 'line-color': themed('path'), 'line-width': width(0.5), 'line-dasharray': [0.5, 2] },
    },
    {
      id: 'road-labels', type: 'symbol', source: 'openmaptiles', 'source-layer': 'transportation_name', minzoom: 14,
      layout: { 'symbol-placement': 'line', 'text-field': ['get', 'name:latin'], 'text-font': ['Noto Sans Regular'], 'text-size': 11, 'text-letter-spacing': 0.06 },
      paint: { 'text-color': themed('label'), 'text-halo-color': themed('halo'), 'text-halo-width': 1.5 },
    },
    {
      id: 'place-labels', type: 'symbol', source: 'openmaptiles', 'source-layer': 'place',
      layout: {
        'text-field': ['upcase', ['get', 'name:latin']],
        'text-font': ['Noto Sans Bold'],
        'text-size': ['interpolate', ['linear'], ['zoom'], 10, 11, 16, 15],
        'text-letter-spacing': 0.18,
      },
      paint: { 'text-color': themed('label'), 'text-halo-color': themed('halo'), 'text-halo-width': 2 },
    },
  ],
};

const map = new maplibregl.Map({ container: 'map', maxZoom: 18, style, center: [-0.1015, 51.5125], zoom: 14.2 });
map.addControl(new maplibregl.NavigationControl(), 'top-right');
${BUTTONS_JS}

// Changing one global state value re-themes every layer at once.
addButtons(Object.keys(THEMES).map((t) => [t[0].toUpperCase() + t.slice(1), () => map.setGlobalStateProperty('theme', t)]));`,
  },

  terrain: {
    html: CONTROLS_HTML,
    css: CONTROLS_CSS,
    js: `${IMPORT_ML}

const map = new maplibregl.Map({
  container: 'map', // the <div id="map"> in index.html
  maxZoom: 18, // building level
  style: 'https://tiles.openfreemap.org/styles/liberty',
  center: [7.9632, 46.5776], // Eiger, Mönch & Jungfrau
  zoom: 12.3,
  pitch: 72,
  bearing: 165,
  maxPitch: 85,
});
map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
map.addControl(new maplibregl.TerrainControl({ source: 'terrain', exaggeration: 1.5 }), 'top-right');

map.on('style.load', () => {
  // Elevation tiles drive both the 3D surface and the hillshading.
  map.addSource('terrain', ${TERRAIN});
  map.addSource('hillshade', ${TERRAIN});
  const firstSymbol = map.getStyle().layers.find((l) => l.type === 'symbol')?.id;
  map.addLayer(
    { id: 'hillshade', type: 'hillshade', source: 'hillshade', paint: { 'hillshade-exaggeration': 0.35, 'hillshade-shadow-color': '#4a5a73' } },
    firstSymbol,
  );
  map.setTerrain({ source: 'terrain', exaggeration: 1.5 });
  map.setSky(${DAY_SKY.replace(/\n/g, '\n  ')});
});
${BUTTONS_JS}

addButtons([1.5, 1, 2.5].map((x) => [x + '× elevation', () => map.setTerrain({ source: 'terrain', exaggeration: x })]));`,
  },

  buildings: {
    html: CONTROLS_HTML,
    css: CONTROLS_CSS,
    js: `${IMPORT_ML}

const map = new maplibregl.Map({
  container: 'map', // the <div id="map"> in index.html
  maxZoom: 18, // building level
  style: 'https://tiles.openfreemap.org/styles/liberty', // includes a 'building-3d' fill-extrusion layer
  center: [-73.9857, 40.7484], // Midtown Manhattan
  zoom: 15.6,
  pitch: 62,
  bearing: -24,
});
map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');

// Colour every building by its height with one expression.
const BY_HEIGHT = ['interpolate', ['linear'], ['get', 'render_height'],
  0, '#dfe8f5', 60, '#95befa', 180, '#285daa', 350, '#111725'];

map.on('load', () => {
  map.setPaintProperty('building-3d', 'fill-extrusion-color', BY_HEIGHT);
  map.setPaintProperty('building-3d', 'fill-extrusion-opacity', 0.95);
});
${BUTTONS_JS}

addButtons([
  ['By height', () => map.setPaintProperty('building-3d', 'fill-extrusion-color', BY_HEIGHT)],
  ['Uniform', () => map.setPaintProperty('building-3d', 'fill-extrusion-color', '#e4e4e7')],
]);`,
  },

  globe: {
    html: CONTROLS_HTML,
    css: CONTROLS_CSS,
    js: `${IMPORT_ML}

const map = new maplibregl.Map({
  container: 'map', // the <div id="map"> in index.html
  maxZoom: 18, // building level
  style: 'https://tiles.openfreemap.org/styles/liberty',
  center: [12, 28],
  zoom: 1.5,
});
map.addControl(new maplibregl.NavigationControl(), 'top-right');
map.addControl(new maplibregl.GlobeControl(), 'top-right');

map.on('style.load', () => {
  map.setProjection({ type: 'globe' });
  map.setSky(${NIGHT_SKY.replace(/\n/g, '\n  ')});
});

// Slowly spin the globe until the visitor grabs it.
let interacting = false;
map.on('mousedown', () => (interacting = true));
map.on('touchstart', () => (interacting = true));
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
function spin() {
  if (!interacting && !map.isMoving() && map.getZoom() < 4) {
    const c = map.getCenter();
    map.jumpTo({ center: [c.lng - 0.05, c.lat] });
  }
  requestAnimationFrame(spin);
}
if (!reduced) requestAnimationFrame(spin);
${BUTTONS_JS}

addButtons([
  ['Globe', () => map.setProjection({ type: 'globe' })],
  ['Mercator', () => map.setProjection({ type: 'mercator' })],
]);`,
  },

  satellite: {
    html: CONTROLS_HTML,
    css: CONTROLS_CSS,
    js: `${IMPORT_ML}

const SATELLITE = {
  type: 'raster',
  tiles: ['https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg'],
  tileSize: 256,
  maxzoom: 14,
  attribution: 'EOxCloudless <a href="https://cloudless.eox.at">https://cloudless.eox.at</a> by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016), <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>',
};

// Start from a vector style, keep only its labels, and put Sentinel-2 imagery underneath.
const base = await (await fetch('https://tiles.openfreemap.org/styles/liberty')).json();
const style = {
  ...base,
  sources: { ...base.sources, satellite: SATELLITE, terrain: ${TERRAIN_Z12.replace(/\n/g, '\n  ')} },
  terrain: { source: 'terrain', exaggeration: 1.2 },
  sky: ${DAY_SKY.replace(/\n/g, '\n  ')},
  layers: [
    { id: 'satellite', type: 'raster', source: 'satellite', paint: { 'raster-saturation': 0.1, 'raster-contrast': 0.08 } },
    ...base.layers
      .filter((l) => l.type === 'symbol' && !l.id.includes('shield') && !l.id.includes('one_way'))
      .map((l) => ({
        ...l,
        paint: { ...l.paint, 'text-color': '#ffffff', 'text-halo-color': 'rgba(0,0,0,0.65)', 'text-halo-width': 1.4 },
      })),
  ],
};

const map = new maplibregl.Map({
  container: 'map', // the <div id="map"> in index.html
  maxZoom: 18, // building level
  style,
  center: [-43.2096, -22.9619], // Rio de Janeiro
  zoom: 12.4,
  pitch: 62,
  bearing: 40,
});
map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
${BUTTONS_JS}

const labels = (visibility) =>
  map.getStyle().layers.forEach((l) => l.type === 'symbol' && map.setLayoutProperty(l.id, 'visibility', visibility));
addButtons([
  ['Hybrid', () => labels('visible')],
  ['Imagery only', () => labels('none')],
]);`,
  },

  heatmap: {
    js: `${IMPORT_ML}

${DATA_BASE('#0b0f17')}

const map = new maplibregl.Map({ container: 'map', maxZoom: 18, style, center: [-120, 45], zoom: 2.4 });
map.addControl(new maplibregl.NavigationControl(), 'top-right');

map.on('load', () => {
  map.addSource('earthquakes', { type: 'geojson', data: '${EARTHQUAKES}' });

  // Density surface at low zooms…
  map.addLayer(
    {
      id: 'earthquakes-heat',
      type: 'heatmap',
      source: 'earthquakes',
      maxzoom: 9,
      paint: {
        'heatmap-weight': ['interpolate', ['linear'], ['get', 'mag'], 0, 0, 6, 1],
        'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 0, 1, 9, 3],
        'heatmap-color': ['interpolate', ['linear'], ['heatmap-density'],
          0, 'rgba(40,93,170,0)', 0.2, '#285daa', 0.4, '#82b4fe', 0.6, '#c9b3ff', 0.8, '#ff9fb2', 1, '#fff3c4'],
        'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 0, 2, 9, 20],
        'heatmap-opacity': ['interpolate', ['linear'], ['zoom'], 7, 1, 9, 0],
      },
    },
    'places',
  );

  // …individual points once you zoom in.
  map.addLayer(
    {
      id: 'earthquakes-point',
      type: 'circle',
      source: 'earthquakes',
      minzoom: 7,
      paint: {
        'circle-radius': ['interpolate', ['linear'], ['zoom'],
          7, ['interpolate', ['linear'], ['get', 'mag'], 1, 1, 6, 4],
          16, ['interpolate', ['linear'], ['get', 'mag'], 1, 5, 6, 50]],
        'circle-color': '#82b4fe',
        'circle-stroke-color': '#fff',
        'circle-stroke-width': 1,
        'circle-opacity': ['interpolate', ['linear'], ['zoom'], 7, 0, 8, 1],
      },
    },
    'places',
  );
});`,
  },

  clusters: {
    js: `${IMPORT_ML}

const map = new maplibregl.Map({
  container: 'map', // the <div id="map"> in index.html
  maxZoom: 18, // building level
  style: 'https://tiles.openfreemap.org/styles/positron',
  center: [-103.59, 40.67],
  zoom: 2.6,
});
map.addControl(new maplibregl.NavigationControl(), 'top-right');

map.on('load', () => {
  // Clustering runs on a worker thread.
  map.addSource('quakes', {
    type: 'geojson',
    data: '${EARTHQUAKES}',
    cluster: true,
    clusterMaxZoom: 14,
    clusterRadius: 50,
  });
  map.addLayer({
    id: 'clusters',
    type: 'circle',
    source: 'quakes',
    filter: ['has', 'point_count'],
    paint: {
      'circle-color': ['step', ['get', 'point_count'], '#95befa', 100, '#5b8fe0', 750, '#285daa'],
      'circle-radius': ['step', ['get', 'point_count'], 18, 100, 26, 750, 36],
      'circle-stroke-width': 3,
      'circle-stroke-color': 'rgba(255,255,255,0.85)',
    },
  });
  map.addLayer({
    id: 'cluster-count',
    type: 'symbol',
    source: 'quakes',
    filter: ['has', 'point_count'],
    layout: { 'text-field': '{point_count_abbreviated}', 'text-font': ['Noto Sans Bold'], 'text-size': 12 },
    paint: { 'text-color': ['step', ['get', 'point_count'], '#111725', 100, '#ffffff'] },
  });
  map.addLayer({
    id: 'unclustered',
    type: 'circle',
    source: 'quakes',
    filter: ['!', ['has', 'point_count']],
    paint: { 'circle-color': '#285daa', 'circle-radius': 5, 'circle-stroke-width': 1.5, 'circle-stroke-color': '#fff' },
  });

  // Click a cluster to zoom into it.
  map.on('click', 'clusters', async (e) => {
    const [feature] = map.queryRenderedFeatures(e.point, { layers: ['clusters'] });
    const zoom = await map.getSource('quakes').getClusterExpansionZoom(feature.properties.cluster_id);
    map.easeTo({ center: feature.geometry.coordinates, zoom });
  });
  map.on('mouseenter', 'clusters', () => (map.getCanvas().style.cursor = 'pointer'));
  map.on('mouseleave', 'clusters', () => (map.getCanvas().style.cursor = ''));
});`,
  },

  route: {
    html: CONTROLS_HTML,
    css: CONTROLS_CSS,
    js: `${IMPORT_ML}

${DATA_BASE('#0a0e16')}

const map = new maplibregl.Map({ container: 'map', maxZoom: 18, style, center: [-38, 50], zoom: 2.4, pitch: 20 });
map.addControl(new maplibregl.NavigationControl(), 'top-right');

const LHR = [-0.4543, 51.47];
const JFK = [-73.7781, 40.6413];

/** Points along the great circle between a and b. */
function greatCircle(a, b, steps = 240) {
  const rad = Math.PI / 180;
  const [l1, p1] = [a[0] * rad, a[1] * rad];
  const [l2, p2] = [b[0] * rad, b[1] * rad];
  const d = 2 * Math.asin(Math.sqrt(Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin((l2 - l1) / 2) ** 2));
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const f = i / steps;
    const A = Math.sin((1 - f) * d) / Math.sin(d);
    const B = Math.sin(f * d) / Math.sin(d);
    const x = A * Math.cos(p1) * Math.cos(l1) + B * Math.cos(p2) * Math.cos(l2);
    const y = A * Math.cos(p1) * Math.sin(l1) + B * Math.cos(p2) * Math.sin(l2);
    const z = A * Math.sin(p1) + B * Math.sin(p2);
    pts.push([Math.atan2(y, x) / rad, Math.atan2(z, Math.sqrt(x * x + y * y)) / rad]);
  }
  return pts;
}
function bearing(a, b) {
  const rad = Math.PI / 180;
  const y = Math.sin((b[0] - a[0]) * rad) * Math.cos(b[1] * rad);
  const x = Math.cos(a[1] * rad) * Math.sin(b[1] * rad) - Math.sin(a[1] * rad) * Math.cos(b[1] * rad) * Math.cos((b[0] - a[0]) * rad);
  return (Math.atan2(y, x) / rad + 360) % 360;
}
const line = (coordinates) => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates } });
const point = (coordinates, properties = {}) => ({ type: 'Feature', properties, geometry: { type: 'Point', coordinates } });

const arc = greatCircle(LHR, JFK);
let follow = false;

map.on('style.load', () => {
  map.setProjection({ type: 'globe' });
  map.setSky(${NIGHT_SKY.replace(/\n/g, '\n  ')});
});

map.on('load', () => {
  map.addSource('route-full', { type: 'geojson', data: line(arc) });
  map.addSource('route', { type: 'geojson', data: line(arc.slice(0, 2)) });
  map.addSource('plane', { type: 'geojson', data: point(arc[0]) });
  map.addSource('airports', {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: [point(LHR, { name: 'London' }), point(JFK, { name: 'New York' })] },
  });
  map.addLayer({ id: 'route-ghost', type: 'line', source: 'route-full', paint: { 'line-color': '#82b4fe', 'line-opacity': 0.18, 'line-width': 1.5, 'line-dasharray': [2, 2] } });
  map.addLayer({ id: 'route-glow', type: 'line', source: 'route', paint: { 'line-color': '#82b4fe', 'line-width': 8, 'line-blur': 6, 'line-opacity': 0.5 } });
  map.addLayer({ id: 'route-line', type: 'line', source: 'route', layout: { 'line-cap': 'round' }, paint: { 'line-color': '#dbe9ff', 'line-width': 2.2 } });
  map.addLayer({ id: 'airports', type: 'circle', source: 'airports', paint: { 'circle-radius': 4, 'circle-color': '#0a0e16', 'circle-stroke-color': '#82b4fe', 'circle-stroke-width': 2 } });
  map.addLayer({
    id: 'airport-labels', type: 'symbol', source: 'airports',
    layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Bold'], 'text-size': 12, 'text-offset': [0, 1.2], 'text-anchor': 'top' },
    paint: { 'text-color': '#dbe9ff', 'text-halo-color': '#0a0e16', 'text-halo-width': 1.5 },
  });
  map.addLayer({ id: 'plane-halo', type: 'circle', source: 'plane', paint: { 'circle-radius': 14, 'circle-color': '#82b4fe', 'circle-opacity': 0.25, 'circle-blur': 0.6 } });
  map.addLayer({ id: 'plane', type: 'circle', source: 'plane', paint: { 'circle-radius': 5, 'circle-color': '#ffffff' } });

  // Animate the flight; optionally ride along with the camera.
  const DURATION = 9000;
  let start = performance.now();
  function frame(now) {
    let t = (now - start) / DURATION;
    if (t > 1.25) {
      start = now;
      t = 0;
    }
    const p = Math.min(1, t);
    const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    const i = Math.max(1, Math.floor(eased * (arc.length - 1)));
    map.getSource('route').setData(line(arc.slice(0, i + 1)));
    map.getSource('plane').setData(point(arc[i]));
    if (follow) {
      const next = arc[Math.min(arc.length - 1, i + 6)];
      map.jumpTo({ center: arc[i], zoom: 4.2, pitch: 58, bearing: bearing(arc[i], next) });
    }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
});
${BUTTONS_JS}

addButtons([
  ['Overview', () => {
    follow = false;
    map.easeTo({ center: [-38, 50], zoom: 2.4, pitch: 20, bearing: 0, duration: 1500 });
  }],
  ['Follow flight', () => (follow = true)],
]);`,
  },

  'directions-basic': {
    html: CONTROLS_HTML + '\n' + STATUS_HTML,
    css: CONTROLS_CSS + '\n' + STATUS_CSS,
    js: `${IMPORT_ML}

const map = new maplibregl.Map({
  container: 'map', // the <div id="map"> in index.html
  maxZoom: 18, // building level
  style: 'https://tiles.openfreemap.org/styles/positron',
  center: [2.3266, 48.8605],
  zoom: 13.4,
});
map.addControl(new maplibregl.NavigationControl(), 'top-right');
${STATUS_JS}

const TRIPS = [
  { label: 'Louvre → Eiffel Tower', from: [2.3376, 48.8606], to: [2.2945, 48.8584], names: ['Louvre', 'Eiffel Tower'] },
  { label: 'Notre-Dame → Sacré-Cœur', from: [2.3499, 48.853], to: [2.3431, 48.8867], names: ['Notre-Dame', 'Sacré-Cœur'] },
  { label: 'Bastille → Arc de Triomphe', from: [2.3691, 48.8532], to: [2.295, 48.8738], names: ['Bastille', 'Arc de Triomphe'] },
];
const line = (coordinates) => ({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates } });
const point = (coordinates, properties) => ({ type: 'Feature', properties, geometry: { type: 'Point', coordinates } });

map.on('load', () => {
  map.addSource('trip', { type: 'geojson', data: line([]) });
  map.addSource('trip-ends', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer({
    id: 'trip-casing', type: 'line', source: 'trip',
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': '#1a3f7a', 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 6, 16, 14] },
  });
  map.addLayer({
    id: 'trip-line', type: 'line', source: 'trip',
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': '#3b82f6', 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 3.5, 16, 9] },
  });
  map.addLayer({
    id: 'trip-ends', type: 'circle', source: 'trip-ends',
    paint: {
      'circle-radius': 7,
      'circle-color': ['match', ['get', 'end'], 'start', '#ffffff', '#e5484d'],
      'circle-stroke-color': ['match', ['get', 'end'], 'start', '#1a3f7a', '#ffffff'],
      'circle-stroke-width': 3,
    },
  });
  map.addLayer({
    id: 'trip-labels', type: 'symbol', source: 'trip-ends',
    layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Bold'], 'text-size': 12, 'text-offset': [0, 1.3], 'text-anchor': 'top' },
    paint: { 'text-color': '#1d1d1f', 'text-halo-color': '#ffffff', 'text-halo-width': 1.6 },
  });
  show(TRIPS[0]);
});

let raf = 0;
async function show(trip) {
  cancelAnimationFrame(raf);
  map.getSource('trip').setData(line([]));
  map.getSource('trip-ends').setData({
    type: 'FeatureCollection',
    features: [point(trip.from, { end: 'start', name: trip.names[0] }), point(trip.to, { end: 'end', name: trip.names[1] })],
  });
  setStatus('Finding a route…');

  // Any routing API works; this uses the public OSRM demo server (light use only).
  const url = 'https://router.project-osrm.org/route/v1/driving/' +
    trip.from.join(',') + ';' + trip.to.join(',') + '?overview=full&geometries=geojson';
  const { routes } = await (await fetch(url)).json();
  const route = routes[0];
  const coords = route.geometry.coordinates;
  setStatus((route.distance / 1000).toFixed(1) + ' km · ' + Math.round(route.duration / 60) + ' min by car');

  // Frame the whole route, then draw it from start to finish.
  const bounds = coords.reduce((b, c) => b.extend(c), new maplibregl.LngLatBounds(coords[0], coords[0]));
  map.fitBounds(bounds, { padding: 70, duration: 1400 });
  const t0 = performance.now();
  function frame(now) {
    const p = Math.min(1, (now - t0) / 2200);
    const e = 1 - (1 - p) ** 3;
    map.getSource('trip').setData(line(coords.slice(0, Math.max(2, Math.ceil(e * coords.length)))));
    if (p < 1) raf = requestAnimationFrame(frame);
  }
  raf = requestAnimationFrame(frame);
}
${BUTTONS_JS}

addButtons(TRIPS.map((t) => [t.label, () => show(t)]));`,
  },

  'directions-plugin': {
    html: CONTROLS_HTML + '\n' + STATUS_HTML,
    css: CONTROLS_CSS + '\n' + STATUS_CSS,
    js: `${IMPORT_ML}
import MapLibreGlDirections from 'https://esm.sh/@maplibre/maplibre-gl-directions@0.10.1';

const map = new maplibregl.Map({
  container: 'map', // the <div id="map"> in index.html
  maxZoom: 18, // building level
  style: 'https://tiles.openfreemap.org/styles/liberty',
  center: [13.3925, 52.5163], // Berlin
  zoom: 13.6,
});
map.addControl(new maplibregl.NavigationControl(), 'top-right');
${STATUS_JS}

const START = [
  [13.3777, 52.5163], // Brandenburg Gate
  [13.4013, 52.5186], // Museum Island
  [13.4132, 52.5219], // Alexanderplatz
];

map.on('load', () => {
  // Uses the public OSRM demo server by default; pass { api, profile } for your own.
  const directions = new MapLibreGlDirections(map, { requestTimeout: 8000 });
  directions.interactive = true; // click to add stops, drag the line to reroute

  directions.on('fetchroutesstart', () => setStatus('Routing…'));
  directions.on('fetchroutesend', (e) => {
    const route = e.data?.directions?.routes?.[0];
    setStatus(route
      ? (route.distance / 1000).toFixed(1) + ' km · ' + Math.round(route.duration / 60) + ' min · click to add a stop, drag to reroute'
      : 'Routing service unavailable');
  });
  directions.setWaypoints(START);

  addButtons([
    ['Reset stops', () => {
      directions.setWaypoints(START);
      map.easeTo({ center: [13.3925, 52.5163], zoom: 13.6, duration: 900 });
    }],
    ['Clear', () => directions.setWaypoints([])],
  ]);
});
${BUTTONS_JS}`,
  },

  geocoder: {
    html: CONTROLS_HTML + '\n' + STATUS_HTML,
    css: CONTROLS_CSS + '\n' + STATUS_CSS,
    links: ['https://unpkg.com/@maplibre/maplibre-gl-geocoder@1.9.4/dist/maplibre-gl-geocoder.css'],
    js: `${IMPORT_ML}
import MaplibreGeocoder from 'https://esm.sh/@maplibre/maplibre-gl-geocoder@1.9.4';

const map = new maplibregl.Map({
  container: 'map', // the <div id="map"> in index.html
  maxZoom: 18, // building level
  style: 'https://tiles.openfreemap.org/styles/liberty',
  center: [2.3488, 48.8534],
  zoom: 11.5,
});
map.addControl(new maplibregl.NavigationControl(), 'top-right');
${STATUS_JS}

// The geocoder plugin works with any geocoding API. This adapter uses Photon (photon.komoot.io),
// an open geocoder over OpenStreetMap data that supports search-as-you-type and reverse lookups.
const PHOTON = 'https://photon.komoot.io';

// Photon returns GeoJSON points; the plugin wants a name ("place_name") and a centre for each.
const toResults = (features) => ({
  type: 'FeatureCollection',
  features: features.map((f) => {
    const p = f.properties;
    const title = p.name || [p.housenumber, p.street].filter(Boolean).join(' ');
    return {
      ...f,
      text: title,
      place_name: [title, p.city, p.state, p.country].filter(Boolean).join(', '),
      center: f.geometry.coordinates,
    };
  }),
});

const geocoderApi = {
  // Called as you type: results nearest the map's centre come first.
  forwardGeocode: async ({ query }) => {
    const { lng, lat } = map.getCenter();
    const url = \`\${PHOTON}/api/?q=\${encodeURIComponent(query)}&lon=\${lng}&lat=\${lat}&limit=6\`;
    return toResults((await (await fetch(url)).json()).features);
  },
  // Called when you type coordinates such as "48.86, 2.34".
  reverseGeocode: async ({ query: [lon, lat] }) => {
    return toResults((await (await fetch(\`\${PHOTON}/reverse?lon=\${lon}&lat=\${lat}\`)).json()).features);
  },
};

const geocoder = new MaplibreGeocoder(geocoderApi, {
  maplibregl,
  placeholder: 'Search places and addresses',
  showResultsWhileTyping: true, // autocomplete
  minLength: 3,
  reverseGeocode: true,
  marker: { color: '#285daa' }, // a pin on the chosen place
  // Suggestions are drawn as HTML, so escape the place names that come back from the API.
  render: (item) => {
    const esc = (x) => String(x ?? '').replace(/[&<>"]/g, (ch) => '&#' + ch.charCodeAt(0) + ';');
    return '<div><strong>' + esc(item.text) + '</strong><br><small>' + esc(item.place_name) + '</small></div>';
  },
});
map.addControl(geocoder, 'top-left');
geocoder.on('result', ({ result }) => setStatus(result.place_name));

// Click anywhere on the map to see the address there (reverse geocoding). The popup is attached
// to the marker, so it opens above the pin instead of covering it.
const pin = new maplibregl.Marker({ color: '#285daa' });
map.on('click', async ({ lngLat }) => {
  const { features } = await (await fetch(\`\${PHOTON}/reverse?lon=\${lngLat.lng}&lat=\${lngLat.lat}\`)).json();
  if (!features.length) return setStatus('No address here');
  const { name, housenumber, street, city } = features[0].properties;
  const text = [name || [housenumber, street].filter(Boolean).join(' '), city].filter(Boolean).join(', ');
  pin.setLngLat(lngLat).setPopup(new maplibregl.Popup({ closeButton: false }).setText(text)).addTo(map);
  if (!pin.getPopup().isOpen()) pin.togglePopup();
  setStatus(text);
});
setStatus('© OpenStreetMap contributors');
${BUTTONS_JS}

addButtons([
  ['Louvre', () => geocoder.query('Musée du Louvre, Paris')],
  ['Central Park', () => geocoder.query('Central Park, New York')],
  ['Kyoto', () => geocoder.query('Kyoto, Japan')],
]);`,
  },

  realtime: {
    html: STATUS_HTML,
    css: STATUS_CSS,
    js: `${IMPORT_ML}

${DATA_BASE('#0a0e16')}

const map = new maplibregl.Map({ container: 'map', maxZoom: 18, style, center: [165, 12], zoom: 1.35 });
map.addControl(new maplibregl.NavigationControl(), 'top-right');
${STATUS_JS}

map.on('style.load', () => {
  map.setProjection({ type: 'globe' });
  map.setSky(${NIGHT_SKY.replace(/\n/g, '\n  ')});
});

map.on('load', () => {
  map.addSource('live', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  // Events from the last 3 hours pulse…
  map.addLayer({
    id: 'live-pulse', type: 'circle', source: 'live',
    filter: ['<', ['get', 'ageH'], 3],
    paint: { 'circle-radius': 10, 'circle-color': '#ff6b8a', 'circle-opacity': 0.4, 'circle-blur': 0.4 },
  });
  // …and every event is sized by magnitude, coloured by age.
  map.addLayer({
    id: 'live-dots', type: 'circle', source: 'live',
    paint: {
      'circle-radius': ['interpolate', ['linear'], ['coalesce', ['get', 'mag'], 0], 0, 2, 3, 4, 6, 12],
      'circle-color': ['interpolate', ['linear'], ['get', 'ageH'], 0, '#ff6b8a', 6, '#ffb86b', 24, '#82b4fe'],
      'circle-stroke-color': '#0a0e16',
      'circle-stroke-width': 1,
      'circle-opacity': 0.9,
    },
  });

  // Live USGS feed for the past 24 hours, refreshed every minute.
  async function refresh() {
    const res = await fetch('https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson', { cache: 'no-store' });
    const data = await res.json();
    const now = Date.now();
    data.features.forEach((f) => (f.properties.ageH = (now - f.properties.time) / 3.6e6));
    map.getSource('live').setData(data);
    setStatus(data.features.length.toLocaleString() + ' earthquakes in the past 24 h · updated ' +
      new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  }
  refresh();
  setInterval(refresh, 60_000);

  function pulse(now) {
    const k = (now % 1800) / 1800;
    map.setPaintProperty('live-pulse', 'circle-radius', 6 + k * 22);
    map.setPaintProperty('live-pulse', 'circle-opacity', 0.5 * (1 - k));
    requestAnimationFrame(pulse);
  }
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) requestAnimationFrame(pulse);

  const popup = new maplibregl.Popup({ closeButton: false, offset: 10 });
  map.on('click', 'live-dots', (e) => {
    const p = e.features[0].properties;
    const el = document.createElement('div');
    el.innerHTML = '<strong></strong><div></div><div style="opacity:.6"></div>';
    el.children[0].textContent = 'M ' + Number(p.mag).toFixed(1);
    el.children[1].textContent = p.place;
    el.children[2].textContent = Number(p.ageH).toFixed(1) + ' h ago';
    popup.setLngLat(e.lngLat).setDOMContent(el).addTo(map);
  });
});`,
  },

  model: {
    js: `${IMPORT_ML}
import * as THREE from 'https://esm.sh/three@0.187.0';
import { GLTFLoader } from 'https://esm.sh/three@0.187.0/examples/jsm/loaders/GLTFLoader.js';

const ORIGIN = [148.9819, -35.39847]; // Canberra

const map = new maplibregl.Map({
  container: 'map', // the <div id="map"> in index.html
  maxZoom: 18, // building level
  style: 'https://tiles.openfreemap.org/styles/liberty',
  center: ORIGIN,
  zoom: 18.2,
  pitch: 60,
  bearing: -20,
  canvasContextAttributes: { antialias: true },
});
map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');

// Where the model sits, in MapLibre's mercator units.
const mc = maplibregl.MercatorCoordinate.fromLngLat(ORIGIN, 0);
const scale = mc.meterInMercatorCoordinateUnits();

// A custom layer shares MapLibre's WebGL context, so Three.js draws in map coordinates.
const modelLayer = {
  id: 'three-model',
  type: 'custom',
  renderingMode: '3d',
  onAdd(map, gl) {
    this.camera = new THREE.Camera();
    this.scene = new THREE.Scene();
    const sun = new THREE.DirectionalLight(0xffffff, 2.2);
    sun.position.set(0, -70, 100).normalize();
    const fill = new THREE.DirectionalLight(0xbcd4ff, 1.2);
    fill.position.set(0, 70, 100).normalize();
    this.scene.add(sun, fill, new THREE.AmbientLight(0xffffff, 0.6));
    new GLTFLoader().load('https://maplibre.org/maplibre-gl-js/docs/assets/34M_17/34M_17.gltf', (gltf) => {
      this.scene.add(gltf.scene);
      map.triggerRepaint();
    });
    this.map = map;
    this.renderer = new THREE.WebGLRenderer({ canvas: map.getCanvas(), context: gl, antialias: true });
    this.renderer.autoClear = false;
  },
  render(gl, args) {
    const rotate = new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(1, 0, 0), Math.PI / 2);
    const place = new THREE.Matrix4()
      .makeTranslation(mc.x, mc.y, mc.z)
      .scale(new THREE.Vector3(scale, -scale, scale))
      .multiply(rotate);
    const m = new THREE.Matrix4().fromArray(args.defaultProjectionData.mainMatrix);
    this.camera.projectionMatrix = m.multiply(place);
    this.renderer.resetState();
    this.renderer.render(this.scene, this.camera);
  },
};

map.on('style.load', () => map.addLayer(modelLayer));

// Slow orbit until the visitor takes over.
let interacting = false;
map.on('mousedown', () => (interacting = true));
map.on('touchstart', () => (interacting = true));
function orbit() {
  if (!interacting && !map.isMoving()) map.setBearing(map.getBearing() + 0.08);
  requestAnimationFrame(orbit);
}
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) requestAnimationFrame(orbit);`,
  },
};

export interface FullSource {
  html: string;
  js: string;
  css: string;
  /** Everything inlined into one file, for download. */
  single: string;
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** The complete project for a demo, or null if it has no full page. */
export function fullSource(id: string, title: string): FullSource | null {
  const page = PAGES[id];
  if (!page) return null;
  const css = BASE_CSS + (page.css ?? '');
  const links = [`${ML}.css`, ...(page.links ?? [])];
  const guide = (single: boolean) => `<!--
  ${esc(title)} — a MapLibre GL JS demo from maplibre.org

  How to run it
    ${single ? 'Open this file in a browser (double-click it). Nothing to install, no build step.' : 'Serve this folder and open index.html, e.g.  npx serve .  (modules need http://, not file://).'}
    It loads MapLibre GL JS from a CDN and uses free, key-less map data (OpenFreeMap tiles).

  Where to change things
    ${single ? 'The <script type="module"> block below holds all the code; the <style> block the layout.' : 'main.js holds all the code; style.css the layout.'}
    The map is created in  new maplibregl.Map({ ... }).  Change its centre, zoom or style URL there.

  Learn more
    Docs:      https://maplibre.org/maplibre-gl-js/docs/
    Examples:  https://maplibre.org/maplibre-gl-js/docs/examples/
-->
`;
  const head = (styles: string, single = false) => `<!doctype html>
${guide(single)}<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${esc(title)} · MapLibre GL JS</title>
${links.map((l) => `    <link rel="stylesheet" href="${l}" />`).join('\n')}
${styles}
  </head>
  <body>
    <div id="map"></div>${page.html ? '\n    ' + page.html.split('\n').join('\n    ') : ''}`;
  const indent = (s: string, n: number) => s.replace(/^(?=.)/gm, ' '.repeat(n));
  const html = `${head('    <link rel="stylesheet" href="style.css" />')}
    <script type="module" src="main.js"></script>
  </body>
</html>
`;
  const single = `${head(`    <style>\n${indent(css, 6)}\n    </style>`, true)}
    <script type="module">
${indent(page.js, 6)}
    </script>
  </body>
</html>
`;
  return { html, js: page.js + '\n', css: css + '\n', single };
}
