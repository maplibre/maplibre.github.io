import { DEMO_STYLE, type Camera, type ControlId, type Gesture, type Position, type StudioConfig, type Target } from './codegen';

/* ---------- Studio configuration: option lists, presets and defaults (no UI in here) ---------- */

export type Platform = 'browser' | 'ios' | 'android' | 'embedded';
export type Form = 'phone' | 'tablet';
/** The concrete frame drawn on the stage. */
export type Frame = 'browser' | 'iphone' | 'ipad' | 'android' | 'atablet' | 'embedded';
export type Tab = 'init' | 'interaction' | 'controls' | 'marker' | 'more';

/** How each code target appears in the language picker. */
export const LANG_META: Record<Target, { name: string; sub: string; badge: string; color: string }> = {
  html: { name: 'HTML', sub: 'GL JS from a CDN · no build step', badge: '</>', color: '#e44d26' },
  react: { name: 'React', sub: 'GL JS + Vite · TypeScript', badge: 'TSX', color: '#149eca' },
  'react-native': { name: 'React Native', sub: '@maplibre/maplibre-react-native', badge: 'RN', color: '#5b6ee1' },
  ios: { name: 'iOS', sub: 'Swift · UIKit · MapLibre Native', badge: 'Swift', color: '#f05138' },
  android: { name: 'Android', sub: 'Kotlin · MapLibre Native', badge: 'Kt', color: '#7f52ff' },
  flutter: { name: 'Flutter', sub: 'Dart · maplibre_gl', badge: 'Dart', color: '#0175c2' },
};
export const frameOf = (p: Platform, f: Form): Frame =>
  p === 'ios' ? (f === 'phone' ? 'iphone' : 'ipad') : p === 'android' ? (f === 'phone' ? 'android' : 'atablet') : p;

export const CONTROLS: { id: ControlId; name: string; hint: string; web?: boolean }[] = [
  { id: 'navigation', name: 'Navigation', hint: 'Zoom buttons · compass' },
  { id: 'geolocate', name: 'User location', hint: 'Locate the user' },
  { id: 'scale', name: 'Scale bar', hint: 'Distance scale' },
  { id: 'logo', name: 'Logo', hint: 'MapLibre logo' },
  { id: 'attribution', name: 'Attribution', hint: 'Data credits' },
  { id: 'globe', name: 'Globe', hint: 'Globe ↔ flat toggle', web: true },
  { id: 'terrain', name: 'Terrain', hint: '3D terrain toggle', web: true },
];

export const GESTURES: { id: Gesture; label: string }[] = [
  { id: 'pan', label: 'Pan' },
  { id: 'zoom', label: 'Zoom' },
  { id: 'rotate', label: 'Rotate' },
  { id: 'pitch', label: 'Tilt' },
  { id: 'doubleClickZoom', label: 'Double-tap' },
];

export const START: { label: string; camera: Camera }[] = [
  { label: 'Quickstart', camera: { center: [-74.5, 40], zoom: 9, pitch: 0, bearing: 0 } },
  { label: 'World', camera: { center: [10, 25], zoom: 1.2, pitch: 0, bearing: 0 } },
  { label: 'Europe', camera: { center: [12, 50], zoom: 3.4, pitch: 0, bearing: 0 } },
  { label: 'Japan', camera: { center: [138.5, 36.5], zoom: 4.2, pitch: 40, bearing: -20 } },
  // The demo terrain tiles cover the Alps around Innsbruck.
  { label: 'Alps', camera: { center: [11.39, 47.27], zoom: 11.5, pitch: 62, bearing: -30 } },
];

/** Key-free styles: MapLibre's own demo tiles, and OpenFreeMap's OpenStreetMap styles. */
export const STYLES: { name: string; by: string; url: string; swatch: string }[] = [
  {
    name: 'Demo tiles',
    by: 'MapLibre',
    url: DEMO_STYLE,
    swatch: 'linear-gradient(135deg, #c8e6a0 0 45%, #f5c6a5 45% 70%, #bfe3f5 70%)',
  },
  {
    name: 'Liberty',
    by: 'OpenFreeMap · OSM',
    url: 'https://tiles.openfreemap.org/styles/liberty',
    swatch: 'linear-gradient(135deg, #f2efe9 0 50%, #aad3df 50% 70%, #f7c873 70%)',
  },
  {
    name: 'Positron',
    by: 'OpenFreeMap · OSM',
    url: 'https://tiles.openfreemap.org/styles/positron',
    swatch: 'linear-gradient(135deg, #fafaf8 0 55%, #d4dadc 55%)',
  },
  {
    name: 'Bright',
    by: 'OpenFreeMap · OSM',
    url: 'https://tiles.openfreemap.org/styles/bright',
    swatch: 'linear-gradient(135deg, #f8f4f0 0 45%, #a0c8f0 45% 70%, #e6b450 70%)',
  },
  {
    name: 'Dark',
    by: 'OpenFreeMap · OSM',
    url: 'https://tiles.openfreemap.org/styles/dark',
    swatch: 'linear-gradient(135deg, #1f2430 0 55%, #3d4a5c 55%)',
  },
];

