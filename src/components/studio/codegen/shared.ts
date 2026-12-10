import { WEB_ONLY, type StudioConfig } from './types';

/* ---------- helpers ---------- */

export const r = (n: number, d: number) => Number(n.toFixed(d));
export const q = (s: string) => `'${s.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;
export const dq = (s: string) => `"${s.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
export const lit = (o: Record<string, string | number | boolean>) => {
  const e = Object.entries(o);
  return e.length ? `{ ${e.map(([k, v]) => `${k}: ${typeof v === 'string' ? q(v) : v}`).join(', ')} }` : '';
};
/** Gestures in effect: all off when the map isn't interactive. */
export const gest = (c: StudioConfig): StudioConfig['gestures'] =>
  c.interactive ? c.gestures : { pan: false, zoom: false, rotate: false, pitch: false, doubleClickZoom: false, keyboard: false };
export const bnds = (c: StudioConfig) => {
  const b = c.maxBounds;
  return b ? { w: r(b[0][0], 4), s: r(b[0][1], 4), e: r(b[1][0], 4), n: r(b[1][1], 4) } : null;
};
export const lng = (c: StudioConfig) => r(c.camera.center[0], 4);
export const lat = (c: StudioConfig) => r(c.camera.center[1], 4);
export const zoom = (c: StudioConfig) => r(c.camera.zoom, 2);
export const ptitle = (c: StudioConfig) => c.popup.title.trim();
export const ptext = (c: StudioConfig) => c.popup.text.trim();
/** Whether the marker has a popup at all (title or text). */
export const popup = (c: StudioConfig) => !!(ptitle(c) || ptext(c));
/** Sample data: large cities, population in millions (approximate UN WUP 2018-revision estimates, for illustration). */
const CITIES: [string, number, number, number][] = [
  ['Tokyo', 139.69, 35.69, 37],
  ['Delhi', 77.21, 28.61, 32],
  ['Shanghai', 121.47, 31.23, 28],
  ['São Paulo', -46.63, -23.55, 22],
  ['Mexico City', -99.13, 19.43, 22],
  ['Cairo', 31.24, 30.04, 21],
  ['Mumbai', 72.88, 19.08, 21],
  ['Beijing', 116.41, 39.9, 21],
  ['Dhaka', 90.41, 23.81, 22],
  ['New York', -74.01, 40.71, 18],
  ['Karachi', 67.01, 24.86, 17],
  ['Lagos', 3.38, 6.52, 15],
  ['Istanbul', 28.98, 41.01, 15],
  ['Buenos Aires', -58.38, -34.6, 15],
  ['Kinshasa', 15.27, -4.44, 15],
  ['Manila', 120.98, 14.6, 14],
  ['Moscow', 37.62, 55.76, 12],
  ['Paris', 2.35, 48.86, 11],
  ['Los Angeles', -118.24, 34.05, 12],
  ['Jakarta', 106.85, -6.21, 11],
  ['London', -0.13, 51.51, 9],
  ['Lima', -77.04, -12.05, 11],
  ['Bangkok', 100.5, 13.76, 11],
  ['Sydney', 151.21, -33.87, 5],
];
export const citiesGeoJSON = () => ({
  type: 'FeatureCollection' as const,
  features: CITIES.map(([name, x, y, pop]) => ({
    type: 'Feature' as const,
    properties: { name, pop },
    geometry: { type: 'Point' as const, coordinates: [x, y] },
  })),
});
/** GeoJSON source text, one feature per line. */
export const citiesJSON = (pad: string) =>
  `{\n${pad}  "type": "FeatureCollection",\n${pad}  "features": [\n${CITIES.map(
    ([n, x, y, p]) =>
      `${pad}    { "type": "Feature", "properties": { "name": "${n}", "pop": ${p} }, "geometry": { "type": "Point", "coordinates": [${x}, ${y}] } }`,
  ).join(',\n')}\n${pad}  ]\n${pad}}`;
/** Style-spec paint for the data layer, used by GL JS and React Native, and as JSON by the native SDKs. */
export function dataPaint(c: StudioConfig): Record<string, unknown> {
  const d = c.data;
  if (d.kind === 'heatmap')
    return {
      'heatmap-weight': ['interpolate', ['linear'], ['get', 'pop'], 0, 0, 37, 1],
      'heatmap-radius': d.radius * 4,
      'heatmap-opacity': 0.85,
    };
  return {
    'circle-color': d.color,
    'circle-radius': d.sizeBy
      ? ['interpolate', ['linear'], ['get', 'pop'], 5, r(d.radius * 0.6, 1), 37, r(d.radius * 2, 1)]
      : d.radius,
    'circle-stroke-color': '#ffffff',
    'circle-stroke-width': 1.5,
    'circle-opacity': 0.9,
  };
}
export const js = (v: unknown) =>
  JSON.stringify(v).replace(/"/g, "'").replace(/,/g, ', ').replace(/:/g, ': ').replace(/\{/g, '{ ').replace(/\}/g, ' }');
export const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const indent = (s: string, n: number) => s.replace(/^(?=.)/gm, ' '.repeat(n));
/** Native compass = the navigation control's compass. */
export const compassOn = (c: StudioConfig) => c.controls.navigation.on && c.nav.showCompass;
export const terrainSource = (c: StudioConfig) => c.terrain || c.controls.terrain.on;
export const logoAsOption = (c: StudioConfig) => c.controls.logo.on && c.controls.logo.position === 'bottom-left';

/** Options in the config that a native target can't express. */
export function unsupported(c: StudioConfig, extra: string[] = []) {
  const out: string[] = [];
  if (c.controls.navigation.on && c.nav.showZoom) out.push(WEB_ONLY.zoomButtons);
  if (c.controls.fullscreen.on) out.push(WEB_ONLY.fullscreen);
  if (c.controls.globe.on || c.globe) out.push(WEB_ONLY.globe);
  if (c.controls.terrain.on || c.terrain) out.push(WEB_ONLY.terrain);
  if (c.cooperativeGestures) out.push(WEB_ONLY.cooperativeGestures);
  if (!c.renderWorldCopies) out.push(WEB_ONLY.renderWorldCopies);
  if (c.hash) out.push(WEB_ONLY.hash);
  if (c.sky && c.globe) out.push('Atmosphere');
  return [...out, ...extra];
}
