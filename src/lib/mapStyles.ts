import type { StyleSpecification, LayerSpecification, SourceSpecification, SkySpecification } from 'maplibre-gl';

/**
 * Public, key-free data sources used for the live demonstrations.
 * - OpenFreeMap: OpenMapTiles-schema vector tiles + styles (© OpenMapTiles © OpenStreetMap contributors)
 * - Mapzen Terrain Tiles on AWS Open Data (Terrarium encoding)
 * - EOX Sentinel-2 cloudless 2016 (s2cloudless_3857, CC BY 4.0; EOX's layers from 2018 onwards are CC BY-NC-SA, non-commercial only)
 * - MapLibre demotiles
 */
export const STYLE = {
  liberty: 'https://tiles.openfreemap.org/styles/liberty',
  positron: 'https://tiles.openfreemap.org/styles/positron',
  bright: 'https://tiles.openfreemap.org/styles/bright',
  dark: 'https://tiles.openfreemap.org/styles/dark',
  demotiles: 'https://demotiles.maplibre.org/style.json',
} as const;

/** Each base map's tone: what its glass, controls and popups follow (Surfaces). */
const STYLE_TONE: Record<keyof typeof STYLE, 'light' | 'dark'> = {
  liberty: 'light',
  positron: 'light',
  bright: 'light',
  dark: 'dark',
  demotiles: 'light',
};

/**
 * The glass for chrome on a map: it follows the map's style, so authors choose "glass", not a tone.
 * Chrome that stays while the visitor changes the style under it uses 'glass-overlay' instead.
 */
export const glassFor = (style: keyof typeof STYLE) => (STYLE_TONE[style] === 'dark' ? 'glass-dark' : 'glass-light');

export const GLYPHS = 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf';
export const FONT = ['Noto Sans Regular'];
export const FONT_BOLD = ['Noto Sans Bold'];

export const TERRAIN_SOURCE: SourceSpecification = {
  type: 'raster-dem',
  tiles: ['https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png'],
  encoding: 'terrarium',
  tileSize: 256,
  maxzoom: 15,
  attribution:
    '<a href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md" target="_blank" rel="noopener">Mapzen Terrain Tiles</a>',
};

/**
 * Mapterhorn: high-resolution elevation (Terrarium encoding, 512 px tiles), the source the
 * makewithmaplibre.com relief example uses. Its TileJSON sets the zoom range per region.
 */
export const MAPTERHORN_SOURCE: SourceSpecification = {
  type: 'raster-dem',
  url: 'https://tiles.mapterhorn.com/tilejson.json',
};

/**
 * Mapterhorn capped at zoom 12, the depth it has worldwide. Outside the regions it covers in more
 * detail the deeper tiles are missing (404), and the terrain mesh breaks into spikes at their
 * corners; with a maxzoom the map stretches the z12 tiles instead. For views outside Europe.
 */
export const MAPTERHORN_Z12_SOURCE: SourceSpecification = {
  type: 'raster-dem',
  tiles: ['https://tiles.mapterhorn.com/{z}/{x}/{y}.webp'],
  encoding: 'terrarium',
  tileSize: 512,
  maxzoom: 12,
  attribution: '<a href="https://mapterhorn.com/attribution" target="_blank" rel="noopener">© Mapterhorn</a>',
};

export const SATELLITE_SOURCE: SourceSpecification = {
  type: 'raster',
  tiles: ['https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg'],
  tileSize: 256,
  maxzoom: 14,
  attribution:
    'EOxCloudless <a href="https://cloudless.eox.at" target="_blank" rel="noopener">https://cloudless.eox.at</a> by EOX IT Services GmbH (Contains modified Copernicus Sentinel data 2016), <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>',
};

export const NIGHT_SKY: SkySpecification = {
  // the site's dark (--ml-dark) around the globe
  'sky-color': '#06070b',
  'horizon-color': '#27406b',
  'fog-color': '#06070b',
  'sky-horizon-blend': 0.6,
  'horizon-fog-blend': 0.6,
  'fog-ground-blend': 0.4,
  'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 1, 8, 0],
};

export const DAY_SKY: SkySpecification = {
  'sky-color': '#7fb4ff',
  'horizon-color': '#e8f1ff',
  'fog-color': '#e8f1ff',
  'sky-horizon-blend': 0.5,
  'horizon-fog-blend': 0.7,
  'fog-ground-blend': 0.35,
  'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 1, 8, 0],
};

/* ---------- Layer classification (OpenMapTiles schema) ---------- */

type LayerGroup = 'style' | 'terrain' | 'roads' | 'buildings' | 'labels' | 'other';

