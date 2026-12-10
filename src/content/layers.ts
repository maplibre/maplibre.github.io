import { apiClass, links, styleSpecPage, example } from './links';

export type MapLayerId = 'data' | 'style' | 'terrain' | 'roads' | 'buildings' | 'labels' | 'controls';

interface MapLayerInfo {
  id: MapLayerId;
  index: number;
  title: string;
  summary: string;
  contribution: string;
  capabilities: string[];
  code: { title: string; lang: string; code: string };
  docs: { label: string; href: string }[];
  color: string;
}

/**
 * A conceptual decomposition of a rendered map, from data to interaction.
 * It shows how a map is composed visually, not MapLibre's internal render pipeline or
 * execution order.
 */
export const mapLayers: MapLayerInfo[] = [
  {
    id: 'data',
    index: 1,
    title: 'Geographic data & tiles',
    summary: 'Vector tiles, raster tiles and geographic sources',
    contribution:
      'Every map starts with data. Sources describe where geometry and imagery come from: vector tiles (MVT, and the new MLT format), raster and raster-dem tiles, GeoJSON, images and video. Shown here as raw geometry with the tile grid.',
    capabilities: [
      'vector · raster · raster-dem · geojson · image · video sources',
      'Tiles requested per zoom level and decoded on web workers',
      'PMTiles, MBTiles and PostGIS can be served with Martin',
    ],
    code: {
      title: 'style.json — sources',
      lang: 'json',
      code: `"sources": {
  "openmaptiles": {
    "type": "vector",
    "url": "https://tiles.openfreemap.org/planet"
  },
  "terrain": {
    "type": "raster-dem",
    "encoding": "terrarium",
    "tiles": ["…/terrarium/{z}/{x}/{y}.png"]
  }
}`,
    },
    docs: [
      { label: 'Sources', href: styleSpecPage('sources/') },
      { label: 'Tile Specification', href: links.tileSpec },
    ],
    color: '#6fe0ad',
  },
  {
    id: 'style',
    index: 2,
    title: 'Map styling',
    summary: 'Colours, layers and visual rules',
    contribution:
      'A MapLibre style is a JSON document. Ordered layers pick features from sources and paint them (land use, parks and water here) using properties and expressions.',
    capabilities: [
      'Ordered fill, line, symbol, circle, raster and more',
      'Expressions for data-driven and zoom-driven values',
      'The same style renders in GL JS and Native',
    ],
    code: {
      title: 'style.json — a fill layer',
      lang: 'json',
      code: `{
  "id": "water",
  "type": "fill",
  "source": "openmaptiles",
  "source-layer": "water",
  "paint": {
    "fill-color": ["interpolate", ["linear"], ["zoom"],
      4, "#9ec9f0", 14, "#a9d3f5"]
  }
}`,
    },
    docs: [
      { label: 'Layers', href: styleSpecPage('layers/') },
      { label: 'Expressions', href: styleSpecPage('expressions/') },
      { label: 'Maputnik editor', href: links.maputnik },
    ],
    color: '#b8a4ff',
  },
  {
    id: 'terrain',
    index: 3,
    title: 'Terrain & elevation',
    summary: 'Elevation, hillshade and relief',
    contribution:
      'Raster-dem tiles encode height. MapLibre can shade them as hillshade, or use them as terrain so every other layer is draped over real topography. The surface here is displaced using the actual elevation data, and the roads and buildings above stand on that same ground at the same scale.',
    capabilities: [
      '3D terrain with adjustable exaggeration',
      'Hillshade layers with configurable lighting',
      'Terrarium and Mapbox RGB encodings',
    ],
    code: {
      title: 'map.js',
      lang: 'ts',
      code: `map.setTerrain({ source: 'terrain', exaggeration: 1.5 });

map.addLayer({
  id: 'hillshade',
  type: 'hillshade',
  source: 'terrain-hillshade',
  paint: { 'hillshade-exaggeration': 0.5 },
});`,
    },
    docs: [
      { label: 'Terrain', href: styleSpecPage('terrain/') },
      { label: '3D terrain example', href: example('3d-terrain') },
    ],
    color: '#ffb86b',
  },
  {
    id: 'roads',
    index: 4,
    title: 'Roads & vector features',
    summary: 'Road networks, rail, waterways and boundaries',
    contribution:
      'Line layers draw networks. Width, colour and casing are tuned per road class and zoom level, so the hierarchy reads at every scale.',
    capabilities: [
      'line-width interpolated by zoom',
      'Casings, dashes, gradients and patterns',
      'Filtering by feature properties',
    ],
    code: {
      title: 'style.json — a line layer',
      lang: 'json',
      code: `{
  "id": "road_primary",
  "type": "line",
  "source": "openmaptiles",
  "source-layer": "transportation",
  "filter": ["==", ["get", "class"], "primary"],
  "paint": {
    "line-color": "#fea",
    "line-width": ["interpolate", ["exponential", 1.4],
      ["zoom"], 8, 0.5, 18, 22]
  }
}`,
    },
    docs: [
      { label: 'Line layers', href: styleSpecPage('layers/#line') },
      { label: 'Data-driven lines example', href: example('style-lines-with-a-data-driven-property') },
    ],
    color: '#ffd166',
  },
  {
    id: 'buildings',
    index: 5,
    title: '3D buildings & objects',
    summary: 'Building extrusions and custom 3D models',
    contribution:
      'Fill-extrusion layers raise footprints by a height property. The buildings in this scene are real footprints from the vector tiles, extruded by their render_height values. Custom layers can add full 3D models.',
    capabilities: [
      'fill-extrusion-height / -base from feature properties',
      'Global light for shading',
      'Custom WebGL layers (e.g. Three.js) for models',
    ],
    code: {
      title: 'style.json — fill-extrusion',
      lang: 'json',
      code: `{
  "id": "building-3d",
  "type": "fill-extrusion",
  "source": "openmaptiles",
  "source-layer": "building",
  "paint": {
    "fill-extrusion-height": ["get", "render_height"],
    "fill-extrusion-base": ["get", "render_min_height"],
    "fill-extrusion-color": "#e0e4ec"
  }
}`,
    },
    docs: [
      { label: 'fill-extrusion', href: styleSpecPage('layers/#fill-extrusion') },
      { label: 'Light', href: styleSpecPage('light/') },
      { label: '3D buildings example', href: example('display-buildings-in-3d') },
    ],
    color: '#82b4fe',
  },
  {
    id: 'labels',
    index: 6,
    title: 'Labels & symbols',
    summary: 'Text, icons and points of interest',
    contribution:
      'Symbol layers place text and icons with collision detection, so labels don’t overlap by default. Glyphs and sprites are loaded on demand, and labels stay upright as the map rotates.',
    capabilities: [
      'Collision detection and label priority',
      'Line-following and point labels',
      'SDF glyphs, sprites and icon images',
    ],
    code: {
      title: 'style.json — a symbol layer',
      lang: 'json',
      code: `{
  "id": "poi",
  "type": "symbol",
  "source": "openmaptiles",
  "source-layer": "poi",
  "layout": {
    "text-field": ["get", "name"],
    "text-font": ["Noto Sans Regular"],
    "icon-image": ["concat", ["get", "class"], "_11"]
  }
}`,
    },
    docs: [{ label: 'Symbol layers', href: styleSpecPage('layers/#symbol') }],
    color: '#ff9fb2',
  },
  {
    id: 'controls',
    index: 7,
    title: 'Interactive controls',
    summary: 'Navigation, zoom, rotation and interaction',
    contribution:
      'The GL JS API turns a picture into an application: pan, zoom, rotate and pitch gestures, keyboard navigation, controls, markers, popups and events that query features under the cursor.',
    capabilities: [
      'Navigation, geolocate and scale controls',
      'Markers, popups and feature queries',
      'Keyboard, mouse, touch and cooperative gestures',
    ],
    code: {
      title: 'map.js',
      lang: 'ts',
      code: `map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }));
map.addControl(new maplibregl.ScaleControl());

map.on('click', (e) => {
  const [feature] = map.queryRenderedFeatures(e.point);
  new maplibregl.Popup()
    .setLngLat(e.lngLat)
    .setText(feature?.properties.name ?? 'Unnamed')
    .addTo(map);
});`,
    },
    docs: [
      { label: 'NavigationControl', href: apiClass('NavigationControl') },
      { label: 'Popup', href: apiClass('Popup') },
      { label: 'Map events', href: apiClass('Map') },
    ],
    color: '#f5f5f7',
  },
];

/** The scene is centred on San Francisco's waterfront: water, hills, a dense skyline and rich labels. */
export const SCENE_VIEW = { center: [-122.4045, 37.7975] as [number, number], zoom: 15, size: 1024 };