export const CUSTOM_SWATCH = 'repeating-linear-gradient(45deg, #2a2f3a 0 4px, #1c2029 4px 8px)';
export const hostOf = (u: string) => {
  try {
    return new URL(u).host;
  } catch {
    return u;
  }
};

export const COLORS = ['#3887be', '#e5484d', '#30a46c', '#f5a524', '#8e4ec6', '#111725'];
export const POSITIONS: Position[] = ['top-left', 'top-right', 'bottom-left', 'bottom-right'];

export const INITIAL: StudioConfig = {
  style: DEMO_STYLE,
  camera: START[1].camera,
  minZoom: 0,
  maxZoom: 22,
  controls: {
    navigation: { on: true, position: 'top-right' },
    geolocate: { on: false, position: 'top-right' },
    fullscreen: { on: false, position: 'top-right' },
    scale: { on: false, position: 'bottom-left' },
    globe: { on: false, position: 'top-right' },
    terrain: { on: false, position: 'top-right' },
    logo: { on: false, position: 'bottom-left' },
    attribution: { on: true, position: 'bottom-right' },
  },
  nav: { showZoom: true, showCompass: true, visualizePitch: false },
  geolocate: { trackUserLocation: false },
  scale: { unit: 'metric' },
  attribution: { compact: true },
  marker: { on: false, at: [10, 25], color: COLORS[0], scale: 1, rotation: 0, opacity: 1, alignMap: false, draggable: false },
  popup: {
    title: 'Hello from MapLibre',
    text: 'Open-source maps for the web and mobile.',
    openOnLoad: false,
    closeButton: true,
    closeOnClick: true,
    maxWidth: 240,
    anchor: 'auto',
  },
  globe: true,
  terrain: false,
  exaggeration: 1.5,
  gestures: { pan: true, zoom: true, rotate: true, pitch: true, doubleClickZoom: true, keyboard: true },
  cooperativeGestures: false,
  renderWorldCopies: true,
  hash: false,
  interactive: true,
  maxBounds: null,
  sky: true,
  flyIn: false,
  logClicks: false,
  data: { on: false, kind: 'circle', color: '#e5484d', radius: 6, sizeBy: true },
  order: ['navigation', 'geolocate', 'scale', 'logo', 'attribution', 'globe', 'terrain'],
};

export const TABS: { id: Tab; label: string }[] = [
  { id: 'init', label: 'Initial' },
  { id: 'interaction', label: 'Interact' },
  { id: 'controls', label: 'Control' },
  { id: 'marker', label: 'Marker' },
  { id: 'more', label: '•••' },
];

/** Which config keys each tab owns — drives the "changed" dot on the tab. */
export const TAB_KEYS: Record<Tab, (keyof StudioConfig)[]> = {
  init: ['style', 'minZoom', 'maxZoom', 'globe', 'terrain', 'exaggeration', 'renderWorldCopies'],
  interaction: ['interactive', 'gestures', 'cooperativeGestures', 'hash'],
  controls: ['controls', 'nav', 'geolocate', 'scale', 'attribution', 'order'],
  marker: ['marker'],
  more: ['data', 'maxBounds', 'sky', 'flyIn', 'logClicks'],
};
export const changedIn = (c: StudioConfig, t: Tab) =>
  TAB_KEYS[t].some((k) => (k === 'marker' ? c.marker.on : JSON.stringify(c[k]) !== JSON.stringify(INITIAL[k])));

/** `n` rounded to `d` decimals, as a number (camera and marker values are kept short for the generated code). */
export const roundTo = (n: number, d: number) => Number(n.toFixed(d));
