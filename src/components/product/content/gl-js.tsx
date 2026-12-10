/**
 * The /products/gl-js/ page: copy, hero visual, highlights, story steps and tiles (a ProductContent, registered in ../content.tsx).
 */
import type { ProductContent } from '../content';
import { ShowcaseMap, StoryMap } from '../LiveMaps';
import { MONACO_CIRCUIT, MONACO_STREETS } from '@/content/monaco-circuit';
import { ArtChips, ArtCode, ArtCurve, ArtStat, ArtTiles } from '../Art';
import { PicCamera, PicCommunity, PicControls, PicHub, PicKeys, PicWorkers } from '../Pictures';
import { keyed, k, s } from './parts';

export const glJs: ProductContent = {
  eyebrow: 'MapLibre GL JS',
  headline: 'Interactive vector maps for the web',
  tagline:
    'The open-source TypeScript library for publishing interactive, GPU-accelerated maps on the web. The library itself needs no API key.',
  heroTone: 'dark',
  heroVisual: (
    <ShowcaseMap
      stop={{ center: [-74.0122, 40.7063], zoom: 15.6, pitch: 62, bearing: 20 }}
      label="3D buildings in Lower Manhattan rendered live with MapLibre GL JS"
    />
  ),
  highlightsHeading: 'Highlights',
  highlights: [
    {
      title: 'Drawn on the GPU',
      body: 'Every frame is rendered with WebGL 2, so maps stay smooth while you pan, zoom and tilt. A WebGPU backend is in development.',
      art: <ArtTiles />,
      tone: 'dark',
    },
    {
      title: 'Style with expressions',
      body: 'Every colour, width and opacity can be an expression of zoom, data or global state.',
      art: <ArtCurve />,
      tone: 'accent',
    },
    {
      title: 'Bring your own WebGL',
      body: 'Custom layers draw into the map’s own WebGL context, so you can place Three.js models at real coordinates.',
      art: (
        <ArtCode
          title="custom-layer.js"
          lines={keyed([
            <>
              {k('render')}(gl, args) {'{'}
            </>,
            <> renderer.{k('render')}(scene, camera);</>,
            <>{'}'}</>,
          ])}
        />
      ),
      tone: 'light',
    },
    {
      title: 'Written in TypeScript',
      body: 'Types ship with the package, so your editor can complete every option, event and method.',
      art: <ArtStat value="TS" label="TypeScript-first API" />,
      tone: 'dark',
    },
  ],
  storyHeading: 'From the whole globe to a single street',
  steps: [
    {
      kicker: 'Globe projection',
      title: 'Start with the planet',
      body: 'Show the whole world as a globe with atmosphere, then zoom in without a break to street level.',
    },
    {
      kicker: '3D terrain',
      title: 'Add the shape of the land',
      body: 'Raster-dem tiles drape every layer over real elevation, with adjustable exaggeration and sky.',
    },
    {
      kicker: '3D buildings',
      title: 'Raise the buildings',
      body: 'Fill-extrusion layers turn footprints into buildings, coloured and lit by expressions.',
    },
    {
      kicker: 'Your data',
      title: 'Then add your own data',
      body: 'Add GeoJSON, vector or raster sources and style them with data-driven expressions. Here, earthquakes are sized and coloured by magnitude.',
    },
    {
      kicker: 'Directions plugin',
      title: 'Show the way there',
      body: 'The maplibre-gl-directions plugin adds waypoints and draws routes from an OSRM-compatible routing service.',
    },
  ],
  storyVisual: (
    <StoryMap
      label="Map flying between globe, terrain, buildings, data and a route"
      satelliteStep={[0, 1]}
      orbitStep={1}
      dataStep={3}
      route={{ step: 4, kind: 'directions', coords: MONACO_CIRCUIT, streets: MONACO_STREETS, loop: true }}
      stops={[
        { center: [-30, 25], zoom: 1.4, pitch: 0, bearing: 0 },
        { center: [7.6586, 45.9763], zoom: 12.4, pitch: 72, bearing: -50 },
        { center: [-73.9857, 40.7484], zoom: 15.4, pitch: 62, bearing: -24 },
        { center: [-140, 40], zoom: 1.9, pitch: 0, bearing: 0 },
        // Monaco: a lap of the Grand Prix street circuit, from the harbour up to Casino Square and back
        { center: [7.4258, 43.7367], zoom: 14.7, pitch: 45, bearing: -35 },
      ]}
    />
  ),
  bentoHeading: 'What the library gives you',
  bentoLead: 'The usual parts of a production map come built in, with extension points for everything else.',
  // nine equal tiles, the community in the centre; nothing here repeats the Highlights or the story
  bento: [
    {
      kicker: 'Controls',
      title: 'Ready-made controls',
      body: 'Zoom, compass, locate, scale.',
      art: <PicControls />,
    },
    {
      kicker: 'Interactivity',
      title: 'Query and react',
      body: 'Events and state.',
      art: <ArtChips items={['click', 'mousemove', 'feature-state', 'queryRenderedFeatures']} />,
    },
    {
      kicker: 'Frameworks',
      title: 'Use what you know',
      body: 'React, Vue, Angular and more.',
      art: (
        <PicHub
          center="GL JS"
          items={[
            { label: 'React', kind: 'b' },
            { label: 'deck.gl' },
            { label: 'Angular', kind: 'b' },
            { label: 'three.js' },
            { label: 'Vue', kind: 'b' },
            { label: 'Babylon.js' },
            { label: 'terra-draw' },
            { label: 'PMTiles' },
          ]}
        />
      ),
    },
    {
      kicker: 'Text',
      title: 'Labels in any script',
      body: 'RTL and CJK.',
      art: <ArtChips items={['العربية', 'עברית', 'हिन्दी', '中文', '日本語', '한국어']} />,
    },
    {
      kicker: 'Open source',
      title: 'Community governed',
      body: 'BSD-3-Clause, sponsor funded.',
      art: <PicCommunity license="BSD-3-Clause" />,
    },
    {
      kicker: 'Protocols',
      title: 'Load tiles your way',
      body: 'PMTiles and custom URLs.',
      art: (
        <ArtCode
          title="protocol.js"
          lines={keyed([
            <>
              maplibregl.{k('addProtocol')}({s("'pmtiles'")}, load);
            </>,
          ])}
        />
      ),
    },
    {
      kicker: 'Keyboard and touch',
      title: 'No mouse needed',
      body: 'Keys and touch gestures.',
      art: <PicKeys />,
    },
    {
      kicker: 'Workers',
      title: 'Off the main thread',
      body: 'Decoded in web workers.',
      art: <PicWorkers />,
    },
    {
      kicker: 'Camera',
      title: 'Animate the view',
      body: 'flyTo, easeTo, fitBounds.',
      art: <PicCamera />,
    },
  ],
};
