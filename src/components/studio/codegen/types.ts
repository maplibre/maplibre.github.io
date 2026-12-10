/*
 * Config types and target metadata for the Quickstart Studio code generators.
 *
 * One config, six targets. Every line maps to a public API of an official MapLibre SDK; names were
 * checked against the SDK sources (GL JS 6.x d.ts, MapLibre Native iOS MLNMapView.h and Android
 * UiSettings/MapLibreMap, @maplibre/maplibre-react-native 11.x, maplibre_gl 0.28 for Flutter).
 * Options a platform doesn't offer are left out of that platform's code and listed in a comment.
 */

export type Position = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
export type ControlId = 'navigation' | 'geolocate' | 'fullscreen' | 'scale' | 'globe' | 'terrain' | 'logo' | 'attribution';
export type Unit = 'metric' | 'imperial' | 'nautical';
export type Gesture = 'pan' | 'zoom' | 'rotate' | 'pitch' | 'doubleClickZoom' | 'keyboard';
export type PopupAnchor = 'auto' | 'top' | 'bottom' | 'left' | 'right';
export type Target = 'html' | 'react' | 'react-native' | 'ios' | 'android' | 'flutter';

export interface Camera {
  center: [number, number];
  zoom: number;
  pitch: number;
  bearing: number;
}

export interface StudioConfig {
  style: string;
  camera: Camera;
  minZoom: number;
  maxZoom: number;
  controls: Record<ControlId, { on: boolean; position: Position }>;
  nav: { showZoom: boolean; showCompass: boolean; visualizePitch: boolean };
  geolocate: { trackUserLocation: boolean };
  scale: { unit: Unit };
  attribution: { compact: boolean };
  marker: {
    on: boolean;
    at: [number, number];
    color: string;
    scale: number;
    rotation: number;
    opacity: number;
    /** Lie flat and rotate with the map (rotationAlignment / pitchAlignment: 'map'). */
    alignMap: boolean;
    draggable: boolean;
  };
  popup: {
    title: string;
    text: string;
    openOnLoad: boolean;
    closeButton: boolean;
    closeOnClick: boolean;
    maxWidth: number;
    anchor: PopupAnchor;
  };
  globe: boolean;
  terrain: boolean;
  exaggeration: number;
  gestures: Record<Gesture, boolean>;
  cooperativeGestures: boolean;
  renderWorldCopies: boolean;
  hash: boolean;
  /** false = a static map: every gesture off. */
  interactive: boolean;
  /** Restrict the camera to these bounds: [[west, south], [east, north]]. */
  maxBounds: [[number, number], [number, number]] | null;
  /** Atmosphere halo + space colour around the globe (style spec `sky`). */
  sky: boolean;
  /** Start zoomed out and fly to the start point once loaded. */
  flyIn: boolean;
  /** Log the clicked coordinate to the console. */
  logClicks: boolean;
  /** A sample GeoJSON data layer (world cities) drawn as circles or a heatmap. */
  data: { on: boolean; kind: 'circle' | 'heatmap'; color: string; radius: number; sizeBy: boolean };
  /** Order controls are added in — controls sharing a corner stack in this order. */
  order: ControlId[];
}

export const DEMO_STYLE = 'https://demotiles.maplibre.org/style.json';
export const TERRAIN_URL = 'https://demotiles.maplibre.org/terrain-tiles/tiles.json';

export const TARGETS: { id: Target; label: string; file: string; lang: string; install: string; installLang: string }[] = [
  {
    id: 'html',
    label: 'HTML',
    file: 'index.html',
    lang: 'html',
    install: 'No install — loads GL JS from a CDN. Serve the folder, e.g. npx serve',
    installLang: 'text',
  },
  {
    id: 'react',
    label: 'React',
    file: 'Map.tsx',
    lang: 'tsx',
    install: 'npm create vite@latest my-map -- --template react-ts && cd my-map && npm install maplibre-gl',
    installLang: 'bash',
  },
  {
    id: 'react-native',
    label: 'React Native',
    file: 'App.tsx',
    lang: 'tsx',
    install: 'npm install @maplibre/maplibre-react-native',
    installLang: 'bash',
  },
  {
    id: 'ios',
    label: 'iOS',
    file: 'ViewController.swift',
    lang: 'swift',
    install: 'Swift Package: https://github.com/maplibre/maplibre-gl-native-distribution',
    installLang: 'text',
  },
  {
    id: 'android',
    label: 'Android',
    file: 'MainActivity.kt',
    lang: 'kotlin',
    install: 'implementation("org.maplibre.gl:android-sdk:13.7.1")',
    installLang: 'kotlin',
  },
  {
    id: 'flutter',
    label: 'Flutter',
    file: 'main.dart',
    lang: 'dart',
    install: 'flutter pub add maplibre_gl',
    installLang: 'bash',
  },
];

/** What each option is called on platforms that support it — drives the "Web only" badges. */
export const WEB_ONLY = {
  zoomButtons: 'Zoom buttons',
  fullscreen: 'Fullscreen',
  globe: 'Globe',
  terrain: 'Terrain',
  cooperativeGestures: 'Cooperative gestures',
  renderWorldCopies: 'World copies',
  hash: 'URL hash',
  keyboard: 'Keyboard',
} as const;
