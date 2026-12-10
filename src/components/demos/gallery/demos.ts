import type {
  StyleSpecification,
  LayerSpecification,
  GeoJSONSource,
  CustomLayerInterface,
  FilterSpecification,
} from 'maplibre-gl';
import type { CameraView, MapLibre, MLMap } from '@/lib/maplibre';
import { describeStep, formatDistance, stepArrow, type OsrmStep } from './directionsSteps';
import { kind, reverseUrl, searchUrl, subtitle, title, toCarmen, type PhotonFeature, type PhotonProps } from './photon';
import {
  DAY_SKY,
  FONT,
  FONT_BOLD,
  GLYPHS,
  NIGHT_SKY,
  SATELLITE_SOURCE,
  STYLE,
  MAPTERHORN_Z12_SOURCE,
  withTerrain,
} from '@/lib/mapStyles';

/**
 * The directions plugin's default layers, simplified: one marker per stop (green start, red
 * destination, blue stops in between, white ring) and a MapLibre-blue route. The plugin's helper
 * "snapped to the road" points and dashed snap lines stay (they are interactive) but are invisible.
 */
function directionsLayers(layers: LayerSpecification[]): LayerSpecification[] {
  const stop = ['match', ['get', 'category'], 'ORIGIN', '#16a34a', 'DESTINATION', '#dc2626', '#2f7bf6'];
  return layers.map((l) => {
    const paint = ('paint' in l ? l.paint : {}) as Record<string, unknown>;
    const id = l.id;
    if (/-routeline(-casing)?$/.test(id) && !id.includes('-alt-'))
      return { ...l, paint: { ...paint, 'line-color': '#285daa' } } as LayerSpecification;
    if (/-alt-routeline(-casing)?$/.test(id)) return { ...l, paint: { ...paint, 'line-color': '#8e8e93' } } as LayerSpecification;
    if (/-waypoint-casing$/.test(id))
      return { ...l, paint: { ...paint, 'circle-color': '#ffffff', 'circle-opacity': 1 } } as LayerSpecification;
    if (/-waypoint$/.test(id)) return { ...l, paint: { ...paint, 'circle-color': stop } } as LayerSpecification;
    if (/-snappoint(-casing)?$/.test(id)) return { ...l, paint: { ...paint, 'circle-opacity': 0 } } as LayerSpecification;
    if (/-snapline$/.test(id)) return { ...l, paint: { ...paint, 'line-opacity': 0 } } as LayerSpecification;
    return l;
  });
}

export interface DemoOption {
  label: string;
  run: (map: MLMap) => void;
}
interface DemoContext {
  map: MLMap;
  ml: MapLibre;
  reduced: boolean;
  setStatus: (text: string) => void;
}
interface DemoRuntime {
  cleanup?: () => void;
  options?: DemoOption[];
}
interface Demo {
  id: string;
  title: string;
  blurb: string;
  example: string;
  exampleLabel: string;
  code: string;
  style: string | StyleSpecification;
  transform?: (style: StyleSpecification) => StyleSpecification;
  camera: CameraView;
  options?: DemoOption[];
  setup?: (ctx: DemoContext) => DemoRuntime | void;
}

const EARTHQUAKES = 'https://maplibre.org/maplibre-gl-js/docs/assets/earthquakes.geojson';
const USGS_DAY = 'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson';

/* ---------- helpers ---------- */

