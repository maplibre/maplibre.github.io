import { TERRAIN_URL, type ControlId, type StudioConfig } from './types';
import {
  bnds,
  citiesJSON,
  dataPaint,
  esc,
  indent,
  js,
  lat,
  lit,
  lng,
  logoAsOption,
  popup,
  ptext,
  ptitle,
  q,
  r,
  terrainSource,
  zoom,
} from './shared';

/* ---------- GL JS (shared by HTML and React) ---------- */

function webControlArgs(c: StudioConfig, id: ControlId) {
  const o: Record<string, string | number | boolean> = {};
  if (id === 'navigation') {
    if (!c.nav.showZoom) o.showZoom = false;
    if (!c.nav.showCompass) o.showCompass = false;
    if (c.nav.visualizePitch) o.visualizePitch = true;
  }
  if (id === 'geolocate' && c.geolocate.trackUserLocation) o.trackUserLocation = true;
  if (id === 'scale' && c.scale.unit !== 'metric') o.unit = c.scale.unit;
  if (id === 'attribution') o.compact = c.attribution.compact;
  if (id === 'terrain') {
    o.source = 'terrain';
    o.exaggeration = c.exaggeration;
  }
  return lit(o);
}

const WEB_ORDER: { id: ControlId; cls: string }[] = [
  { id: 'navigation', cls: 'NavigationControl' },
  { id: 'geolocate', cls: 'GeolocateControl' },
  { id: 'fullscreen', cls: 'FullscreenControl' },
  { id: 'scale', cls: 'ScaleControl' },
  { id: 'globe', cls: 'GlobeControl' },
  { id: 'terrain', cls: 'TerrainControl' },
  { id: 'logo', cls: 'LogoControl' },
  { id: 'attribution', cls: 'AttributionControl' },
];

