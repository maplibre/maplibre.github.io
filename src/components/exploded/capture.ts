'use client';

import type { LayerSpecification, StyleSpecification } from 'maplibre-gl';
import type { MapLibre, MLMap } from '@/lib/maplibre';
import { waitForIdle } from '@/lib/maplibre';
import { layerGroup, STYLE, TERRAIN_SOURCE } from '@/lib/mapStyles';
import { SCENE_VIEW, type MapLayerId } from '@/content/layers';

export interface BuildingShape {
  /** Rings in normalised scene space (0..1, origin top-left). First ring is the outer ring. */
  rings: [number, number][][];
  height: number;
  base: number;
}

export interface SceneCapture {
  textures: Record<MapLayerId, HTMLCanvasElement>;
  elevation: { grid: Float32Array; n: number; min: number; max: number };
  buildings: BuildingShape[];
  /** Ground metres represented by one capture pixel. */
  metersPerPixel: number;
}

const WIRE_LAYERS = ['water', 'landcover', 'landuse', 'park', 'transportation', 'building', 'waterway', 'boundary', 'aeroway'];

export function captureStyle(style: StyleSpecification): StyleSpecification {
  const base = style.layers.filter((l) => l.id !== 'building-3d');
  const wire: LayerSpecification[] = WIRE_LAYERS.map((sl) => ({
    id: `cap-wire-${sl}`,
    type: 'line',
    source: 'openmaptiles',
    'source-layer': sl,
    paint: {
      'line-color': sl === 'transportation' ? '#9ff5cf' : '#6fe0ad',
      'line-width': sl === 'transportation' ? 1 : 0.7,
      'line-opacity': sl === 'building' ? 0.45 : 0.8,
    },
  }));
  wire.push({
    id: 'cap-wire-points',
    type: 'circle',
    source: 'openmaptiles',
    'source-layer': 'poi',
    paint: { 'circle-radius': 2.2, 'circle-color': '#ffffff', 'circle-opacity': 0.9 },
  });
  return {
    ...style,
    sources: { ...style.sources, 'cap-dem': TERRAIN_SOURCE, 'cap-hs': TERRAIN_SOURCE },
    layers: [
      { id: 'cap-terrain-bg', type: 'background', paint: { 'background-color': '#e9e3d8' } },
      ...base,
      {
        id: 'cap-hillshade',
        type: 'hillshade',
        source: 'cap-hs',
        paint: {
          'hillshade-exaggeration': 0.85,
          'hillshade-shadow-color': '#5b4b3a',
          'hillshade-highlight-color': '#fffaf0',
          'hillshade-accent-color': '#8a7358',
        },
      },
      ...wire,
    ],
  };
}

export function visibleFor(group: MapLayerId, l: LayerSpecification): boolean {
  if (l.id === 'cap-terrain-bg' || l.id === 'cap-hillshade') return group === 'terrain';
  if (l.id.startsWith('cap-wire')) return group === 'data';
  const g = layerGroup(l);
  if (group === 'style') return g === 'style';
  if (group === 'roads') return g === 'roads';
  if (group === 'buildings') return l.id === 'building';
  if (group === 'labels') return g === 'labels' && !l.id.includes('one_way');
  return false;
}

function snapshot(map: MLMap, size: number) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  c.getContext('2d')!.drawImage(map.getCanvas(), 0, 0, size, size);
  return c;
}

/* ---------- Mercator helpers (exact, independent of terrain) ---------- */

function makeProjector(ml: MapLibre, center: [number, number], zoom: number, size: number) {
  const c = ml.MercatorCoordinate.fromLngLat(center);
  const world = 512 * Math.pow(2, zoom);
  return {
    toUV(lng: number, lat: number): [number, number] {
      const m = ml.MercatorCoordinate.fromLngLat([lng, lat]);
      return [((m.x - c.x) * world + size / 2) / size, ((m.y - c.y) * world + size / 2) / size];
    },
    fromUV(u: number, v: number): [number, number] {
      const x = c.x + (u * size - size / 2) / world;
      const y = c.y + (v * size - size / 2) / world;
      const ll = new ml.MercatorCoordinate(x, y, 0).toLngLat();
      return [ll.lng, ll.lat];
    },
    mercX: c.x,
    mercY: c.y,
    world,
  };
}

