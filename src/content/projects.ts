import { GH, links } from './links';
import { androidSdkVersion } from '@/lib/releases';

export type ProjectSlug = 'gl-js' | 'native' | 'style-spec' | 'tile-spec' | 'martin';

interface InstallOption {
  label: string;
  lang: string;
  code: string;
}

interface Project {
  slug: ProjectSlug;
  name: string;
  short: string;
  role: string;
  /** One short label (product cards, the menu) */
  kind: string;
  /** Five or six words for product cards (from the description and capabilities, nothing new). */
  blurb: string;
  /** Description paraphrased from the official maplibre.org project listing. */
  description: string;
  language: string;
  capabilities: string[];
  repo: string;
  /** GitHub "owner/name", used for live release + star data. */
  repoId: string;
  /** The licence as the project's licence file states it */
  license: string;
  /** Release tags of this product start with this (repos that release several projects tag each) */
  releasePrefix?: string;
  /** Reading material by default; `demo` marks a live example, `tool` an editor or plugin list (the fact sheet rows). */
  docs: { label: string; href: string; group?: 'demo' | 'tool' }[];
  install: InstallOption[];
  quickstart: InstallOption;
  accent: string;
}

export const projects: Project[] = [
  {
    slug: 'gl-js',
    name: 'MapLibre GL JS',
    short: 'GL JS',
    role: 'Web mapping engine',
    kind: 'Web renderer',
    blurb: 'Interactive vector maps for the web',
    description:
      'An open-source TypeScript library for publishing maps on your website, with GPU-accelerated vector tile rendering.',
    language: 'TypeScript · WebGL 2',
    capabilities: [
      'GPU-accelerated vector and raster tile rendering',
      'Globe projection with atmosphere and sky',
      '3D terrain, hillshade and fill-extrusion buildings',
      'Data-driven styling with expressions',
      'GeoJSON sources with clustering and heatmaps',
      'Custom WebGL layers, controls, markers and popups',
    ],
    repo: `${GH}/maplibre-gl-js`,
    repoId: 'maplibre/maplibre-gl-js',
    license: 'BSD-3-Clause',
    releasePrefix: 'v',
    docs: [
      { label: 'Documentation', href: links.gljsDocs },
      { label: 'API reference', href: links.gljsApi },
      { label: 'Examples', href: links.gljsExamples, group: 'demo' },
      { label: 'Plugins', href: links.gljsPlugins, group: 'tool' },
    ],
    install: [
      { label: 'npm', lang: 'bash', code: 'npm install maplibre-gl' },
      {
        label: 'CDN',
        lang: 'html',
        code: `<link href="https://unpkg.com/maplibre-gl@^6/dist/maplibre-gl.css" rel="stylesheet" />
<script type="module">
  import * as maplibregl from 'https://unpkg.com/maplibre-gl@^6/dist/maplibre-gl.mjs';
</script>`,
      },
    ],
    quickstart: {
      label: 'index.html',
      lang: 'html',
      code: `<link href="https://unpkg.com/maplibre-gl@^6/dist/maplibre-gl.css" rel="stylesheet" />
<div id="map" style="width: 100%; height: 400px"></div>

<script type="module">
  import * as maplibregl from 'https://unpkg.com/maplibre-gl@^6/dist/maplibre-gl.mjs';

  const map = new maplibregl.Map({
    container: 'map',
    style: 'https://demotiles.maplibre.org/style.json', // stylesheet location
    center: [-74.5, 40], // starting position [lng, lat]
    zoom: 9, // starting zoom
  });
</script>`,
    },
    accent: '#95befa',
  },
  {
    slug: 'native',
    name: 'MapLibre Native',
    short: 'Native',
    role: 'Native mapping engine',
    kind: 'Native SDKs',
    blurb: 'Maps for mobile, desktop, embedded',
    description:
      'An open-source C++ library for displaying maps in mobile or desktop apps, embedded devices, or cars, drawn with OpenGL, Metal, Vulkan or WebGPU.',
    language: 'C++ · OpenGL · Metal · Vulkan · WebGPU',
    capabilities: [
      'SDKs for Android and iOS',
      'Core C++ library for desktop and embedded targets',
      'OpenGL, Metal, Vulkan and WebGPU rendering backends',
      'Renders the same MapLibre Style Specification as GL JS',
      'Offline maps and tile caching',
    ],
    repo: `${GH}/maplibre-native`,
    repoId: 'maplibre/maplibre-native',
    license: 'BSD-2-Clause',
    docs: [
      { label: 'Developer docs', href: links.nativeBook },
      { label: 'iOS documentation', href: links.nativeIos },
      { label: 'Android API', href: links.nativeAndroidApi },
      { label: 'Android examples', href: links.nativeAndroidExamples, group: 'demo' },
      { label: 'Core C++ API', href: links.nativeCpp },
    ],
    install: [
      {
        label: 'Android (Gradle)',
        lang: 'kotlin',
        code: `dependencies {
    implementation("org.maplibre.gl:android-sdk:${androidSdkVersion}")
}`,
      },
      {
        label: 'iOS (Swift Package Manager)',
        lang: 'text',
        code: `https://github.com/maplibre/maplibre-gl-native-distribution`,
      },
    ],
    quickstart: {
      label: 'ViewController.swift',
      lang: 'swift',
      code: `import MapLibre
import UIKit

class ViewController: UIViewController {
    override func viewDidLoad() {
        super.viewDidLoad()
        let mapView = MLNMapView(
            frame: view.bounds,
            styleURL: URL(string: "https://demotiles.maplibre.org/style.json")
        )
        mapView.autoresizingMask = [.flexibleWidth, .flexibleHeight]
        view.addSubview(mapView)
    }
}`,
    },
    accent: '#95befa',
  },
  {
    slug: 'style-spec',
    name: 'MapLibre Style Specification',
    short: 'Style Spec',
    role: 'The shared language of map styling',
    kind: 'Styling standard',
    blurb: 'One style language for every map',
    description:
      "Defines the JSON document that sets a map's visual appearance: what data to draw, the order to draw it in, and how to style it.",
    language: 'JSON · Expressions · TypeScript tools',
    capabilities: [
      'Sources: vector, raster, raster-dem, GeoJSON, image and video',
      'Layers: fill, line, symbol, circle, heatmap, fill-extrusion, raster, hillshade, color-relief, background',
      'Expressions for data-driven and zoom-dependent styling',
      'Terrain, sky, light and projection',
      'Used by both MapLibre GL JS and MapLibre Native',
    ],
    repo: `${GH}/maplibre-style-spec`,
    repoId: 'maplibre/maplibre-style-spec',
    license: 'BSD-3-Clause',
    releasePrefix: 'v',
    docs: [
      { label: 'Style Specification', href: links.styleSpec },
      { label: 'Maputnik style editor', href: links.maputnik, group: 'tool' },
    ],
    install: [{ label: 'npm', lang: 'bash', code: 'npm install @maplibre/maplibre-gl-style-spec' }],
    quickstart: {
      label: 'style.json',
      lang: 'json',
      code: `{
  "version": 8,
  "sources": {
    "demotiles": {
      "type": "vector",
      "url": "https://demotiles.maplibre.org/tiles/tiles.json"
    }
  },
  "layers": [
    { "id": "background", "type": "background",
      "paint": { "background-color": "#0b1d33" } },
    { "id": "countries", "type": "fill",
      "source": "demotiles", "source-layer": "countries",
      "paint": { "fill-color": "#82b4fe", "fill-opacity": 0.85 } }
  ]
}`,
    },
    accent: '#b8a4ff',
  },
  {
    slug: 'tile-spec',
    name: 'MapLibre Tile Specification',
    short: 'Tile Spec',
    role: 'Next-generation vector tile format',
    kind: 'Tile format',
    blurb: 'A column-oriented vector tile format',
    description: 'A next-generation vector tile format (MLT) with better compression, faster decoding, and new capabilities.',
    language: 'Columnar format · Rust, TypeScript, C++ and Java',
    capabilities: [
      'Column-oriented vector tile encoding',
      'Designed for better compression and faster decoding',
      'Peer-reviewed publication describing the format',
      'Implementation status tracked per renderer and tool',
      'Supported in MapLibre GL JS, MapLibre Native and Martin',
    ],
    repo: `${GH}/maplibre-tile-spec`,
    repoId: 'maplibre/maplibre-tile-spec',
    license: 'Apache-2.0 or MIT',
    docs: [
      { label: 'Specification', href: links.tileSpec },
      { label: 'Implementation status', href: links.tileSpecStatus },
      { label: 'Publication (ACM)', href: links.tileSpecPaper },
    ],
    install: [],
    quickstart: {
      label: 'Learn the format',
      lang: 'text',
      code: `Specification
${links.tileSpec}

Implementation status
${links.tileSpecStatus}`,
    },
    accent: '#6fe0ad',
  },
  {
    slug: 'martin',
    name: 'Martin',
    short: 'Martin',
    role: 'High-performance tile server',
    kind: 'Tile server',
    blurb: 'Serves tiles from PostGIS and files',
    description:
      'A tile generator and server that creates vector tiles from PostGIS databases on the fly, or serves PMTiles and MBTiles files. Written in Rust, with CLI tools for MBTiles.',
    language: 'Rust',
    capabilities: [
      'Vector tiles generated on the fly from PostGIS tables and functions',
      'Serves PMTiles (local or over HTTP) and MBTiles files',
      'Composite sources, sprites and font glyphs',
      'Bulk tile generation with martin cp',
      'mbtiles CLI to inspect, copy, validate and diff MBTiles',
    ],
    repo: `${GH}/martin`,
    repoId: 'maplibre/martin',
    license: 'MIT or Apache-2.0',
    releasePrefix: 'martin-v',
    docs: [
      { label: 'Martin book', href: links.martinBook },
      { label: 'Live demo', href: links.martinDemo, group: 'demo' },
      { label: 'PostGIS connections', href: `${links.martinBook}pg-connections/` },
      { label: 'PMTiles sources', href: `${links.martinBook}sources-pmtiles/` },
      { label: 'MBTiles sources', href: `${links.martinBook}sources-mbtiles/` },
    ],
    install: [
      { label: 'Homebrew', lang: 'bash', code: 'brew install martin' },
      { label: 'Cargo', lang: 'bash', code: 'cargo install cargo-binstall\ncargo binstall martin' },
      { label: 'Docker', lang: 'bash', code: 'docker run -p 3000:3000 ghcr.io/maplibre/martin --help' },
    ],
    quickstart: {
      label: 'terminal',
      lang: 'bash',
      code: `# Serve every table and function from a PostGIS database
martin postgresql://user:password@localhost:5432/db

# …or serve local tile archives
martin /path/to/tiles.pmtiles /path/to/other.mbtiles

# Tiles are now available at http://localhost:3000`,
    },
    accent: '#ffb86b',
  },
];