export function layerGroup(layer: LayerSpecification): LayerGroup {
  const sl = 'source-layer' in layer ? (layer['source-layer'] as string | undefined) : undefined;
  if (layer.type === 'symbol') return 'labels';
  if (layer.type === 'hillshade') return 'terrain';
  if (layer.type === 'fill-extrusion' || sl === 'building') return 'buildings';
  if (layer.type === 'background' || layer.type === 'raster') return 'style';
  if (sl === 'transportation' || sl === 'boundary' || sl === 'waterway' || (sl === 'aeroway' && layer.type === 'line'))
    return 'roads';
  if (layer.type === 'fill' || layer.type === 'line') return 'style';
  return 'other';
}

export function withTerrain(style: StyleSpecification, exaggeration = 1.3, hillshade = true): StyleSpecification {
  const layers = [...style.layers];
  if (hillshade) {
    const firstSymbol = layers.findIndex((l) => l.type === 'symbol' || l.id.startsWith('building'));
    const hs: LayerSpecification = {
      id: 'hillshade',
      type: 'hillshade',
      source: 'terrain-hs',
      paint: {
        'hillshade-exaggeration': 0.45,
        'hillshade-shadow-color': '#3b4a63',
        'hillshade-highlight-color': '#ffffff',
        'hillshade-accent-color': '#5a6a85',
      },
    };
    layers.splice(firstSymbol === -1 ? layers.length : firstSymbol, 0, hs);
  }
  return {
    ...style,
    // the gallery's 3D terrain: high-resolution Mapterhorn elevation
    sources: { ...style.sources, terrain: MAPTERHORN_SOURCE, 'terrain-hs': MAPTERHORN_SOURCE },
    layers,
    terrain: { source: 'terrain', exaggeration },
  };
}

/** Adds projection, sky and terrain to any style. Shared by every live map on the site. */
export function decorateStyle(
  style: StyleSpecification,
  {
    globe,
    sky,
    terrain,
    dem = TERRAIN_SOURCE,
  }: { globe?: boolean; sky?: 'day' | 'night'; terrain?: boolean | number; dem?: SourceSpecification } = {},
): StyleSpecification {
  const s: StyleSpecification = { ...style };
  if (globe) s.projection = { type: 'globe' };
  if (sky) s.sky = sky === 'night' ? NIGHT_SKY : DAY_SKY;
  if (terrain) {
    s.sources = { ...s.sources, 'ml-terrain': dem };
    s.terrain = { source: 'ml-terrain', exaggeration: typeof terrain === 'number' ? terrain : 1.4 };
  }
  return s;
}

/**
 * "Night lights": the world's cities (Natural Earth populated places, public domain) glow on the
 * night globe as a population-weighted heatmap, fading out as the camera reaches city level.
 */
export const LIGHTS_SOURCE = {
  type: 'geojson' as const,
  data: `${import.meta.env.PUBLIC_BASE_PATH ?? ''}/data/city-lights.geojson`,
};
export const CITY_LIGHTS: LayerSpecification[] = [
  {
    id: 'ml-lights-glow',
    type: 'heatmap',
    source: 'ml-lights',
    maxzoom: 9,
    paint: {
      'heatmap-weight': ['interpolate', ['linear'], ['get', 'p'], 0, 0.15, 5, 0.6, 20, 1],
      'heatmap-intensity': ['interpolate', ['linear'], ['zoom'], 0, 0.9, 6, 2],
      'heatmap-radius': ['interpolate', ['linear'], ['zoom'], 0, 7, 3, 16, 7, 40],
      'heatmap-color': [
        'interpolate',
        ['linear'],
        ['heatmap-density'],
        0,
        'rgba(255,160,60,0)',
        0.15,
        'rgba(255,150,50,0.25)',
        0.4,
        'rgba(255,180,80,0.6)',
        0.7,
        'rgba(255,214,140,0.85)',
        1,
        'rgba(255,248,225,1)',
      ],
      'heatmap-opacity': ['interpolate', ['linear'], ['zoom'], 0, 0.85, 6, 0.75, 8.5, 0],
    },
  },
  {
    id: 'ml-lights-core',
    type: 'circle',
    source: 'ml-lights',
    maxzoom: 9,
    paint: {
      'circle-color': '#fff6e0',
      'circle-radius': ['interpolate', ['linear'], ['get', 'p'], 0.15, 0.6, 5, 1.4, 20, 2.6],
      'circle-opacity': ['interpolate', ['linear'], ['zoom'], 0, 0.9, 8.5, 0],
    },
  },
];