function drawTileGrid(canvas: HTMLCanvasElement, proj: ReturnType<typeof makeProjector>, size: number, font: string) {
  const ctx = canvas.getContext('2d')!;
  const z = 14;
  const n = Math.pow(2, z);
  const left = proj.mercX - size / 2 / proj.world;
  const top = proj.mercY - size / 2 / proj.world;
  const x0 = Math.floor(left * n);
  const y0 = Math.floor(top * n);
  ctx.save();
  ctx.strokeStyle = 'rgba(159,245,207,0.9)';
  ctx.setLineDash([10, 8]);
  ctx.lineWidth = 2;
  ctx.font = `600 18px ${font}`;
  ctx.fillStyle = 'rgba(159,245,207,0.95)';
  for (let tx = x0; tx <= x0 + 2; tx++) {
    for (let ty = y0; ty <= y0 + 2; ty++) {
      const px = (tx / n - left) * proj.world;
      const py = (ty / n - top) * proj.world;
      const w = proj.world / n;
      ctx.strokeRect(px, py, w, w);
      ctx.fillText(`${z}/${tx}/${ty}`, px + 14, py + 30);
    }
  }
  ctx.restore();
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** A schematic of GL JS UI controls, drawn to match the real control layout. */
function drawControls(size: number, proj: ReturnType<typeof makeProjector>, mpp: number, font: string) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d')!;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Navigation control (top right)
  const nx = size - 92;
  const ny = 40;
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 24;
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, nx, ny, 52, 156, 14);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = '#e5e5ea';
  ctx.lineWidth = 2;
  [ny + 52, ny + 104].forEach((y) => {
    ctx.beginPath();
    ctx.moveTo(nx, y);
    ctx.lineTo(nx + 52, y);
    ctx.stroke();
  });
  ctx.strokeStyle = '#1d1d1f';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(nx + 16, ny + 26);
  ctx.lineTo(nx + 36, ny + 26);
  ctx.moveTo(nx + 26, ny + 16);
  ctx.lineTo(nx + 26, ny + 36);
  ctx.moveTo(nx + 16, ny + 78);
  ctx.lineTo(nx + 36, ny + 78);
  ctx.stroke();
  // compass
  ctx.fillStyle = '#e8453c';
  ctx.beginPath();
  ctx.moveTo(nx + 26, ny + 114);
  ctx.lineTo(nx + 34, ny + 130);
  ctx.lineTo(nx + 18, ny + 130);
  ctx.fill();
  ctx.fillStyle = '#8e8e93';
  ctx.beginPath();
  ctx.moveTo(nx + 26, ny + 146);
  ctx.lineTo(nx + 34, ny + 130);
  ctx.lineTo(nx + 18, ny + 130);
  ctx.fill();

  // Scale bar (bottom left), true to length at this zoom
  const meters = 500;
  const px = meters / mpp;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  roundRect(ctx, 36, size - 74, px + 24, 38, 8);
  ctx.fill();
  ctx.strokeStyle = '#1d1d1f';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(48, size - 62);
  ctx.lineTo(48, size - 48);
  ctx.lineTo(48 + px, size - 48);
  ctx.lineTo(48 + px, size - 62);
  ctx.stroke();
  ctx.fillStyle = '#1d1d1f';
  ctx.font = `600 17px ${font}`;
  ctx.fillText('500 m', 58, size - 56);

  // Attribution (bottom right)
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  roundRect(ctx, size - 300, size - 64, 264, 30, 15);
  ctx.fill();
  ctx.fillStyle = '#424245';
  ctx.font = `500 14px ${font}`;
  ctx.fillText('© OpenMapTiles © OpenStreetMap', size - 284, size - 44);

  // Marker + popup at Coit Tower
  const [u, v] = proj.toUV(-122.4058, 37.8024);
  const mx = u * size;
  const my = v * size;
  ctx.fillStyle = '#285daa';
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.arc(mx, my - 34, 18, Math.PI, 0);
  ctx.quadraticCurveTo(mx + 18, my - 18, mx, my);
  ctx.quadraticCurveTo(mx - 18, my - 18, mx - 18, my - 34);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mx, my - 34, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = 'rgba(0,0,0,0.3)';
  ctx.shadowBlur = 24;
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, mx - 110, my - 150, 220, 82, 14);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(mx - 12, my - 69);
  ctx.lineTo(mx, my - 56);
  ctx.lineTo(mx + 12, my - 69);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#1d1d1f';
  ctx.font = `700 20px ${font}`;
  ctx.fillText('Coit Tower', mx - 92, my - 118);
  ctx.fillStyle = '#6e6e73';
  ctx.font = `500 15px ${font}`;
  ctx.fillText('Popup · queryRenderedFeatures', mx - 92, my - 92);

  // Gesture hint: pinch / rotate ring
  const gx = size * 0.3;
  const gy = size * 0.62;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 3;
  ctx.setLineDash([12, 10]);
  ctx.beginPath();
  ctx.arc(gx, gy, 70, -Math.PI * 0.15, Math.PI * 1.35);
  ctx.stroke();
  ctx.setLineDash([]);
  [
    [gx - 50, gy - 50],
    [gx + 50, gy + 50],
  ].forEach(([x, y]) => {
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath();
    ctx.arc(x, y, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(40,93,170,0.9)';
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();
  });
  return c;
}