export const projectBySlug = (slug: string) => projects.find((p) => p.slug === slug);

/** Each product's own Slack channel, where it has one (named in MapLibre's own posts); the rest use #maplibre. */
export const slackChannels: Partial<Record<ProjectSlug, string>> = {
  'gl-js': '#maplibre-gl-js',
  native: '#maplibre-native',
  'tile-spec': '#maplibre-tile-format',
};

export type Maintainer = 'official' | 'org' | 'third';

export interface EcosystemItem {
  name: string;
  description: string;
  href: string;
  kind: Maintainer;
  category: string;
}

/**
 * "official" — core projects listed on maplibre.org.
 * "org"      — repositories hosted in the MapLibre GitHub organization.
 * "third"    — independent community or third-party projects that work with MapLibre.
 */
export const ecosystem: EcosystemItem[] = [
  {
    name: 'Maputnik',
    description: 'Visual editor for MapLibre styles, in the browser.',
    href: links.maputnik,
    kind: 'org',
    category: 'Tools',
  },
  {
    name: 'MapLibre React Native',
    description: 'React Native components for MapLibre Native.',
    href: `${GH}/maplibre-react-native`,
    kind: 'org',
    category: 'Mobile',
  },
  {
    name: 'Flutter MapLibre GL',
    description: 'Flutter plugin for MapLibre maps.',
    href: `${GH}/flutter-maplibre-gl`,
    kind: 'org',
    category: 'Mobile',
  },
  {
    name: 'MapLibre Compose',
    description: 'Compose Multiplatform library for MapLibre.',
    href: `${GH}/maplibre-compose`,
    kind: 'org',
    category: 'Mobile',
  },
  {
    name: 'SwiftUI DSL',
    description: 'Declarative SwiftUI interface for MapLibre Native on iOS.',
    href: `${GH}/swiftui-dsl`,
    kind: 'org',
    category: 'Mobile',
  },
  {
    name: 'MapLibre Native Qt',
    description: 'Qt bindings for MapLibre Native on desktop and embedded.',
    href: `${GH}/maplibre-native-qt`,
    kind: 'org',
    category: 'Desktop',
  },
  {
    name: 'ngx-maplibre-gl',
    description: 'Angular wrapper for MapLibre GL JS.',
    href: `${GH}/ngx-maplibre-gl`,
    kind: 'org',
    category: 'Web',
  },
  {
    name: 'MapLibre GL Leaflet',
    description: 'Add a MapLibre GL JS map as a layer in Leaflet.',
    href: `${GH}/maplibre-gl-leaflet`,
    kind: 'org',
    category: 'Web',
  },
  {
    name: 'MapLibre GL Directions',
    description: 'Routing and directions plugin for GL JS.',
    href: `${GH}/maplibre-gl-directions`,
    kind: 'org',
    category: 'Web',
  },
  {
    name: 'MapLibre GL Geocoder',
    description: 'Geocoder control for GL JS.',
    href: `${GH}/maplibre-gl-geocoder`,
    kind: 'org',
    category: 'Web',
  },
  {
    name: 'MapLibre Navigation Android',
    description: 'Turn-by-turn navigation SDK for Android.',
    href: `${GH}/maplibre-navigation-android`,
    kind: 'org',
    category: 'Mobile',
  },
  {
    name: 'MapLibre Navigation iOS',
    description: 'Turn-by-turn navigation SDK for iOS.',
    href: `${GH}/maplibre-navigation-ios`,
    kind: 'org',
    category: 'Mobile',
  },
  {
    name: 'maplibre-rs',
    description: 'Experimental Rust-based renderer research project.',
    href: `${GH}/maplibre-rs`,
    kind: 'org',
    category: 'Research',
  },
  {
    name: 'react-map-gl',
    description: 'React bindings by vis.gl that support MapLibre GL JS.',
    href: 'https://visgl.github.io/react-map-gl/docs/get-started',
    kind: 'third',
    category: 'Web',
  },
  {
    name: 'Awesome MapLibre',
    description: 'Community-curated list of MapLibre resources, tools and integrations.',
    href: links.awesome,
    kind: 'org',
    category: 'Directory',
  },
  {
    name: 'Make with MapLibre',
    description: 'A directory of SDKs, plugins, basemaps and products built with MapLibre.',
    href: links.makeWith,
    kind: 'third',
    category: 'Directory',
  },
];

export const maintainerLabel: Record<Maintainer, string> = {
  official: 'Official project',
  org: 'MapLibre organization',
  third: 'Community / third-party',
};
