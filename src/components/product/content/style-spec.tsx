/**
 * The /products/style-spec/ page: copy, hero visual, highlights, story steps and tiles (a ProductContent, registered in ../content.tsx).
 */
import type { ProductContent } from '../content';
import { STYLE } from '@/lib/mapStyles';
import { ShowcaseMap, StyleStoryMap } from '../LiveMaps';
import { ArtChips, ArtCode, ArtStat } from '../Art';
import { PicCommunity, PicEditor, PicLayerTypes, PicMilestones, PicProjections, PicTerrain, PicSameStyle } from '../Pictures';
import { keyed, s, c } from './parts';

export const styleSpec: ProductContent = {
  eyebrow: 'MapLibre Style Specification',
  headline: 'Describe a whole map in JSON',
  tagline:
    'A style document says what to draw, in what order and how it should look. MapLibre GL JS and MapLibre Native both read it.',
  heroTone: 'dark',
  heroVisual: (
    <div className="ml-pstyle-hero">
      <ArtCode
        title="style.json"
        lines={keyed([
          <>{'{'}</>,
          <>
            {'  '}
            {s('"id"')}: {s('"roads"')},
          </>,
          <>
            {'  '}
            {s('"type"')}: {s('"line"')},
          </>,
          <>
            {'  '}
            {s('"paint"')}: {'{'}
          </>,
          <>
            {'    '}
            {s('"line-color"')}: [{s('"global-state"')}, {s('"theme"')}]
          </>,
          <>{'  }'}</>,
          <>{'}'}</>,
        ])}
      />
      <ShowcaseMap
        stop={{ center: [-0.1015, 51.5125], zoom: 14.2 }}
        style={STYLE.positron}
        motion="orbit"
        label="A London map styled with the MapLibre Style Specification"
      />
    </div>
  ),
  highlightsHeading: 'Highlights',
  highlights: [
    {
      title: 'One document, the whole map',
      body: 'Sources, layers, fonts, icons, light and the camera all live in one JSON file you can version and share.',
      art: <ArtChips accent="#b8a4ff" items={['version: 8', 'sources', 'layers', 'glyphs', 'sprite', 'light', 'sky']} />,
      tone: 'dark',
    },
    {
      title: 'One style, two renderers',
      body: 'The same style renders in MapLibre GL JS and MapLibre Native.',
      art: <PicSameStyle />,
      tone: 'accent',
    },
    {
      title: 'Stable for years',
      body: 'Version 8 of the format has grown by adding, so styles written years ago still load today.',
      art: <ArtStat value="v8" label="One format version, extended" />,
      tone: 'light',
    },
    {
      title: 'Six kinds of source',
      body: 'Vector and raster tiles, elevation, GeoJSON, images and video, each declared once and used by any layer.',
      art: <ArtChips accent="#b8a4ff" items={['vector', 'raster', 'raster-dem', 'geojson', 'image', 'video']} />,
      tone: 'dark',
    },
  ],
  storyHeading: 'Building a style, step by step',
  steps: [
    {
      kicker: 'Sources',
      title: 'Declare your data',
      body: 'Point the style at vector tiles and draw the first layers: water and land.',
    },
    {
      kicker: 'Layers',
      title: 'Draw it in order',
      body: 'Fill and line layers, stacked in order, add buildings, roads and rail.',
    },
    {
      kicker: 'Expressions',
      title: 'Let the data decide',
      body: 'Road colours by class, widths interpolated by zoom, labels from feature properties.',
    },
    {
      kicker: 'Global state',
      title: 'Change everything at once',
      body: 'Paint values read from global state, so one call switches the whole theme. Watch it cycle.',
    },
  ],
  storyVisual: <StyleStoryMap />,
  bentoHeading: 'Inside the specification',
  bentoLead: 'A specification shaped in public by the people who render it.',
  // wide on top and bottom, the community in the centre
  bentoLayout: ['aab', 'cde', 'fgg'],
  bento: [
    {
      kicker: 'Layers',
      title: 'Every way to draw',
      body: 'Ten layer types in one specification.',
      art: (
        <PicLayerTypes
          types={[
            'fill',
            'line',
            'symbol',
            'circle',
            'heatmap',
            'fill-extrusion',
            'raster',
            'hillshade',
            'color-relief',
            'background',
          ]}
        />
      ),
    },
    {
      kicker: 'Editor',
      title: 'Maputnik',
      body: 'A visual style editor.',
      art: <PicEditor />,
    },
    {
      kicker: 'Tooling',
      title: 'Validate and migrate',
      body: 'In the style-spec package.',
      art: <ArtCode lines={keyed([<>{c('# npm')}</>, <>npm i @maplibre/maplibre-gl-style-spec</>])} />,
    },
    {
      kicker: 'Open source',
      title: 'Community governed',
      body: 'BSD-3-Clause, sponsor funded.',
      art: <PicCommunity license="BSD-3-Clause" />,
    },
    {
      kicker: '3D & atmosphere',
      title: 'Terrain, sky, light',
      body: 'Elevation and lighting.',
      art: <PicTerrain />,
    },
    {
      kicker: 'Projections',
      title: 'Flat or round',
      body: 'Mercator, globe or vertical perspective.',
      art: <PicProjections />,
    },
    {
      kicker: 'Governance',
      title: 'Changed in the open',
      body: 'Public proposals, reviewed by both renderers.',
      art: <PicMilestones items={['Proposal', 'Review', 'In the spec']} />,
    },
  ],
};
