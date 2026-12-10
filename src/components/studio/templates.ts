import type { StudioConfig } from './codegen';

type DeviceId = 'browser' | 'ios' | 'android' | 'embedded';

const only = (b: StudioConfig, on: (keyof StudioConfig['controls'])[]) =>
  Object.fromEntries(
    Object.entries(b.controls).map(([k, v]) => [k, { ...v, on: on.includes(k as keyof StudioConfig['controls']) }]),
  ) as StudioConfig['controls'];

/** Starter setups. Each is a partial config merged over the Studio defaults. */
export const TEMPLATES: {
  id: string;
  name: string;
  blurb: string;
  device?: DeviceId;
  config: (base: StudioConfig) => StudioConfig;
}[] = [
  {
    id: 'locator',
    name: 'Store locator',
    blurb: 'City view, locate-me and zoom controls, and a pinned store with its popup open.',
    config: (b) => ({
      ...b,
      style: 'https://tiles.openfreemap.org/styles/positron',
      camera: { center: [-0.1276, 51.5072], zoom: 12.5, pitch: 0, bearing: 0 },
      globe: false,
      controls: {
        ...b.controls,
        navigation: { on: true, position: 'top-right' },
        geolocate: { on: true, position: 'top-right' },
        scale: { on: true, position: 'bottom-left' },
      },
      marker: { ...b.marker, on: true, at: [-0.1276, 51.5072], color: '#e5484d' },
      popup: { ...b.popup, title: 'Our London store', text: 'Open daily 9:00–18:00', openOnLoad: true },
    }),
  },
  {
    id: 'hero',
    name: 'Static hero map',
    blurb: 'A non-interactive globe that flies in on load, for a landing page.',
    config: (b) => ({
      ...b,
      style: 'https://demotiles.maplibre.org/style.json',
      camera: { center: [12, 28], zoom: 1.6, pitch: 0, bearing: 0 },
      globe: true,
      sky: true,
      flyIn: true,
      interactive: false,
      controls: Object.fromEntries(
        Object.entries(b.controls).map(([k, v]) => [k, { ...v, on: k === 'attribution' }]),
      ) as StudioConfig['controls'],
    }),
  },
  {
    id: 'mobile',
    name: 'Mobile app',
    blurb: 'Detailed streets, a compass and user location, previewed on a phone.',
    device: 'ios',
    config: (b) => ({
      ...b,
      style: 'https://tiles.openfreemap.org/styles/liberty',
      camera: { center: [2.3522, 48.8566], zoom: 13, pitch: 45, bearing: -15 },
      globe: false,
      nav: { ...b.nav, showZoom: false, showCompass: true },
      controls: {
        ...b.controls,
        navigation: { on: true, position: 'top-right' },
        geolocate: { on: true, position: 'top-right' },
      },
    }),
  },
  {
    id: 'terrain',
    name: '3D terrain explorer',
    blurb: 'The Alps in 3D, with a pitch-aware compass and a terrain toggle.',
    config: (b) => ({
      ...b,
      camera: { center: [11.39, 47.27], zoom: 11.5, pitch: 62, bearing: -30 },
      globe: false,
      terrain: true,
      nav: { ...b.nav, visualizePitch: true },
      controls: { ...b.controls, terrain: { on: true, position: 'top-right' } },
    }),
  },
  {
    id: 'data',
    name: 'Data visualisation',
    blurb: 'World cities sized by population on a dark basemap.',
    config: (b) => ({
      ...b,
      style: 'https://tiles.openfreemap.org/styles/dark',
      camera: { center: [40, 25], zoom: 1.4, pitch: 0, bearing: 0 },
      globe: true,
      data: { on: true, kind: 'circle', color: '#ff9f43', radius: 7, sizeBy: true },
    }),
  },
  {
    id: 'outdoor',
    name: 'Outdoor & hiking',
    blurb: 'Alpine terrain with a scale bar and your location.',
    config: (b) => ({
      ...b,
      camera: { center: [11.39, 47.27], zoom: 12.2, pitch: 55, bearing: 20 },
      globe: false,
      terrain: true,
      exaggeration: 1.3,
      controls: {
        ...only(b, ['navigation', 'geolocate', 'scale', 'attribution']),
        scale: { on: true, position: 'bottom-left' },
      },
      nav: { ...b.nav, visualizePitch: true },
      scale: { unit: 'metric' },
    }),
  },
  {
    id: 'travel',
    name: 'Travel story',
    blurb: 'Fly in from space to a pinned destination with its story open.',
    config: (b) => ({
      ...b,
      style: 'https://tiles.openfreemap.org/styles/liberty',
      camera: { center: [139.7671, 35.6812], zoom: 11, pitch: 40, bearing: -10 },
      globe: true,
      sky: true,
      flyIn: true,
      marker: { ...b.marker, on: true, at: [139.7671, 35.6812], color: '#e5484d', scale: 1.2 },
      popup: { ...b.popup, title: 'Tokyo', text: 'Day 1: arriving at Tokyo Station.', openOnLoad: true },
    }),
  },
  {
    id: 'embed',
    name: 'Article embed',
    blurb: 'A map inside an article that only zooms with ⌘/Ctrl + scroll, so the page still scrolls.',
    config: (b) => ({
      ...b,
      style: 'https://tiles.openfreemap.org/styles/positron',
      camera: { center: [-73.9857, 40.7484], zoom: 13, pitch: 0, bearing: 0 },
      globe: false,
      cooperativeGestures: true,
      gestures: { ...b.gestures, rotate: false, pitch: false },
      controls: only(b, ['navigation', 'attribution']),
      nav: { ...b.nav, showCompass: false },
      marker: { ...b.marker, on: true, at: [-73.9857, 40.7484], color: '#3887be' },
      popup: { ...b.popup, title: 'Empire State Building', text: '', openOnLoad: false },
    }),
  },
  {
    id: 'heatmap',
    name: 'Population heatmap',
    blurb: 'Where the world’s largest cities are, as a heatmap on a dark globe.',
    config: (b) => ({
      ...b,
      style: 'https://tiles.openfreemap.org/styles/dark',
      camera: { center: [60, 22], zoom: 1.5, pitch: 0, bearing: 0 },
      globe: true,
      sky: true,
      data: { on: true, kind: 'heatmap', color: '#ff9f43', radius: 8, sizeBy: false },
      controls: only(b, ['navigation', 'attribution']),
    }),
  },
  {
    id: 'dashboard',
    name: 'In-car display',
    blurb: 'A dark, tilted, distraction-free map for an embedded screen.',
    device: 'embedded',
    config: (b) => ({
      ...b,
      style: 'https://tiles.openfreemap.org/styles/dark',
      camera: { center: [13.405, 52.52], zoom: 15.5, pitch: 60, bearing: 30 },
      globe: false,
      controls: only(b, ['attribution']),
      attribution: { compact: true },
      gestures: { ...b.gestures, keyboard: false },
      marker: { ...b.marker, on: true, at: [13.405, 52.52], color: '#30a46c', alignMap: true },
      popup: { ...b.popup, title: '', text: '' },
    }),
  },
  {
    id: 'realestate',
    name: 'Listing map',
    blurb: 'A bright street map with a property pin, scale in miles and a locate button.',
    config: (b) => ({
      ...b,
      style: 'https://tiles.openfreemap.org/styles/bright',
      camera: { center: [-122.4194, 37.7749], zoom: 14, pitch: 0, bearing: 0 },
      globe: false,
      controls: { ...only(b, ['navigation', 'geolocate', 'scale', 'attribution']), scale: { on: true, position: 'bottom-left' } },
      scale: { unit: 'imperial' },
      marker: { ...b.marker, on: true, at: [-122.4194, 37.7749], color: '#8e4ec6' },
      popup: { ...b.popup, title: '3-bed apartment', text: '1,250 sq ft · Mission District', openOnLoad: true },
    }),
  },
];
