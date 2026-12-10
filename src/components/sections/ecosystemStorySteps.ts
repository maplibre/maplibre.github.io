/**
 * The steps of the home page's "How a map is made" story (src/components/sections/EcosystemStory.tsx)
 * and the map pieces it adds for them: one step per project, each with its copy and camera, the raw
 * source-layer outlines shown on the "serve" and "encode" steps, and the tile grid of the "serve" step. Plain module (no
 * 'use client'): it is bundled with the EcosystemStory island.
 */
import type { LayerSpecification } from 'maplibre-gl';
import type { ProjectSlug } from '@/content/projects';
import type { MLMap } from '@/lib/maplibre';
import { tileGrid } from '@/lib/tiles';

type Frame = 'none' | 'browser' | 'phone';

interface Step {
  slug: ProjectSlug;
  verb: string;
  body: string;
  seeing: string;
  frame: Frame;
  camera: { center: [number, number]; zoom: number; pitch: number; bearing: number };
}

const CENTER: [number, number] = [2.3418, 48.8576]; // Paris, Île de la Cité

export const STEPS: Step[] = [
  {
    slug: 'martin',
    verb: 'Serve',
    body: 'Martin builds vector tiles on the fly from PostGIS tables and functions, and serves them from PMTiles and MBTiles files: one small tile for each zoom level, column and row.',
    seeing: 'The tile grid of this map and the tiles it is requesting right now.',
    frame: 'none',
    camera: { center: CENTER, zoom: 12.6, pitch: 0, bearing: 0 },
  },
  {
    slug: 'tile-spec',
    verb: 'Encode',
    body: 'Vector tiles carry geometry and attributes rather than pixels. MapLibre Tile (MLT) is a newer encoding of the same data, designed to compress better and decode faster.',
    seeing: 'The raw geometry inside those tiles, coloured by source layer, before any style is applied.',
    frame: 'none',
    camera: { center: CENTER, zoom: 14.6, pitch: 0, bearing: 0 },
  },
  {
    slug: 'style-spec',
    verb: 'Style',
    body: 'A single JSON document decides what to draw, in what order and how it looks. Expressions let styling depend on the data and the zoom level.',
    seeing: 'The same tiles drawn by a real style. The snippet is the actual water layer of the style on screen.',
    frame: 'none',
    camera: { center: CENTER, zoom: 15, pitch: 0, bearing: -12 },
  },
  {
    slug: 'gl-js',
    verb: 'Render',
    body: 'GL JS draws the style on the GPU, in the browser. Vector tiles, 3D buildings, pitch and rotation all come from that one style document.',
    seeing: 'Fill-extrusion buildings rendered live by MapLibre GL JS in this page.',
    frame: 'browser',
    camera: { center: CENTER, zoom: 15.7, pitch: 62, bearing: -28 },
  },
  {
    slug: 'native',
    verb: 'Embed',
    body: 'MapLibre Native renders the same style in Android and iOS apps, on desktop, on embedded devices and in cars, using OpenGL, Metal, Vulkan or WebGPU.',
    seeing: 'The same style in a phone frame. The preview itself is still GL JS running in your browser.',
    frame: 'phone',
    camera: { center: [2.2945, 48.8584], zoom: 15.4, pitch: 56, bearing: 32 },
  },
];

/** How long each step shows before autoplay moves on (ms). */
export const HOLD = 7000;
/** The base style's vector tile source. */
export const SRC = 'openmaptiles';

/** Raw geometry, coloured by OpenMapTiles source layer (steps 1–2). */
export const RAW: { id: string; layer: string; color: string; type: 'line' | 'circle' }[] = [
  { id: 'raw-water', layer: 'water', color: '#4ea1ff', type: 'line' },
  { id: 'raw-landuse', layer: 'landuse', color: '#3ecf8e', type: 'line' },
  { id: 'raw-building', layer: 'building', color: '#c7d2e3', type: 'line' },
  { id: 'raw-transportation', layer: 'transportation', color: '#82b4fe', type: 'line' },
  { id: 'raw-poi', layer: 'poi', color: '#ffb86b', type: 'circle' },
];

export function rawLayers(): LayerSpecification[] {
  return RAW.map((r) =>
    r.type === 'circle'
      ? ({
          id: r.id,
          type: 'circle',
          source: SRC,
          'source-layer': r.layer,
          layout: { visibility: 'none' },
          paint: { 'circle-radius': 2.2, 'circle-color': r.color, 'circle-opacity': 0.9 },
        } as LayerSpecification)
      : ({
          id: r.id,
          type: 'line',
          source: SRC,
          'source-layer': r.layer,
          layout: { visibility: 'none' },
          paint: {
            'line-color': r.color,
            'line-width': r.layer === 'transportation' ? 1.1 : 0.7,
            'line-opacity': r.layer === 'building' ? 0.55 : 0.85,
          },
        } as LayerSpecification),
  );
}

/** Tile grid for the "serve" step: the z/x/y tiles covering the view, as lines + labels. */
export const GRID_SRC = 'estory-grid';
export const gridFor = (m: MLMap) => {
  const b = m.getBounds();
  return tileGrid({ west: b.getWest(), south: b.getSouth(), east: b.getEast(), north: b.getNorth() }, m.getZoom());
};