/** Map options + statements after construction, as GL JS source (2-space indented, no outer indent). */
function glBody(c: StudioConfig, container: string) {
  const cam = c.camera;
  const o: string[] = [
    `container: ${container},`,
    `style: ${q(c.style)}, // stylesheet location`,
    `center: [${lng(c)}, ${lat(c)}], // starting position [lng, lat]`,
    c.flyIn ? `zoom: 0.5, // start zoomed out, then fly in (below)` : `zoom: ${zoom(c)}, // starting zoom`,
  ];
  if (cam.pitch && !c.flyIn) o.push(`pitch: ${cam.pitch},`);
  if (cam.bearing && !c.flyIn) o.push(`bearing: ${cam.bearing},`);
  if (c.minZoom > 0) o.push(`minZoom: ${c.minZoom},`);
  if (c.maxZoom < 22) o.push(`maxZoom: ${c.maxZoom},`);
  if (cam.pitch > 60) o.push('maxPitch: 85,');
  const attr = c.controls.attribution;
  const attrDefault = attr.on && attr.position === 'bottom-right';
  o.push(attrDefault ? `attributionControl: { compact: ${c.attribution.compact} },` : 'attributionControl: false,');
  if (logoAsOption(c)) o.push('maplibreLogo: true,');
  const g = c.gestures;
  if (!c.interactive) o.push('interactive: false, // a static map: no gestures');
  else {
    if (!g.pan) o.push('dragPan: false,');
    if (!g.zoom) o.push('scrollZoom: false,', 'boxZoom: false,', 'touchZoomRotate: false,');
    if (!g.rotate) o.push('dragRotate: false,');
    if (!g.pitch) o.push('pitchWithRotate: false,', 'touchPitch: false,');
    if (!g.doubleClickZoom || !g.zoom) o.push('doubleClickZoom: false,');
    if (!g.keyboard) o.push('keyboard: false,');
    if (c.cooperativeGestures) o.push('cooperativeGestures: true, // ⌘/Ctrl + scroll to zoom');
  }
  const bb = bnds(c);
  if (bb) o.push(`maxBounds: [[${bb.w}, ${bb.s}], [${bb.e}, ${bb.n}]], // keep the camera inside this area`);
  if (!c.renderWorldCopies) o.push('renderWorldCopies: false,');
  if (c.hash) o.push('hash: true, // keep the view in the URL');

  const blocks: string[] = [];
  if (c.interactive && !g.rotate && g.zoom)
    blocks.push('// Pinch still zooms, but no longer rotates\nmap.touchZoomRotate.disableRotation();');
  const ctl: string[] = [];
  const ordered = [...c.order, ...WEB_ORDER.map((w) => w.id).filter((id) => !c.order.includes(id))];
  for (const k of ordered.map((id) => WEB_ORDER.find((w) => w.id === id)!)) {
    const s = c.controls[k.id];
    if (!s.on || (k.id === 'attribution' && attrDefault) || (k.id === 'logo' && logoAsOption(c))) continue;
    // GeolocateControl's options argument is required by the type definitions.
    const args = webControlArgs(c, k.id) || (k.id === 'geolocate' ? '{}' : '');
    ctl.push(`map.addControl(new maplibregl.${k.cls}(${args}), '${s.position}');`);
  }
  if (ctl.length) blocks.push(['// Controls, each placed in a corner of the map', ...ctl].join('\n'));
  if (c.marker.on) {
    const m = c.marker;
    const pp = c.popup;
    const mo: Record<string, string | number | boolean> = { color: m.color };
    if (m.scale !== 1) mo.scale = m.scale;
    if (m.rotation) mo.rotation = m.rotation;
    if (m.opacity < 1) mo.opacity = String(m.opacity);
    if (m.alignMap) {
      mo.rotationAlignment = 'map';
      mo.pitchAlignment = 'map';
    }
    if (m.draggable) mo.draggable = true;
    let p = '';
    if (popup(c)) {
      const po: Record<string, string | number | boolean> = {};
      if (!pp.closeButton) po.closeButton = false;
      if (!pp.closeOnClick) po.closeOnClick = false;
      if (pp.maxWidth !== 240) po.maxWidth = `${pp.maxWidth}px`;
      if (pp.anchor !== 'auto') po.anchor = pp.anchor;
      const content = ptitle(c)
        ? `.setHTML(${q(`<strong>${esc(ptitle(c))}</strong>${ptext(c) ? `<p>${esc(ptext(c))}</p>` : ''}`)})`
        : `.setText(${q(ptext(c))})`;
      p = `\n  .setPopup(new maplibregl.Popup(${lit(po)})${content})`;
    }
    const open = popup(c) && pp.openOnLoad ? '\nmarker.togglePopup(); // open the popup right away' : '';
    blocks.push(
      `// A marker${popup(c) ? ' with a popup (click the marker to open it)' : ''}\n${open ? 'const marker = ' : ''}new maplibregl.Marker(${lit(mo)})\n  .setLngLat([${r(m.at[0], 4)}, ${r(m.at[1], 4)}])${p}\n  .addTo(map);${open}`,
    );
  }
  const onLoad: string[] = [];
  if (c.globe) onLoad.push(`map.setProjection({ type: 'globe' }); // show the Earth as a globe`);
  if (terrainSource(c)) onLoad.push(`map.addSource('terrain', { type: 'raster-dem', url: '${TERRAIN_URL}', tileSize: 256 });`);
  if (c.terrain) onLoad.push(`map.setTerrain({ source: 'terrain', exaggeration: ${c.exaggeration} }); // 3D terrain`);
  if (c.data.on) {
    onLoad.push(
      `// Your data: a GeoJSON source, drawn by a ${c.data.kind} layer`,
      `map.addSource('cities', { type: 'geojson', data: cities });`,
    );
    onLoad.push(`map.addLayer({ id: 'cities', type: '${c.data.kind}', source: 'cities', paint: ${js(dataPaint(c))} });`);
  }
  if (c.sky && c.globe)
    onLoad.push(
      `map.setSky({ 'sky-color': '#0b1d3a', 'horizon-color': '#9ec9ff', 'atmosphere-blend': ['interpolate', ['linear'], ['zoom'], 0, 1, 5, 1, 7, 0] });`,
    );
  if (onLoad.length)
    blocks.push(
      `// Runs every time the style finishes loading\nmap.on('style.load', () => {\n${indent(onLoad.join('\n'), 2)}\n});`,
    );
  if (c.flyIn) {
    const fly = [
      `center: [${lng(c)}, ${lat(c)}]`,
      `zoom: ${zoom(c)}`,
      ...(cam.pitch ? [`pitch: ${cam.pitch}`] : []),
      ...(cam.bearing ? [`bearing: ${cam.bearing}`] : []),
    ];
    blocks.push(
      `// Fly from the whole world to the start point once the map is ready\nmap.once('load', () => {\n  map.flyTo({ ${fly.join(', ')}, duration: 4000, essential: true });\n});`,
    );
  }
  if (c.logClicks)
    blocks.push(
      `// Log where the map was clicked; replace this with your own logic\nmap.on('click', (e) => {\n  console.log('Clicked at', e.lngLat.toArray());\n});`,
    );

  // The sample data goes last so the map code reads first (it's only used once the style loads).
  const data = c.data.on ? `// Sample data: large cities, population in millions\nconst cities = ${citiesJSON('')};` : '';
  return { options: o.join('\n'), after: blocks.join('\n\n'), data };
}

export function html(c: StudioConfig) {
  const b = glBody(c, `'map'`);
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>My first MapLibre map</title>
  <link href="https://unpkg.com/maplibre-gl@^6/dist/maplibre-gl.css" rel="stylesheet" />
  <style>
    html, body, #map { height: 100%; margin: 0; }
  </style>
</head>
<body>
  <div id="map"></div>

  <script type="module">
    import * as maplibregl from 'https://unpkg.com/maplibre-gl@^6/dist/maplibre-gl.mjs';

    // Create the map inside <div id="map">
    const map = new maplibregl.Map({
${indent(b.options, 6)}
    });
${b.after ? `\n${indent(b.after, 4)}\n` : ''}${b.data ? `\n${indent(b.data, 4)}\n` : ''}  </script>
</body>
</html>
`;
}

export function react(c: StudioConfig) {
  const b = glBody(c, 'container.current');
  return `// React + Vite. Other bundlers: see "Installation" in the GL JS docs for the worker URL.
import { useEffect, useRef } from 'react';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';

maplibregl.setWorkerUrl(workerUrl);

export default function Map() {
  const container = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!container.current) return;
    // Create the map once, when the component mounts
    const map = new maplibregl.Map({
${indent(b.options, 6)}
    });
${b.after ? `\n${indent(b.after, 4)}\n` : ''}
    // Clean up when the component unmounts
    return () => map.remove();
  }, []);

  return <div ref={container} style={{ width: '100%', height: 400 }} />;
}
${b.data ? `\n${b.data}\n` : ''}`;
}
