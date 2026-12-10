import { GH, links } from './links';
import { androidSdkVersion } from '@/lib/releases';
import type { Maintainer } from './projects';

interface Platform {
  id: string;
  name: string;
  device: 'laptop' | 'iphone' | 'android' | 'tablet' | 'atablet' | 'dashboard';
  engine: string;
  maintainer: Maintainer;
  /** How to add it, and what the visitor ends up with (shown as the command's result). */
  install: { lang: string; code: string; result: string };
  code: { file: string; lang: string; code: string };
  docs: { label: string; href: string };
  repo: string;
}

const DEMO_STYLE = 'https://demotiles.maplibre.org/style.json';

export const platforms: Platform[] = [
  {
    id: 'web',
    name: 'Web',
    device: 'laptop',
    engine: 'MapLibre GL JS',
    maintainer: 'official',
    install: {
      lang: 'bash',
      code: 'npm install maplibre-gl',
      result: 'added maplibre-gl; import { Map } from "maplibre-gl" to create a map',
    },
    code: {
      file: 'map.ts',
      lang: 'ts',
      code: `import { Map, setWorkerUrl } from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';

// GL JS 6 is ESM-only: point it at its worker (this is the webpack and Next.js way; see the docs for Vite)
setWorkerUrl(new URL('maplibre-gl/dist/maplibre-gl-worker.mjs', import.meta.url).toString());

const map = new Map({
  container: 'map',
  style: '${DEMO_STYLE}',
  center: [2.3522, 48.8566],
  zoom: 12,
});`,
    },
    docs: { label: 'GL JS docs', href: links.gljsDocs },
    repo: `${GH}/maplibre-gl-js`,
  },
  {
    id: 'ios',
    name: 'iOS',
    device: 'iphone',
    engine: 'MapLibre Native',
    maintainer: 'official',
    install: {
      lang: 'text',
      code: 'Swift Package: https://github.com/maplibre/maplibre-gl-native-distribution',
      result: 'MapLibre.xcframework added; import MapLibre in Swift or SwiftUI',
    },
    code: {
      file: 'ViewController.swift',
      lang: 'swift',
      code: `import MapLibre

let mapView = MLNMapView(
    frame: view.bounds,
    styleURL: URL(string: "${DEMO_STYLE}")
)
mapView.setCenter(
    CLLocationCoordinate2D(latitude: 37.7749, longitude: -122.4194),
    zoomLevel: 12, animated: false
)
view.addSubview(mapView)`,
    },
    docs: { label: 'iOS docs', href: links.nativeIos },
    repo: `${GH}/maplibre-native`,
  },
  {
    id: 'android',
    name: 'Android',
    device: 'android',
    engine: 'MapLibre Native',
    maintainer: 'official',
    install: {
      lang: 'kotlin',
      code: `implementation("org.maplibre.gl:android-sdk:${androidSdkVersion}")`,
      result: 'Gradle sync finished; org.maplibre.android.maps.MapView is available',
    },
    code: {
      file: 'MainActivity.kt',
      lang: 'kotlin',
      code: `MapLibre.getInstance(this)
setContentView(R.layout.activity_main)

mapView = findViewById(R.id.mapView)
mapView.onCreate(savedInstanceState)
mapView.getMapAsync { map ->
    map.setStyle("${DEMO_STYLE}")
}`,
    },
    docs: { label: 'Android examples', href: links.nativeAndroidExamples },
    repo: `${GH}/maplibre-native`,
  },
  {
    id: 'react-native',
    name: 'React Native',
    device: 'tablet',
    engine: 'MapLibre React Native → MapLibre Native',
    maintainer: 'org',
    install: {
      lang: 'bash',
      code: 'npm install @maplibre/maplibre-react-native',
      result: 'package added; <Map> renders natively on iOS and Android',
    },
    code: {
      file: 'App.tsx',
      lang: 'tsx',
      code: `import { Map } from '@maplibre/maplibre-react-native';

export default function App() {
  return (
    <Map
      style={{ flex: 1 }}
      mapStyle="${DEMO_STYLE}"
    />
  );
}`,
    },
    docs: { label: 'Repository & docs', href: `${GH}/maplibre-react-native` },
    repo: `${GH}/maplibre-react-native`,
  },
  {
    id: 'flutter',
    name: 'Flutter',
    device: 'atablet',
    engine: 'Flutter MapLibre GL → Native & GL JS',
    maintainer: 'org',
    install: {
      lang: 'bash',
      code: 'flutter pub add maplibre_gl',
      result: 'maplibre_gl added; the MapLibreMap widget works on Android, iOS and web',
    },
    code: {
      file: 'main.dart',
      lang: 'dart',
      code: `import 'package:maplibre_gl/maplibre_gl.dart';

MapLibreMap(
  styleString: '${DEMO_STYLE}',
  initialCameraPosition: const CameraPosition(
    target: LatLng(-33.8688, 151.2093),
    zoom: 12,
  ),
)`,
    },
    docs: { label: 'Repository & docs', href: `${GH}/flutter-maplibre-gl` },
    repo: `${GH}/flutter-maplibre-gl`,
  },
  {
    id: 'desktop',
    name: 'Desktop',
    device: 'laptop',
    engine: 'MapLibre Native core (C++) · Qt',
    maintainer: 'org',
    install: {
      lang: 'text',
      code: 'Build MapLibre Native for Linux, Windows or macOS, or use the Qt bindings',
      result: 'One C++ renderer for Linux, Windows and macOS',
    },
    code: {
      file: 'main.cpp',
      lang: 'cpp',
      code: `// MapLibre Native runs on Linux, Windows and macOS.
// See the developer docs for platform setup:
//   ${links.nativeBook}
//
// Qt bindings (Qt Quick / Qt Widgets):
//   ${GH}/maplibre-native-qt`,
    },
    docs: { label: 'Native developer docs', href: links.nativeBook },
    repo: `${GH}/maplibre-native-qt`,
  },
  {
    id: 'embedded',
    name: 'Embedded',
    device: 'dashboard',
    engine: 'MapLibre Native core (C++)',
    maintainer: 'org',
    install: {
      lang: 'text',
      code: 'Build the MapLibre Native core library for your board or in-car system',
      result: 'The same C++ renderer in cars and embedded devices, with no browser or phone',
    },
    code: {
      file: 'main.cpp',
      lang: 'cpp',
      code: `// The core C++ library draws the map on embedded
// devices and in automotive systems.
// See the developer docs for platform setup:
//   ${links.nativeBook}`,
    },
    docs: { label: 'Native developer docs', href: links.nativeBook },
    repo: `${GH}/maplibre-native`,
  },
];
