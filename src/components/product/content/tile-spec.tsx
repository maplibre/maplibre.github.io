/**
 * The /products/tile-spec/ page: copy, hero visual, highlights, story steps and tiles (a ProductContent, registered in ../content.tsx).
 */
import type { ProductContent } from '../content';
import { ArtChips, ArtCode, ArtColumns, ArtStat, ArtTiles, ColumnarDiagram } from '../Art';
import { PicColumns, PicCommunity, PicHub } from '../Pictures';
import { keyed, s } from './parts';

export const tileSpec: ProductContent = {
  eyebrow: 'MapLibre Tile Specification',
  headline: 'A new shape for vector tiles',
  tagline: 'MLT is a column-oriented vector tile format, designed to compress better, decode faster and carry richer data.',
  heroTone: 'dark',
  heroVisual: (
    <div className="ml-ptile-hero">
      <ArtTiles accent="#6fe0ad" n={9} />
    </div>
  ),
  highlightsHeading: 'Highlights',
  highlights: [
    {
      title: 'Richer data',
      body: 'Nested properties and more data types than today’s vector tiles, in the same tile.',
      art: <ArtColumns accent="#6fe0ad" />,
      tone: 'dark',
    },
    {
      title: 'Convert what you have',
      body: 'Encoders turn existing Mapbox Vector Tiles into MLT, so you can try it on your own data.',
      art: <ArtChips accent="#6fe0ad" items={['.mvt', '→', '.mlt']} />,
      tone: 'accent',
    },
    {
      title: 'Peer reviewed',
      body: 'The format is described in a paper published by the ACM.',
      art: <ArtStat value="ACM" label="Published research" />,
      tone: 'light',
    },
    {
      title: 'Developed on GitHub',
      body: 'The specification, encoders and decoders are developed in the open, with issues and pull requests anyone can join.',
      art: <ArtTiles accent="#6fe0ad" n={5} />,
      tone: 'dark',
    },
  ],
  storyHeading: 'From rows to columns',
  steps: [
    {
      kicker: 'Today',
      title: 'Row by row',
      body: 'Traditional vector tiles store each feature with all of its properties, one after another.',
    },
    {
      kicker: 'Transpose',
      title: 'Group by property',
      body: 'MLT groups values of the same property into columns, so similar data is stored together.',
    },
    {
      kicker: 'Encode',
      title: 'Choose an encoding per column',
      body: 'Each column gets an encoding suited to its contents, which is where the better compression comes from.',
    },
    {
      kicker: 'Decode',
      title: 'Straight to the renderer',
      body: 'Columnar data is designed to decode quickly into the buffers a GPU renderer needs.',
    },
  ],
  storyVisual: <ColumnarDiagram />,
  bentoHeading: 'Specification first',
  bentoLead: 'Support still varies between renderers and tools, so check the implementation status before you adopt it.',
  // tall tiles at the left and right, wide tiles top and bottom, the community in the centre
  bentoLayout: ['abb', 'acd', 'eed'],
  bento: [
    {
      kicker: 'Libraries',
      title: 'Encoders and decoders',
      body: 'Rust, TypeScript, C++ and Java.',
      art: (
        <PicHub
          center="MLT"
          items={[
            { label: 'Rust', kind: 'b' },
            { label: 'TypeScript', kind: 'b' },
            { label: 'C++ (decoder)' },
            { label: 'Java (encoder)' },
          ]}
        />
      ),
    },
    {
      kicker: 'Specification',
      title: 'Read the format',
      body: 'The complete, versioned definition of MLT.',
      art: <PicColumns columns={['id', 'geometry', 'class', 'name']} />,
    },
    {
      kicker: 'Open source',
      title: 'Community governed',
      body: 'Apache-2.0 or MIT; the spec is CC0.',
      art: <PicCommunity license="Apache / MIT" />,
    },
    {
      kicker: 'In MapLibre',
      title: 'Supported in GL JS and Native',
      body: 'Add an MLT source, style it as usual.',
      art: (
        <ArtCode
          title="style.json"
          lines={keyed([
            <>
              {s('"encoding"')}: {s('"mlt"')}
            </>,
          ])}
        />
      ),
    },
    {
      kicker: 'Status',
      title: 'Implementation status',
      body: 'Which renderers and tools support MLT.',
      art: (
        <PicHub
          center="MLT"
          items={[{ label: 'Encoders', kind: 'b' }, { label: 'Renderers' }, { label: 'Decoders', kind: 'b' }, { label: 'Tools' }]}
        />
      ),
    },
  ],
};