/**
 * Renders the scene once with an offscreen MapLibre map and slices it into
 * per-layer textures, a real elevation grid and real building footprints.
 */
export async function captureScene(ml: MapLibre, onProgress: (p: number, label: string) => void): Promise<SceneCapture> {
  const size = SCENE_VIEW.size;
  const { center, zoom } = SCENE_VIEW;
  const el = document.createElement('div');
  Object.assign(el.style, {
    position: 'fixed',
    left: '-20000px',
    top: '0',
    width: `${size}px`,
    height: `${size}px`,
    pointerEvents: 'none',
  });
  el.setAttribute('aria-hidden', 'true');
  document.body.appendChild(el);

  const font = getComputedStyle(document.body).fontFamily || 'sans-serif';
  const proj = makeProjector(ml, center, zoom, size);
  const metersPerPixel = (40075016.686 * Math.cos((center[1] * Math.PI) / 180)) / proj.world;

  const map = new ml.Map({
    container: el,
    style: STYLE.liberty,
    center,
    zoom,
    pixelRatio: 1,
    interactive: false,
    attributionControl: false,
    fadeDuration: 0,
    canvasContextAttributes: { preserveDrawingBuffer: true, antialias: true },
    transformStyle: (_p, s) => captureStyle(s),
  });

  try {
    onProgress(0.05, 'Requesting tiles');
    await new Promise<void>((resolve, reject) => {
      map.once('load', () => resolve());
      map.once('error', (e) => {
        if (!map.loaded()) reject(e.error);
      });
    });
    map.setTerrain({ source: 'cap-dem', exaggeration: 1 });
    await waitForIdle(map, 20000);
    onProgress(0.3, 'Sampling elevation');

    const n = 96;
    const grid = new Float32Array(n * n);
    let min = Infinity;
    let max = -Infinity;
    for (let j = 0; j < n; j++) {
      for (let i = 0; i < n; i++) {
        const [lng, lat] = proj.fromUV(i / (n - 1), j / (n - 1));
        const h = Math.max(0, map.queryTerrainElevation([lng, lat]) ?? 0);
        grid[j * n + i] = h;
        min = Math.min(min, h);
        max = Math.max(max, h);
      }
    }
    map.setTerrain(null);

    onProgress(0.4, 'Extracting building footprints');
    const seen = new Set<string>();
    const buildings: BuildingShape[] = [];
    for (const f of map.querySourceFeatures('openmaptiles', { sourceLayer: 'building' })) {
      const g = f.geometry;
      const polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [];
      const height = Number(f.properties?.render_height ?? 8) || 8;
      const base = Number(f.properties?.render_min_height ?? 0) || 0;
      for (const poly of polys) {
        const rings = poly.map((ring) => ring.map(([lng, lat]) => proj.toUV(lng, lat)));
        const [u0, v0] = rings[0][0];
        // Keep only footprints that sit entirely on the scene plane.
        if (rings[0].length < 4 || rings[0].some(([u, v]) => u < 0.002 || u > 0.998 || v < 0.002 || v > 0.998)) continue;
        const key = `${u0.toFixed(5)}:${v0.toFixed(5)}:${rings[0].length}:${height}`;
        if (seen.has(key)) continue;
        seen.add(key);
        buildings.push({ rings, height, base });
      }
    }
    buildings.sort((a, b) => b.height - a.height);
    buildings.length = Math.min(buildings.length, 6000);

    const layers = map.getStyle().layers;
    const textures = {} as Record<MapLayerId, HTMLCanvasElement>;
    const groups: MapLayerId[] = ['data', 'style', 'terrain', 'roads', 'buildings', 'labels'];
    for (let gi = 0; gi < groups.length; gi++) {
      const group = groups[gi];
      onProgress(0.45 + (gi / groups.length) * 0.5, `Rendering layer: ${group}`);
      for (const l of layers) map.setLayoutProperty(l.id, 'visibility', visibleFor(group, l) ? 'visible' : 'none');
      await waitForIdle(map, 15000);
      textures[group] = snapshot(map, size);
    }
    drawTileGrid(textures.data, proj, size, font);
    textures.controls = drawControls(size, proj, metersPerPixel, font);
    onProgress(1, 'Ready');
    return { textures, elevation: { grid, n, min, max }, buildings, metersPerPixel };
  } finally {
    map.remove();
    el.remove();
  }
}