function greatCircle(a: [number, number], b: [number, number], steps = 240): [number, number][] {
  const rad = Math.PI / 180;
  const [l1, p1] = [a[0] * rad, a[1] * rad];
  const [l2, p2] = [b[0] * rad, b[1] * rad];
  const d = 2 * Math.asin(Math.sqrt(Math.sin((p2 - p1) / 2) ** 2 + Math.cos(p1) * Math.cos(p2) * Math.sin((l2 - l1) / 2) ** 2));
  const pts: [number, number][] = [];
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

function bearing(a: [number, number], b: [number, number]) {
  const rad = Math.PI / 180;
  const y = Math.sin((b[0] - a[0]) * rad) * Math.cos(b[1] * rad);
  const x =
    Math.cos(a[1] * rad) * Math.sin(b[1] * rad) - Math.sin(a[1] * rad) * Math.cos(b[1] * rad) * Math.cos((b[0] - a[0]) * rad);
  return (Math.atan2(y, x) / rad + 360) % 360;
}

const line = (coordinates: [number, number][]) => ({
  type: 'Feature' as const,
  properties: {},
  geometry: { type: 'LineString' as const, coordinates },
});
const point = (coordinates: [number, number]) => ({
  type: 'Feature' as const,
  properties: {},
  geometry: { type: 'Point' as const, coordinates },
});

/** A clean dark base for data visualisation. */
function dataBase(bg = '#0b0f17'): StyleSpecification {
  return {
    version: 8,
    glyphs: GLYPHS,
    sources: { openmaptiles: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' } },
    layers: [
      { id: 'bg', type: 'background', paint: { 'background-color': bg } },
      { id: 'water', type: 'fill', source: 'openmaptiles', 'source-layer': 'water', paint: { 'fill-color': '#05080e' } },
      {
        id: 'countries',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'boundary',
        filter: ['==', ['get', 'admin_level'], 2],
        paint: { 'line-color': '#2a3550', 'line-width': 0.8 },
      },
      {
        id: 'roads',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        minzoom: 5,
        paint: { 'line-color': '#1a2233', 'line-width': ['interpolate', ['linear'], ['zoom'], 5, 0.3, 14, 2] },
      },
      {
        id: 'places',
        type: 'symbol',
        source: 'openmaptiles',
        'source-layer': 'place',
        filter: ['in', ['get', 'class'], ['literal', ['country', 'city']]],
        layout: {
          'text-field': ['get', 'name:latin'],
          'text-font': FONT,
          'text-size': ['interpolate', ['linear'], ['zoom'], 2, 10, 8, 14],
        },
        paint: { 'text-color': '#6b7a99', 'text-halo-color': '#0b0f17', 'text-halo-width': 1.2 },
      },
    ],
  };
}

/* ---------- Advanced cartography: a style built entirely from expressions + global state ---------- */

const THEMES = {
  blueprint: {
    bg: '#0d2346',
    water: '#08172f',
    land: '#123060',
    major: '#ffd166',
    minor: '#82b4fe',
    path: '#5a86c8',
    building: '#1d4380',
    label: '#e8f1ff',
    halo: '#0d2346',
  },
  ink: {
    bg: '#f4f1ea',
    water: '#c9d6df',
    land: '#e7e2d6',
    major: '#d1495b',
    minor: '#3d405b',
    path: '#8d8a83',
    building: '#d8d1c2',
    label: '#2b2d42',
    halo: '#f4f1ea',
  },
  neon: {
    bg: '#07070c',
    water: '#000000',
    land: '#0f0f1a',
    major: '#ff2e88',
    minor: '#00e5ff',
    path: '#7a5cff',
    building: '#1b1b2e',
    label: '#f5f5f7',
    halo: '#07070c',
  },
};
type ThemeName = keyof typeof THEMES;
const themed = (key: keyof (typeof THEMES)['ink']) =>
  [
    'match',
    ['global-state', 'theme'],
    'ink',
    THEMES.ink[key],
    'neon',
    THEMES.neon[key],
    THEMES.blueprint[key],
  ] as unknown as string;

export function cartographyStyle(): StyleSpecification {
  const width = (base: number) =>
    ['interpolate', ['exponential', 1.6], ['zoom'], 10, base * 0.4, 14, base * 2, 18, base * 9] as unknown as number;
  return {
    version: 8,
    glyphs: GLYPHS,
    state: { theme: { default: 'blueprint' } },
    sources: { openmaptiles: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' } },
    layers: [
      { id: 'bg', type: 'background', paint: { 'background-color': themed('bg') } },
      {
        id: 'landuse',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'landcover',
        paint: { 'fill-color': themed('land'), 'fill-opacity': 0.6 },
      },
      { id: 'park', type: 'fill', source: 'openmaptiles', 'source-layer': 'park', paint: { 'fill-color': themed('land') } },
      { id: 'water', type: 'fill', source: 'openmaptiles', 'source-layer': 'water', paint: { 'fill-color': themed('water') } },
      {
        id: 'building',
        type: 'fill',
        source: 'openmaptiles',
        'source-layer': 'building',
        minzoom: 13,
        paint: {
          'fill-color': themed('building'),
          'fill-outline-color': themed('minor'),
          'fill-opacity': ['interpolate', ['linear'], ['zoom'], 13, 0, 15, 0.9],
        },
      },
      {
        id: 'paths',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: ['in', ['get', 'class'], ['literal', ['path', 'track']]],
        paint: { 'line-color': themed('path'), 'line-width': width(0.4), 'line-dasharray': [2, 2] },
      },
      {
        id: 'roads',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: ['!', ['in', ['get', 'class'], ['literal', ['path', 'track', 'rail', 'transit']]]],
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': ['match', ['get', 'class'], ['motorway', 'trunk', 'primary'], themed('major'), themed('minor')],
          // ["zoom"] is only valid as the input of a top-level interpolate/step, so interpolate on
          // the outside and match the road class at each zoom stop.
          'line-width': [
            'interpolate',
            ['exponential', 1.6],
            ['zoom'],
            ...[10, 14, 18].flatMap((z, i) => {
              const k = [0.4, 2, 9][i];
              return [
                z,
                [
                  'match',
                  ['get', 'class'],
                  ['motorway', 'trunk'],
                  1.6 * k,
                  'primary',
                  1.2 * k,
                  ['secondary', 'tertiary'],
                  0.8 * k,
                  0.45 * k,
                ],
              ];
            }),
          ] as unknown as number,
        },
      },
      {
        id: 'rail',
        type: 'line',
        source: 'openmaptiles',
        'source-layer': 'transportation',
        filter: ['==', ['get', 'class'], 'rail'],
        paint: { 'line-color': themed('path'), 'line-width': width(0.5), 'line-dasharray': [0.5, 2] },
      },
      {
        id: 'road-labels',
        type: 'symbol',
        source: 'openmaptiles',
        'source-layer': 'transportation_name',
        minzoom: 14,
        layout: {
          'symbol-placement': 'line',
          'text-field': ['get', 'name:latin'],
          'text-font': FONT,
          'text-size': 11,
          'text-letter-spacing': 0.06,
        },
        paint: { 'text-color': themed('label'), 'text-halo-color': themed('halo'), 'text-halo-width': 1.5 },
      },
      {
        id: 'place-labels',
        type: 'symbol',
        source: 'openmaptiles',
        'source-layer': 'place',
        layout: {
          'text-field': ['upcase', ['get', 'name:latin']],
          'text-font': FONT_BOLD,
          'text-size': ['interpolate', ['linear'], ['zoom'], 10, 11, 16, 15],
          'text-letter-spacing': 0.18,
        },
        paint: { 'text-color': themed('label'), 'text-halo-color': themed('halo'), 'text-halo-width': 2 },
      },
    ],
  };
}

/* ---------- Custom 3D model (Three.js custom layer, mercator) ---------- */

function modelLayer(ml: MapLibre, origin: [number, number]): CustomLayerInterface {
  type Three = typeof import('three');
  let THREE: Three;
  let renderer: import('three').WebGLRenderer;
  let scene: import('three').Scene;
  let camera: import('three').Camera;
  let map: MLMap;
  const mc = ml.MercatorCoordinate.fromLngLat(origin, 0);
  const scale = mc.meterInMercatorCoordinateUnits();
  return {
    id: 'three-model',
    type: 'custom',
    renderingMode: '3d',
    async onAdd(m, gl) {
      map = m;
      THREE = await import('three');
      const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js');
      camera = new THREE.Camera();
      scene = new THREE.Scene();
      const sun = new THREE.DirectionalLight(0xffffff, 2.2);
      sun.position.set(0, -70, 100).normalize();
      scene.add(sun);
      const fill = new THREE.DirectionalLight(0xbcd4ff, 1.2);
      fill.position.set(0, 70, 100).normalize();
      scene.add(fill);
      scene.add(new THREE.AmbientLight(0xffffff, 0.6));
      new GLTFLoader().load('https://maplibre.org/maplibre-gl-js/docs/assets/34M_17/34M_17.gltf', (gltf) => {
        scene.add(gltf.scene);
        map.triggerRepaint();
      });
      renderer = new THREE.WebGLRenderer({ canvas: map.getCanvas(), context: gl as WebGL2RenderingContext, antialias: true });
      renderer.autoClear = false;
    },
    render(_gl, args) {
      if (!renderer) return;
      const rot = new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(1, 0, 0), Math.PI / 2);
      const l = new THREE.Matrix4()
        .makeTranslation(mc.x, mc.y, mc.z)
        .scale(new THREE.Vector3(scale, -scale, scale))
        .multiply(rot);
      const m = new THREE.Matrix4().fromArray(args.defaultProjectionData.mainMatrix as unknown as number[]);
      camera.projectionMatrix = m.multiply(l);
      renderer.resetState();
      renderer.render(scene, camera);
    },
    onRemove() {
      renderer?.dispose();
    },
  };
}

/* ---------- Demo catalogue ---------- */

const ALL_DEMOS: Demo[] = [
  {
    id: 'vector',
    title: 'Vector map',
    blurb:
      'Vector tiles drawn on the GPU stay sharp at every zoom. Change the style at runtime and the same data takes on a new look.',
    example: 'display-a-map',
    exampleLabel: 'Display a map',
    style: STYLE.liberty,
    camera: { center: [2.3417, 48.8575], zoom: 13.4, pitch: 35, bearing: -12 },
    options: [
      { label: 'Liberty', run: (m) => m.setStyle(STYLE.liberty) },
      { label: 'Positron', run: (m) => m.setStyle(STYLE.positron) },
      { label: 'Bright', run: (m) => m.setStyle(STYLE.bright) },
      { label: 'Dark', run: (m) => m.setStyle(STYLE.dark) },
    ],
    code: `const map = new maplibregl.Map({
  container: 'map',
  style: 'https://tiles.openfreemap.org/styles/liberty',
  center: [2.3417, 48.8575],
  zoom: 13.4,
});

// Switch styles at runtime
map.setStyle('https://tiles.openfreemap.org/styles/positron');`,
  },
  {
    id: 'cartography',
    title: 'Cartography',
    blurb:
      'A complete style built from expressions: road widths that scale with zoom, colours by road class, and global state for one-call theming.',
    example: 'style-lines-with-a-data-driven-property',
    exampleLabel: 'Data-driven line styling',
    style: STYLE.liberty,
    transform: () => cartographyStyle(),
    camera: { center: [-0.1015, 51.5125], zoom: 14.2, pitch: 0, bearing: 0 },
    options: (['blueprint', 'ink', 'neon'] as ThemeName[]).map((t) => ({
      label: t[0].toUpperCase() + t.slice(1),
      run: (m: MLMap) => m.setGlobalStateProperty('theme', t),
    })),
    code: `// Paint values reference global state…
'line-color': ['match', ['get', 'class'],
  ['motorway', 'trunk', 'primary'],
  ['match', ['global-state', 'theme'], 'ink', '#d1495b', '#ffd166'],
  ['match', ['global-state', 'theme'], 'ink', '#3d405b', '#82b4fe']],
'line-width': ['interpolate', ['exponential', 1.6], ['zoom'], 10, 0.4, 18, 9],

// …so one call re-themes the entire map
map.setGlobalStateProperty('theme', 'ink');`,
  },
  {
    id: 'terrain',
    title: '3D terrain',
    blurb: 'Elevation from raster-dem tiles lifts every layer onto real topography, with hillshading and a sky.',
    example: '3d-terrain',
    exampleLabel: '3D terrain',
    style: STYLE.liberty,
    transform: (s) => ({ ...withTerrain(s, 1.5), sky: DAY_SKY }),
    camera: { center: [7.9632, 46.5776], zoom: 12.3, pitch: 72, bearing: 165 },
    options: [1, 1.5, 2.5].map((x) => ({
      label: `${x}× elevation`,
      run: (m: MLMap) => m.setTerrain({ source: 'terrain', exaggeration: x }),
    })),
    code: `map.addSource('terrain', {
  type: 'raster-dem',
  url: 'https://tiles.mapterhorn.com/tilejson.json',
});
map.setTerrain({ source: 'terrain', exaggeration: 1.5 });
map.setSky({ 'sky-color': '#7fb4ff', 'horizon-color': '#e8f1ff' });`,
  },
  {
    id: 'buildings',
    title: '3D buildings',
    blurb: 'Fill-extrusion layers turn building footprints into a city, coloured by height with a single expression.',
    example: 'display-buildings-in-3d',
    exampleLabel: 'Display buildings in 3D',
    style: STYLE.liberty,
    transform: (s) => ({
      ...s,
      layers: s.layers.map((l) =>
        l.id === 'building-3d'
          ? ({
              ...l,
              paint: {
                ...(l as { paint?: object }).paint,
                'fill-extrusion-color': [
                  'interpolate',
                  ['linear'],
                  ['get', 'render_height'],
                  0,
                  '#dfe8f5',
                  60,
                  '#95befa',
                  180,
                  '#285daa',
                  350,
                  '#111725',
                ],
                'fill-extrusion-opacity': 0.95,
              },
            } as LayerSpecification)
          : l,
      ),
    }),
    camera: { center: [-73.9857, 40.7484], zoom: 15.6, pitch: 62, bearing: -24 },
    options: [
      {
        label: 'By height',
        run: (m) =>
          m.setPaintProperty('building-3d', 'fill-extrusion-color', [
            'interpolate',
            ['linear'],
            ['get', 'render_height'],
            0,
            '#dfe8f5',
            60,
            '#95befa',
            180,
            '#285daa',
            350,
            '#111725',
          ]),
      },
      { label: 'Uniform', run: (m) => m.setPaintProperty('building-3d', 'fill-extrusion-color', '#e4e4e7') },
    ],
    code: `map.addLayer({
  id: 'building-3d',
  type: 'fill-extrusion',
  source: 'openmaptiles',
  'source-layer': 'building',
  paint: {
    'fill-extrusion-height': ['get', 'render_height'],
    'fill-extrusion-base': ['get', 'render_min_height'],
    'fill-extrusion-color': ['interpolate', ['linear'],
      ['get', 'render_height'], 0, '#dfe8f5', 180, '#285daa'],
  },
});`,
  },
  {
    id: 'globe',
    title: 'Globe projection',
    blurb: 'Switch between a 3D globe with an atmosphere and a flat Web Mercator map, using the same style and data.',
    example: 'display-a-globe-with-an-atmosphere',
    exampleLabel: 'Globe with an atmosphere',
    style: STYLE.liberty,
    transform: (s) => ({ ...s, projection: { type: 'globe' }, sky: NIGHT_SKY }),
    camera: { center: [12, 28], zoom: 1.5, pitch: 0, bearing: 0 },
    options: [
      { label: 'Globe', run: (m) => m.setProjection({ type: 'globe' }) },
      { label: 'Mercator', run: (m) => m.setProjection({ type: 'mercator' }) },
    ],
    setup: ({ map, reduced }) => {
      if (reduced) return;
      let raf = 0;
      let interacting = false;
      const onDown = () => (interacting = true);
      map.on('mousedown', onDown);
      map.on('touchstart', onDown);
      const tick = () => {
        if (!interacting && !map.isMoving() && map.getZoom() < 4) {
          const c = map.getCenter();
          map.jumpTo({ center: [c.lng - 0.05, c.lat] });
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
      return {
        cleanup: () => {
          cancelAnimationFrame(raf);
          map.off('mousedown', onDown);
          map.off('touchstart', onDown);
        },
      };
    },
    code: `const map = new maplibregl.Map({
  container: 'map',
  style: 'https://tiles.openfreemap.org/styles/liberty',
  zoom: 1.5,
});
map.on('style.load', () => {
  map.setProjection({ type: 'globe' });
  map.setSky({ 'atmosphere-blend': 1 });
});`,
  },
  {
    id: 'satellite',
    title: 'Raster map',
    blurb: 'Raster tile sources sit alongside vectors: Sentinel-2 imagery draped on terrain, with vector labels on top.',
    example: 'display-a-satellite-map',
    exampleLabel: 'Display a satellite map',
    style: STYLE.liberty,
    transform: (s) => ({
      ...s,
      // Rio de Janeiro: Mapterhorn is z12 deep here
      sources: { ...s.sources, satellite: SATELLITE_SOURCE, terrain: MAPTERHORN_Z12_SOURCE },
      terrain: { source: 'terrain', exaggeration: 1.2 },
      sky: DAY_SKY,
      layers: [
        { id: 'satellite', type: 'raster', source: 'satellite', paint: { 'raster-saturation': 0.1, 'raster-contrast': 0.08 } },
        ...s.layers
          .filter((l) => l.type === 'symbol' && !l.id.includes('shield') && !l.id.includes('one_way'))
          .map(
            (l) =>
              ({
                ...l,
                paint: {
                  ...(l as { paint?: object }).paint,
                  'text-color': '#ffffff',
                  'text-halo-color': 'rgba(0,0,0,0.65)',
                  'text-halo-width': 1.4,
                },
              }) as LayerSpecification,
          ),
      ],
    }),
    camera: { center: [-43.2096, -22.9619], zoom: 12.4, pitch: 62, bearing: 40 },
    // EOX's licence asks for the imagery credit to be clearly visible: on a map wider than MapLibre's own compact
    // breakpoint (640 px) the gallery's compact attribution is kept open while this demo shows the imagery (MapLibre
    // folds it on a drag, so it opens again when the drag ends, and on a resize it follows the width); on a narrower map
    // it stays MapLibre's credits button. Another demo puts it back to compact.
    setup: ({ map }) => {
      const el = map.getContainer();
      const attrib = el.querySelector('.maplibregl-ctrl-attrib');
      const show = () => {
        // MapLibre's control is a <details>: open, with its compact-show class, it shows the credits
        if (el.offsetWidth > 640) {
          attrib?.setAttribute('open', '');
          attrib?.classList.add('maplibregl-compact-show');
        } else attrib?.classList.remove('maplibregl-compact-show');
      };
      show();
      map.on('dragend', show);
      map.on('resize', show);
      return {
        cleanup: () => {
          map.off('dragend', show);
          map.off('resize', show);
          attrib?.classList.remove('maplibregl-compact-show');
        },
      };
    },
    options: [
      {
        label: 'Hybrid',
        run: (m) =>
          (m.getStyle()?.layers ?? []).forEach((l) => l.type === 'symbol' && m.setLayoutProperty(l.id, 'visibility', 'visible')),
      },
      {
        label: 'Imagery only',
        run: (m) =>
          (m.getStyle()?.layers ?? []).forEach((l) => l.type === 'symbol' && m.setLayoutProperty(l.id, 'visibility', 'none')),
      },
    ],
    code: `map.addSource('satellite', {
  type: 'raster',
  tiles: ['https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg'],
  tileSize: 256,
  attribution: 'EOxCloudless <a href="https://cloudless.eox.at">https://cloudless.eox.at</a> by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016), <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>',
});
map.addLayer({ id: 'satellite', type: 'raster', source: 'satellite' }, firstLabelLayerId);`,
  },
  {
    id: 'heatmap',
    title: 'Heatmaps',
    blurb:
      'Point density drawn as a continuous surface. Weight, radius and colour are all expressions, shown here with a month of earthquakes.',
    example: 'create-a-heatmap-layer',
    exampleLabel: 'Create a heatmap layer',
    style: dataBase(),
    camera: { center: [-120, 45], zoom: 2.4, pitch: 0, bearing: 0 },
    setup: ({ map }) => {
      map.addSource('earthquakes', { type: 'geojson', data: EARTHQUAKES });
      map.addLayer(
        {
          id: 'earthquakes-heat',
          type: 'heatmap',
          source: 'earthquakes',
          maxzoom: 9,
          paint: {
            'heatmap-weight': ['interpolate', ['linear'], ['get', 'mag'], 0, 0, 6, 1],
            'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 0, 1, 9, 3],
            'heatmap-color': [
              'interpolate',
              ['linear'],
              ['heatmap-density'],
              0,
              'rgba(40,93,170,0)',
              0.2,
              '#285daa',
              0.4,
              '#82b4fe',
              0.6,
              '#c9b3ff',
              0.8,
              '#ff9fb2',
              1,
              '#fff3c4',
            ],
            'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 0, 2, 9, 20],
            'heatmap-opacity': ['interpolate', ['linear'], ['zoom'], 7, 1, 9, 0],
          },
        },
        'places',
      );
      map.addLayer(
        {
          id: 'earthquakes-point',
          type: 'circle',
          source: 'earthquakes',
          minzoom: 7,
          paint: {
            'circle-radius': [
              'interpolate',
              ['linear'],
              ['zoom'],
              7,
              ['interpolate', ['linear'], ['get', 'mag'], 1, 1, 6, 4],
              16,
              ['interpolate', ['linear'], ['get', 'mag'], 1, 5, 6, 50],
            ],
            'circle-color': '#82b4fe',
            'circle-stroke-color': '#fff',
            'circle-stroke-width': 1,
            'circle-opacity': ['interpolate', ['linear'], ['zoom'], 7, 0, 8, 1],
          },
        },
        'places',
      );
    },
    code: `map.addSource('earthquakes', { type: 'geojson', data: './earthquakes.geojson' });
map.addLayer({
  id: 'earthquakes-heat',
  type: 'heatmap',
  source: 'earthquakes',
  paint: {
    'heatmap-weight': ['interpolate', ['linear'], ['get', 'mag'], 0, 0, 6, 1],
    'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 0, 2, 9, 20],
    'heatmap-color': ['interpolate', ['linear'], ['heatmap-density'],
      0, 'rgba(40,93,170,0)', 0.4, '#82b4fe', 1, '#fff3c4'],
  },
});`,
  },
  {
    id: 'clusters',
    title: 'Clustering',
    blurb: 'GeoJSON sources cluster thousands of points on a worker thread. Click a cluster to zoom into it.',
    example: 'create-and-style-clusters',
    exampleLabel: 'Create and style clusters',
    style: STYLE.positron,
    camera: { center: [-103.59, 40.67], zoom: 2.6, pitch: 0, bearing: 0 },
    setup: ({ map }) => {
      map.addSource('quakes', { type: 'geojson', data: EARTHQUAKES, cluster: true, clusterMaxZoom: 14, clusterRadius: 50 });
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
        layout: { 'text-field': '{point_count_abbreviated}', 'text-font': FONT_BOLD, 'text-size': 12 },
        paint: { 'text-color': ['step', ['get', 'point_count'], '#111725', 100, '#ffffff'] },
      });
      map.addLayer({
        id: 'unclustered',
        type: 'circle',
        source: 'quakes',
        filter: ['!', ['has', 'point_count']] as FilterSpecification,
        paint: { 'circle-color': '#285daa', 'circle-radius': 5, 'circle-stroke-width': 1.5, 'circle-stroke-color': '#fff' },
      });
      const onClick = async (e: { point: { x: number; y: number } }) => {
        const [f] = map.queryRenderedFeatures([e.point.x, e.point.y], { layers: ['clusters'] });
        if (!f) return;
        const src = map.getSource('quakes') as GeoJSONSource;
        const zoom = await src.getClusterExpansionZoom(f.properties.cluster_id as number);
        map.easeTo({ center: (f.geometry as GeoJSON.Point).coordinates as [number, number], zoom });
      };
      const enter = () => (map.getCanvas().style.cursor = 'pointer');
      const leave = () => (map.getCanvas().style.cursor = '');
      map.on('click', 'clusters', onClick);
      map.on('mouseenter', 'clusters', enter);
      map.on('mouseleave', 'clusters', leave);
      return {
        cleanup: () => {
          map.off('click', 'clusters', onClick);
          map.off('mouseenter', 'clusters', enter);
          map.off('mouseleave', 'clusters', leave);
          leave();
        },
      };
    },
    code: `map.addSource('earthquakes', {
  type: 'geojson',
  data: './earthquakes.geojson',
  cluster: true,
  clusterMaxZoom: 14,
  clusterRadius: 50,
});
map.on('click', 'clusters', async (e) => {
  const [feature] = map.queryRenderedFeatures(e.point, { layers: ['clusters'] });
  const zoom = await map.getSource('earthquakes')
    .getClusterExpansionZoom(feature.properties.cluster_id);
  map.easeTo({ center: feature.geometry.coordinates, zoom });
});`,
  },
  {
    id: 'route',
    title: 'Animated flights',
    blurb:
      'A London to New York flight traced along its great circle, redrawn with setData every frame. Watch the whole route or ride along.',
    example: 'animate-a-point-along-a-route',
    exampleLabel: 'Animate a point along a route',
    style: dataBase('#0a0e16'),
    transform: (s) => ({ ...s, projection: { type: 'globe' }, sky: NIGHT_SKY }),
    camera: { center: [-38, 50], zoom: 2.4, pitch: 20, bearing: 0 },
    setup: ({ map, reduced }) => {
      const LHR: [number, number] = [-0.4543, 51.47];
      const JFK: [number, number] = [-73.7781, 40.6413];
      const arc = greatCircle(LHR, JFK);
      map.addSource('route-full', { type: 'geojson', data: line(arc) });
      map.addSource('route', { type: 'geojson', data: line(arc.slice(0, 2)) });
      map.addSource('plane', { type: 'geojson', data: point(arc[0]) });
      map.addSource('airports', {
        type: 'geojson',
        data: {
          type: 'FeatureCollection',
          features: [
            { ...point(LHR), properties: { name: 'London' } },
            { ...point(JFK), properties: { name: 'New York' } },
          ],
        },
      });
      map.addLayer({
        id: 'route-ghost',
        type: 'line',
        source: 'route-full',
        paint: { 'line-color': '#82b4fe', 'line-opacity': 0.18, 'line-width': 1.5, 'line-dasharray': [2, 2] },
      });
      map.addLayer({
        id: 'route-glow',
        type: 'line',
        source: 'route',
        paint: { 'line-color': '#82b4fe', 'line-width': 8, 'line-blur': 6, 'line-opacity': 0.5 },
      });
      map.addLayer({
        id: 'route-line',
        type: 'line',
        source: 'route',
        layout: { 'line-cap': 'round' },
        paint: { 'line-color': '#dbe9ff', 'line-width': 2.2 },
      });
      map.addLayer({
        id: 'airports',
        type: 'circle',
        source: 'airports',
        paint: { 'circle-radius': 4, 'circle-color': '#0a0e16', 'circle-stroke-color': '#82b4fe', 'circle-stroke-width': 2 },
      });
      map.addLayer({
        id: 'airport-labels',
        type: 'symbol',
        source: 'airports',
        layout: {
          'text-field': ['get', 'name'],
          'text-font': FONT_BOLD,
          'text-size': 12,
          'text-offset': [0, 1.2],
          'text-anchor': 'top',
        },
        paint: { 'text-color': '#dbe9ff', 'text-halo-color': '#0a0e16', 'text-halo-width': 1.5 },
      });
      map.addLayer({
        id: 'plane-halo',
        type: 'circle',
        source: 'plane',
        paint: { 'circle-radius': 14, 'circle-color': '#82b4fe', 'circle-opacity': 0.25, 'circle-blur': 0.6 },
      });
      map.addLayer({ id: 'plane', type: 'circle', source: 'plane', paint: { 'circle-radius': 5, 'circle-color': '#ffffff' } });

      let follow = false;
      let raf = 0;
      let start = performance.now();
      const DURATION = 9000;
      const routeSrc = map.getSource('route') as GeoJSONSource;
      const planeSrc = map.getSource('plane') as GeoJSONSource;
      const frame = (now: number) => {
        let t = (now - start) / DURATION;
        if (t > 1.25) {
          start = now;
          t = 0;
        }
        const p = Math.min(1, Math.max(0, t)); // a frame time just before start must not run the ease backwards
        const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
        const idx = Math.max(1, Math.floor(eased * (arc.length - 1)));
        routeSrc.setData(line(arc.slice(0, idx + 1)));
        planeSrc.setData(point(arc[idx]));
        if (follow) {
          const next = arc[Math.min(arc.length - 1, idx + 6)];
          map.jumpTo({ center: arc[idx], zoom: 4.2, pitch: 58, bearing: bearing(arc[idx], next) });
        }
        raf = requestAnimationFrame(frame);
      };
      if (reduced) {
        routeSrc.setData(line(arc));
        planeSrc.setData(point(JFK));
      } else raf = requestAnimationFrame(frame);
      return {
        cleanup: () => cancelAnimationFrame(raf),
        options: [
          {
            label: 'Overview',
            run: (m) => {
              follow = false;
              m.easeTo({ center: [-38, 50], zoom: 2.4, pitch: 20, bearing: 0, duration: 1500 });
            },
          },
          ...(reduced ? [] : [{ label: 'Follow flight', run: () => (follow = true) }]),
        ],
      };
    },
    code: `const arc = greatCircle(LONDON, NEW_YORK); // [lng, lat][]

function frame(now) {
  const i = Math.floor(progress(now) * (arc.length - 1));
  map.getSource('route').setData(lineString(arc.slice(0, i + 1)));
  map.getSource('plane').setData(point(arc[i]));
  if (follow) map.jumpTo({ center: arc[i], zoom: 4.2, pitch: 58,
                           bearing: bearing(arc[i], arc[i + 6]) });
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);`,
  },
  {
    id: 'directions-basic',
    title: 'Route lines',
    blurb:
      'A street route from a routing API, drawn as a GeoJSON line with a casing, start and end pins, and a camera that fits it to the view.',
    example: 'add-a-geojson-line',
    exampleLabel: 'Add a GeoJSON line',
    style: STYLE.positron,
    camera: { center: [2.3266, 48.8605], zoom: 13.4, pitch: 0, bearing: 0 },
    setup: ({ map, reduced, setStatus }) => {
      const TRIPS: { label: string; from: [number, number]; to: [number, number]; names: [string, string] }[] = [
        { label: 'Louvre → Eiffel Tower', from: [2.3376, 48.8606], to: [2.2945, 48.8584], names: ['Louvre', 'Eiffel Tower'] },
        { label: 'Notre-Dame → Sacré-Cœur', from: [2.3499, 48.853], to: [2.3431, 48.8867], names: ['Notre-Dame', 'Sacré-Cœur'] },
        {
          label: 'Bastille → Arc de Triomphe',
          from: [2.3691, 48.8532],
          to: [2.295, 48.8738],
          names: ['Bastille', 'Arc de Triomphe'],
        },
      ];
      map.addSource('trip', { type: 'geojson', data: line([]) });
      map.addSource('trip-ends', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: 'trip-casing',
        type: 'line',
        source: 'trip',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#1a3f7a', 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 6, 16, 14] },
      });
      map.addLayer({
        id: 'trip-line',
        type: 'line',
        source: 'trip',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#3b82f6', 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 3.5, 16, 9] },
      });
      map.addLayer({
        id: 'trip-ends',
        type: 'circle',
        source: 'trip-ends',
        paint: {
          'circle-radius': 7,
          'circle-color': ['match', ['get', 'end'], 'start', '#ffffff', '#e5484d'],
          'circle-stroke-color': ['match', ['get', 'end'], 'start', '#1a3f7a', '#ffffff'],
          'circle-stroke-width': 3,
        },
      });
      map.addLayer({
        id: 'trip-labels',
        type: 'symbol',
        source: 'trip-ends',
        layout: {
          'text-field': ['get', 'name'],
          'text-font': FONT_BOLD,
          'text-size': 12,
          'text-offset': [0, 1.3],
          'text-anchor': 'top',
        },
        paint: { 'text-color': '#1d1d1f', 'text-halo-color': '#ffffff', 'text-halo-width': 1.6 },
      });

      let raf = 0;
      let ctrl: AbortController | undefined;
      const tripSrc = map.getSource('trip') as GeoJSONSource;
      const endsSrc = map.getSource('trip-ends') as GeoJSONSource;
      const show = async (i: number) => {
        const trip = TRIPS[i];
        cancelAnimationFrame(raf);
        ctrl?.abort();
        ctrl = new AbortController();
        tripSrc.setData(line([]));
        endsSrc.setData({
          type: 'FeatureCollection',
          features: [
            { ...point(trip.from), properties: { end: 'start', name: trip.names[0] } },
            { ...point(trip.to), properties: { end: 'end', name: trip.names[1] } },
          ],
        });
        setStatus('Finding a route…');
        let coords: [number, number][];
        let summary = '';
        try {
          const res = await fetch(
            `https://router.project-osrm.org/route/v1/driving/${trip.from.join(',')};${trip.to.join(',')}?overview=full&geometries=geojson`,
            { signal: ctrl.signal },
          );
          const json = (await res.json()) as {
            routes?: { geometry: { coordinates: [number, number][] }; distance: number; duration: number }[];
          };
          const r = json.routes?.[0];
          if (!r) throw new Error('no route');
          coords = r.geometry.coordinates;
          summary = `${(r.distance / 1000).toFixed(1)} km · ${Math.round(r.duration / 60)} min by car · OSRM demo router`;
        } catch (e) {
          if ((e as Error).name === 'AbortError') return;
          coords = [trip.from, trip.to];
          summary = 'Routing service unavailable, so this is a straight line';
        }
        const lngs = coords.map((c) => c[0]);
        const lats = coords.map((c) => c[1]);
        map.fitBounds(
          [
            [Math.min(...lngs), Math.min(...lats)],
            [Math.max(...lngs), Math.max(...lats)],
          ],
          { padding: 70, duration: reduced ? 0 : 1400, essential: false },
        );
        setStatus(summary);
        if (reduced) return tripSrc.setData(line(coords));
        const t0 = performance.now();
        const frame = (now: number) => {
          const p = Math.min(1, (now - t0) / 2200);
          const e = 1 - (1 - p) ** 3;
          tripSrc.setData(line(coords.slice(0, Math.max(2, Math.ceil(e * coords.length)))));
          if (p < 1) raf = requestAnimationFrame(frame);
        };
        raf = requestAnimationFrame(frame);
      };
      show(0);
      return {
        cleanup: () => {
          cancelAnimationFrame(raf);
          ctrl?.abort();
        },
        options: TRIPS.map((t, i) => ({ label: t.label, run: () => void show(i) })),
      };
    },
    code: `const url = 'https://router.project-osrm.org/route/v1/driving/' +
  \`\${from.join(',')};\${to.join(',')}?overview=full&geometries=geojson\`;
const { routes } = await (await fetch(url)).json();

map.addSource('route', { type: 'geojson', data: routes[0].geometry });
map.addLayer({ id: 'route-casing', type: 'line', source: 'route',
  layout: { 'line-cap': 'round', 'line-join': 'round' },
  paint: { 'line-color': '#1a3f7a', 'line-width': 10 } });
map.addLayer({ id: 'route', type: 'line', source: 'route',
  layout: { 'line-cap': 'round', 'line-join': 'round' },
  paint: { 'line-color': '#3b82f6', 'line-width': 6 } });

map.fitBounds(bbox(routes[0].geometry), { padding: 70 });`,
  },
  {
    id: 'directions-plugin',
    title: 'Directions',
    blurb:
      'The official maplibre-gl-directions plugin adds interactive routing: click to add stops, drag the line to reroute, pick an alternative.',
    example: 'https://maplibre.org/maplibre-gl-directions/#/',
    exampleLabel: 'maplibre-gl-directions demos',
    style: STYLE.liberty,
    camera: { center: [13.3925, 52.5163], zoom: 13.6, pitch: 0, bearing: 0 },
    setup: ({ map, setStatus }) => {
      const START: [number, number][] = [
        [13.3777, 52.5163], // Brandenburg Gate
        [13.4013, 52.5186], // Museum Island
        [13.4132, 52.5219], // Alexanderplatz
      ];
      let disposed = false;
      let directions: { destroy: () => void; setWaypoints: (w: [number, number][]) => Promise<void> | void } | undefined;
      // Turn-by-turn list, hidden until the Turn-by-turn option is picked.
      const panel = document.createElement('ol');
      panel.className = 'ml-dirsteps';
      panel.hidden = true;
      panel.setAttribute('aria-label', 'Turn-by-turn directions');
      map.getContainer().appendChild(panel);
      let steps: OsrmStep[][] = [];
      const PROMPT = 'Click the map to set a start, then click again for the destination';
      const renderSteps = () => {
        panel.replaceChildren(
          ...steps.flatMap((leg, li) =>
            leg
              // Stops in the middle arrive and depart again; keep one line for each.
              .filter((st, si) => !(st.maneuver.type === 'depart' && li > 0 && si === 0))
              .map((st) => {
                const li2 = document.createElement('li');
                const btn = document.createElement('button');
                btn.type = 'button';
                btn.innerHTML = `<span class="ml-dirsteps__icon" aria-hidden="true"></span><span class="ml-dirsteps__text"></span><span class="ml-dirsteps__dist"></span>`;
                (btn.children[0] as HTMLElement).textContent = stepArrow(st);
                (btn.children[1] as HTMLElement).textContent = describeStep(st, li === steps.length - 1);
                (btn.children[2] as HTMLElement).textContent = st.maneuver.type === 'arrive' ? '' : formatDistance(st.distance);
                btn.addEventListener('click', () => map.easeTo({ center: st.maneuver.location, zoom: 17, duration: 700 }));
                li2.appendChild(btn);
                return li2;
              }),
          ),
        );
      };
      setStatus('Loading the directions plugin…');
      void import('@maplibre/maplibre-gl-directions').then(({ default: MapLibreGlDirections, layersFactory }) => {
        if (disposed) return;
        const d = new MapLibreGlDirections(map, {
          requestTimeout: 8000,
          // OSRM only returns manoeuvres when asked; the turn-by-turn list needs them.
          requestOptions: { steps: 'true' },
          layers: directionsLayers(layersFactory()),
        });
        d.interactive = true;
        d.on('fetchroutesstart', () => setStatus('Routing…'));
        d.on('fetchroutesend', (e) => {
          const r = e.data?.directions?.routes?.[0] as
            { distance: number; duration: number; legs?: { steps?: OsrmStep[] }[] } | undefined;
          steps = r?.legs?.map((l) => l.steps ?? []) ?? [];
          renderSteps();
          const n = d.waypoints.length;
          setStatus(
            r
              ? `${(r.distance / 1000).toFixed(1)} km · ${Math.round(r.duration / 60)} min · click to add a stop, drag to reroute`
              : n === 0
                ? PROMPT
                : n === 1
                  ? 'Now click the map for the destination'
                  : 'Routing service unavailable. Try again in a moment.',
          );
        });
        directions = d;
        void d.setWaypoints(START);
      });
      return {
        cleanup: () => {
          disposed = true;
          panel.remove();
          try {
            // destroy(), not clear(): clear() leaves the plugin's click/drag handlers and layers behind.
            directions?.destroy();
          } catch {
            /* style already gone */
          }
        },
        options: [
          { label: 'Route', run: () => void (panel.hidden = true) },
          { label: 'Turn-by-turn', run: () => void (panel.hidden = false) },
          {
            label: 'Reset',
            run: () => {
              void directions?.setWaypoints([]);
              steps = [];
              renderSteps();
              setStatus(PROMPT);
            },
          },
        ],
      };
    },
    code: `import MapLibreGlDirections, { layersFactory } from '@maplibre/maplibre-gl-directions';

map.on('load', () => {
  // Restyle the plugin's layers: a blue route, a green start and a red finish.
  const layers = layersFactory().map((layer) => {
    if (layer.id.endsWith('routeline') || layer.id.endsWith('routeline-casing'))
      return { ...layer, paint: { ...layer.paint, 'line-color': '#285daa' } };
    if (layer.id.endsWith('waypoint') || layer.id.endsWith('waypoint-casing'))
      return { ...layer, paint: { ...layer.paint, 'circle-color': [
        'match', ['get', 'category'], 'ORIGIN', '#16a34a', 'DESTINATION', '#dc2626', '#7b51f8'] } };
    return layer;
  });

  const directions = new MapLibreGlDirections(map, {
    layers,
    requestOptions: { steps: 'true' }, // turn-by-turn manoeuvres from OSRM
  });
  directions.interactive = true; // click to add stops, drag to reroute

  directions.on('fetchroutesend', (e) => {
    const steps = e.data.directions.routes[0].legs.flatMap((leg) => leg.steps);
    console.log(steps.map((s) => s.maneuver.type + ' ' + (s.maneuver.modifier ?? '') + ' ' + s.name));
  });

  directions.setWaypoints([
    [13.3777, 52.5163], // Brandenburg Gate
    [13.4013, 52.5186], // Museum Island
    [13.4132, 52.5219], // Alexanderplatz
  ]);
});`,
  },
  {
    id: 'geocoder',
    title: 'Place search',
    blurb: 'Search for places with suggestions as you type, nearest first. Or click the map to look up the address at that spot.',
    example: 'geocode-with-nominatim',
    exampleLabel: 'Geocode with Nominatim',
    style: STYLE.liberty,
    camera: { center: [2.3488, 48.8534], zoom: 12, pitch: 0, bearing: 0 },
    setup: ({ map, ml, reduced, setStatus }) => {
      // Photon: autocomplete + reverse geocoding over OpenStreetMap (see ./photon.ts).
      const get = async (url: string) => {
        const res = await fetch(url);
        if (!res.ok) throw new Error(`Photon ${res.status}`);
        return ((await res.json()) as { features: PhotonFeature[] }).features;
      };
      const geocoderApi = {
        forwardGeocode: async (config: { query?: string | number[]; limit?: number }) => {
          try {
            const c = map.getCenter();
            const features = await get(searchUrl(String(config.query ?? ''), { limit: config.limit ?? 6, near: [c.lng, c.lat] }));
            return { type: 'FeatureCollection' as const, features: features.map(toCarmen) };
          } catch {
            setStatus('Geocoding service unavailable. Try again in a moment.');
            return { type: 'FeatureCollection' as const, features: [] };
          }
        },
        reverseGeocode: async (config: { query?: string | number[] }) => {
          const q = config.query as number[];
          const features = await get(reverseUrl([q[0], q[1]])).catch(() => []);
          return { type: 'FeatureCollection' as const, features: features.map(toCarmen) };
        },
      };

      // Click anywhere to reverse-geocode the point and show its address in a popup. The popup is
      // attached to the pin (setPopup), so GL JS opens it above the marker, never over it.
      const popup = new ml.Popup({ closeButton: false, className: 'ml-geo-popup' });
      const pin = new ml.Marker({ color: '#285daa' }).setPopup(popup);
      const onClick = async (e: { lngLat: { lng: number; lat: number } }) => {
        const at: [number, number] = [e.lngLat.lng, e.lngLat.lat];
        setStatus('Looking up this point…');
        const f = (await get(reverseUrl(at)).catch(() => []))[0];
        if (disposed) return; // the demo was switched while Photon answered
        if (!f) return setStatus('No address here. Try a street or a building.');
        pin.setLngLat(at).addTo(map);
        const el = document.createElement('div');
        el.innerHTML = '<strong></strong><span></span>';
        (el.children[0] as HTMLElement).textContent = title(f.properties);
        (el.children[1] as HTMLElement).textContent = subtitle(f.properties);
        popup.setDOMContent(el);
        if (!popup.isOpen()) pin.togglePopup();
        setStatus(`${kind(f.properties)} · © OpenStreetMap contributors, Photon by komoot`);
      };
      map.on('click', onClick);

      let disposed = false;
      let geocoder: { query: (q: string) => Promise<void>; clear: () => void } | undefined;
      void import('@maplibre/maplibre-gl-geocoder').then(({ default: MaplibreGeocoder }) => {
        if (disposed) return;
        const g = new MaplibreGeocoder(geocoderApi as never, {
          maplibregl: ml as never,
          placeholder: 'Search places and addresses',
          showResultsWhileTyping: true, // autocomplete
          minLength: 3,
          debounceSearch: 250,
          reverseGeocode: true, // typing "48.86, 2.34" finds what is there
          limit: 6,
          marker: { color: '#285daa' } as never,
          popup: false,
          showResultMarkers: false,
          flyTo: reduced ? { animate: false } : { duration: 1800, essential: false },
          // Two-line suggestions: the place, then the rest of its address and what kind of place it is.
          render: (item) => {
            const p = (('properties' in item ? item.properties : null) ?? {}) as PhotonProps;
            const esc = (x: string) => x.replace(/[&<>"]/g, (ch) => `&#${ch.charCodeAt(0)};`);
            return `<div class="ml-geo-sug"><span class="ml-geo-sug__t">${esc(title(p))}</span><span class="ml-geo-sug__k">${esc(kind(p))}</span><span class="ml-geo-sug__a">${esc(subtitle(p))}</span></div>`;
          },
        });
        g.on('results', (e: { features?: unknown[] }) => {
          const n = e.features?.length ?? 0;
          setStatus(n ? `${n} suggestion${n > 1 ? 's' : ''} · nearest first` : 'No matches. Try a street, a city or a landmark.');
        });
        g.on('result', (e) => {
          popup.remove();
          pin.remove();
          const p = (e.result?.properties ?? {}) as PhotonProps;
          setStatus(`${title(p)} · ${subtitle(p)}`);
        });
        g.on('error', () => setStatus('Geocoding service unavailable. Try again in a moment.'));
        map.addControl(g, 'top-left');
        geocoder = g;
        setStatus('Type a place or an address, or click the map to see what is there');
      });
      const search = (q: string) => () => void geocoder?.query(q);
      return {
        cleanup: () => {
          disposed = true;
          map.off('click', onClick);
          popup.remove();
          pin.remove();
          if (geocoder) map.removeControl(geocoder as never);
        },
        options: [
          { label: 'Louvre', run: search('Musée du Louvre') },
          { label: 'Central Park', run: search('Central Park, New York') },
          { label: 'Kyoto', run: search('Kyoto, Japan') },
        ],
      };
    },
    code: `import MaplibreGeocoder from '@maplibre/maplibre-gl-geocoder';
import '@maplibre/maplibre-gl-geocoder/dist/maplibre-gl-geocoder.css';

// Photon: an open OpenStreetMap geocoder that supports search-as-you-type and reverse lookups.
const photon = async (url) => (await (await fetch(url)).json()).features.map((f) => ({
  ...f,
  text: f.properties.name ?? f.properties.street,
  place_name: [f.properties.name, f.properties.city, f.properties.country].filter(Boolean).join(', '),
  center: f.geometry.coordinates,
}));

const geocoderApi = {
  forwardGeocode: async ({ query }) => {
    const { lng, lat } = map.getCenter(); // nearest results first
    return { features: await photon(\`https://photon.komoot.io/api/?q=\${encodeURIComponent(query)}&lon=\${lng}&lat=\${lat}\`) };
  },
  reverseGeocode: async ({ query: [lon, lat] }) => ({
    features: await photon(\`https://photon.komoot.io/reverse?lon=\${lon}&lat=\${lat}\`),
  }),
};

map.addControl(
  new MaplibreGeocoder(geocoderApi, { maplibregl, showResultsWhileTyping: true, reverseGeocode: true }),
  'top-left',
);`,
  },
  {
    id: 'realtime',
    title: 'Live data',
    blurb:
      'The USGS feed of the last 24 hours of earthquakes, refreshed every minute with setData. The most recent events pulse.',
    example: 'add-live-realtime-data',
    exampleLabel: 'Add live realtime data',
    style: dataBase('#0a0e16'),
    transform: (s) => ({ ...s, projection: { type: 'globe' }, sky: NIGHT_SKY }),
    camera: { center: [165, 12], zoom: 1.35, pitch: 0, bearing: 0 },
    setup: ({ map, ml, reduced, setStatus }) => {
      map.addSource('live', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({
        id: 'live-pulse',
        type: 'circle',
        source: 'live',
        filter: ['<', ['get', 'ageH'], 3],
        paint: { 'circle-radius': 10, 'circle-color': '#ff6b8a', 'circle-opacity': 0.4, 'circle-blur': 0.4 },
      });
      map.addLayer({
        id: 'live-dots',
        type: 'circle',
        source: 'live',
        paint: {
          'circle-radius': ['interpolate', ['linear'], ['coalesce', ['get', 'mag'], 0], 0, 2, 3, 4, 6, 12],
          'circle-color': ['interpolate', ['linear'], ['get', 'ageH'], 0, '#ff6b8a', 6, '#ffb86b', 24, '#82b4fe'],
          'circle-stroke-color': '#0a0e16',
          'circle-stroke-width': 1,
          'circle-opacity': 0.9,
        },
      });
      let alive = true;
      const load = async () => {
        try {
          const res = await fetch(USGS_DAY, { cache: 'no-store' });
          const fc = (await res.json()) as GeoJSON.FeatureCollection;
          const now = Date.now();
          fc.features.forEach((f) => {
            f.properties = { ...f.properties, ageH: (now - (f.properties?.time as number)) / 3.6e6 };
          });
          if (!alive) return;
          (map.getSource('live') as GeoJSONSource | undefined)?.setData(fc);
          const t = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
          setStatus(`${fc.features.length.toLocaleString()} earthquakes in the past 24 h · live from USGS · updated ${t}`);
        } catch {
          setStatus('Live feed unavailable right now');
        }
      };
      load();
      const interval = window.setInterval(load, 60_000);
      let raf = 0;
      const pulse = (now: number) => {
        const k = (now % 1800) / 1800;
        if (map.getLayer('live-pulse')) {
          map.setPaintProperty('live-pulse', 'circle-radius', 6 + k * 22);
          map.setPaintProperty('live-pulse', 'circle-opacity', 0.5 * (1 - k));
        }
        raf = requestAnimationFrame(pulse);
      };
      if (!reduced) raf = requestAnimationFrame(pulse);
      const popup = new ml.Popup({ closeButton: false, offset: 10 });
      const onClick = (e: { features?: { properties: Record<string, unknown> }[]; lngLat: { lng: number; lat: number } }) => {
        const p = e.features?.[0]?.properties;
        if (!p) return;
        const el = document.createElement('div');
        const strong = document.createElement('strong');
        strong.textContent = `M ${Number(p.mag).toFixed(1)}`;
        const place = document.createElement('div');
        place.textContent = String(p.place ?? '');
        const when = document.createElement('div');
        when.style.opacity = '0.6';
        when.textContent = `${Number(p.ageH).toFixed(1)} h ago`;
        el.append(strong, place, when);
        popup.setLngLat(e.lngLat).setDOMContent(el).addTo(map);
      };
      map.on('click', 'live-dots', onClick as never);
      return {
        cleanup: () => {
          alive = false;
          window.clearInterval(interval);
          cancelAnimationFrame(raf);
          popup.remove();
          map.off('click', 'live-dots', onClick as never);
        },
      };
    },
    code: `map.addSource('live', { type: 'geojson', data: emptyCollection });

async function refresh() {
  const res = await fetch(
    'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/all_day.geojson');
  map.getSource('live').setData(await res.json());
}
refresh();
setInterval(refresh, 60_000);`,
  },
  {
    id: 'model',
    title: 'Custom 3D models',
    blurb: 'Custom layers share MapLibre’s WebGL context, so Three.js can render glTF models in true map coordinates.',
    example: 'add-3d-tiles-3d-objects-and-models-using-threejs',
    exampleLabel: '3D objects and models with Three.js',
    style: STYLE.liberty,
    camera: { center: [148.9819, -35.39847], zoom: 18.2, pitch: 60, bearing: -20 },
    setup: ({ map, ml, reduced }) => {
      map.addLayer(modelLayer(ml, [148.9819, -35.39847]));
      if (reduced) return;
      let raf = 0;
      let interacting = false;
      const onDown = () => (interacting = true);
      map.on('mousedown', onDown);
      map.on('touchstart', onDown);
      const orbit = () => {
        if (!interacting && !map.isMoving()) map.setBearing(map.getBearing() + 0.08);
        raf = requestAnimationFrame(orbit);
      };
      raf = requestAnimationFrame(orbit);
      return {
        cleanup: () => {
          cancelAnimationFrame(raf);
          map.off('mousedown', onDown);
          map.off('touchstart', onDown);
        },
      };
    },
    code: `const origin = maplibregl.MercatorCoordinate.fromLngLat([148.9819, -35.39847]);

map.addLayer({
  id: 'three-model',
  type: 'custom',
  renderingMode: '3d',
  onAdd(map, gl) {
    this.renderer = new THREE.WebGLRenderer({ canvas: map.getCanvas(), context: gl });
    this.renderer.autoClear = false;
    new GLTFLoader().load('34M_17.gltf', (gltf) => this.scene.add(gltf.scene));
  },
  render(gl, { defaultProjectionData }) {
    const m = new THREE.Matrix4().fromArray(defaultProjectionData.mainMatrix);
    this.camera.projectionMatrix = m.multiply(modelTransform(origin));
    this.renderer.resetState();
    this.renderer.render(this.scene, this.camera);
  },
});`,
  },
];

/** The gallery's groups, in order, and which demos sit in each. */
export const DEMO_GROUPS: { name: string; ids: string[] }[] = [
  { name: 'Basic', ids: ['vector', 'satellite'] },
  { name: 'Styling', ids: ['cartography'] },
  { name: '3D', ids: ['terrain', 'buildings', 'globe', 'model'] },
  { name: 'Data', ids: ['heatmap', 'clusters', 'realtime', 'route', 'directions-basic'] },
  { name: 'Plugins', ids: ['directions-plugin', 'geocoder'] },
];
const order = DEMO_GROUPS.flatMap((g) => g.ids);
/** Every demo, in group order (anything not grouped goes last). */
export const demos: Demo[] = [...ALL_DEMOS].sort((a, b) => (order.indexOf(a.id) + 1 || 99) - (order.indexOf(b.id) + 1 || 99));
/** The group a demo belongs to. */
export const groupOf = (id: string) => DEMO_GROUPS.find((g) => g.ids.includes(id))?.name ?? 'More';
