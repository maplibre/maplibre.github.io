/**
 * The /products/native/ page: copy, hero visual, highlights, story steps and tiles (a ProductContent, registered in ../content.tsx).
 */
import type { ProductContent } from '../content';
import { ShowcaseMap, StoryMap } from '../LiveMaps';
import { MONACO_CIRCUIT, MONACO_STREETS } from '@/content/monaco-circuit';
import { ArtChips, ArtCode, ArtDevices, ArtLogos, ArtStat, ArtTerminal } from '../Art';
import { PicCommunity, PicHub, PicSameStyle } from '../Pictures';
import { Phone, keyed, k, s } from './parts';

export const native: ProductContent = {
  eyebrow: 'MapLibre Native',
  headline: 'Native maps for phones, desktops and cars',
  tagline:
    'A single C++ engine behind maps on Android, iOS, desktop, embedded devices and cars, drawn with OpenGL, Metal, Vulkan or WebGPU.',
  heroTone: 'dark',
  heroVisual: (
    <div className="ml-pdevices">
      <Phone>
        <ShowcaseMap
          stop={{ center: [139.7671, 35.6812], zoom: 14.6, pitch: 58, bearing: -25 }}
          label="Live 3D map of Tokyo shown inside a phone frame"
        />
      </Phone>
    </div>
  ),
  highlightsHeading: 'Highlights',
  highlights: [
    {
      title: 'Native APIs',
      body: 'SDKs for Android and iOS in Kotlin, Java, Swift and Objective-C, with each platform’s own gestures.',
      art: <ArtDevices />,
      tone: 'dark',
    },
    {
      title: 'A GPU backend for each platform',
      body: 'Metal on Apple devices, OpenGL ES or Vulkan on Android, OpenGL or Vulkan on the desktop, and a WebGPU backend (wgpu or Dawn).',
      art: (
        <ArtLogos
          items={[
            { name: 'Vulkan', src: '/logos/gpu/vulkan-logo.svg', h: 40 },
            { name: 'Metal', src: '/logos/gpu/metal-logo.png', h: 56 },
            { name: 'OpenGL', src: '/logos/gpu/opengl-logo.svg', h: 44 },
            { name: 'WebGPU', src: '/logos/gpu/webgpu-white.svg', hover: '/logos/gpu/webgpu-responsive.svg', h: 56 },
          ]}
        />
      ),
      tone: 'accent',
    },
    {
      title: 'One C++ core',
      body: 'Every SDK is built on the same engine, so new features and fixes reach all platforms together.',
      art: <ArtStat value="C++" label="Portable core library" />,
      tone: 'light',
    },
    {
      title: 'The same style as the web',
      body: 'Renders the same MapLibre Style Specification as GL JS, so web and native maps match.',
      art: <PicSameStyle />,
      tone: 'dark',
    },
  ],
  storyHeading: 'Wherever your app runs',
  steps: [
    {
      kicker: 'High-DPI',
      title: 'Sharp on every screen',
      body: 'Vector tiles are redrawn at the screen’s own pixel density, so lines and labels stay crisp at any zoom.',
    },
    {
      kicker: 'Offline',
      title: 'Works without a signal',
      body: 'Download regions and cache tiles so maps keep working in the field.',
    },
    {
      kicker: 'Location',
      title: 'Follows the user',
      body: 'The location component shows the user’s position and heading, and the camera can track it.',
    },
    {
      kicker: 'Automotive',
      title: 'On the dashboard',
      body: 'The core library runs in in-car systems, with no browser and no phone needed.',
    },
    {
      kicker: 'Navigation SDK',
      title: 'Turn by turn',
      body: 'MapLibre Navigation adds routing and guidance to the Android and iOS SDKs.',
    },
  ],
  storyVisual: (
    <div className="ml-pdevices ml-pdevices--story">
      <Phone>
        <StoryMap
          label="Native-style map moving between cities, then following a route"
          globe={false}
          terrain={false}
          stops={[
            { center: [-122.4194, 37.7849], zoom: 14.2, pitch: 55, bearing: 30 },
            { center: [11.5755, 48.1374], zoom: 14.6, pitch: 62, bearing: 35 },
            { center: [-0.1276, 51.5072], zoom: 14, pitch: 52, bearing: 12 },
            { center: [151.2093, -33.8568], zoom: 14.2, pitch: 55, bearing: -40 },
            // On the road in Monaco: a lap of the Grand Prix street circuit
            { center: [7.4258, 43.7367], zoom: 14.4, pitch: 45, bearing: -35 },
          ]}
          route={{ step: 4, kind: 'navigation', coords: MONACO_CIRCUIT, streets: MONACO_STREETS, loop: true }}
        />
      </Phone>
    </div>
  ),
  bentoHeading: 'SDKs, bindings and tools',
  bentoLead: 'Platform SDKs and framework bindings, maintained in the open.',
  // two tall tiles either side, the community (dashed in the sketch) in the centre; nothing here
  // repeats the Highlights or the story
  bentoLayout: ['abc', 'dec', 'dfg'],
  bento: [
    {
      kicker: 'No API key',
      title: 'Free to ship',
      body: 'No fees per user.',
      art: <ArtChips items={['No API key', 'No licence fees', 'Any tile server']} />,
    },
    {
      kicker: 'Snapshots',
      title: 'Static maps',
      body: 'Previews and cards.',
      art: <ArtChips items={['MapSnapshotter', 'MLNMapSnapshotter', '→ .png']} />,
    },
    {
      kicker: 'Ecosystem',
      title: 'Use the stack you know',
      body: 'Bindings for the framework you already use.',
      art: (
        <PicHub
          center="Native"
          items={[
            { label: 'React Native', kind: 'b' },
            { label: 'Flutter', kind: 'b' },
            { label: 'Compose', kind: 'b' },
            { label: 'Rust' },
            { label: 'Node.js' },
            { label: 'Qt' },
          ]}
        />
      ),
    },
    {
      kicker: 'Runtime styling',
      title: 'Restyle on the fly',
      body: 'Dark mode and live data, no reload.',
      art: (
        <ArtCode
          title="MapActivity.kt"
          lines={keyed([
            <>
              style.{k('addSource')}(GeoJsonSource({s('"route"')}, geojson))
            </>,
            <>
              style.{k('addLayer')}(LineLayer({s('"line"')}, {s('"route"')}))
            </>,
          ])}
        />
      ),
    },
    {
      kicker: 'Open source',
      title: 'No lock-in',
      body: 'Community governed.',
      art: <PicCommunity license="BSD-2-Clause" />,
    },
    {
      kicker: 'Annotations',
      title: 'Markers and shapes',
      body: 'Points, lines, polygons.',
      art: <ArtChips items={['Point', 'Polyline', 'Polygon']} />,
    },
    {
      kicker: 'Server side',
      title: 'Server-side maps',
      body: 'Images from Node.js.',
      art: (
        <ArtTerminal
          lines={[
            { t: 'npm i @maplibre/maplibre-gl-native', kind: 'cmd' },
            { t: 'map.render({ zoom: 12, center }, cb) → RGBA pixels', kind: 'ok' },
          ]}
        />
      ),
    },
  ],
};
