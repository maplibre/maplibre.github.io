import type { ProductContent } from '../content';
import { MartinDemoMap } from '../LiveMaps';
import { ArtChips, ArtCode, ArtStat, ArtTerminal, ArtTiles, MartinTerminal } from '../Art';
import { PicCatalog, PicCommunity } from '../Pictures';
import { keyed, k, s } from './parts';

export const martin: ProductContent = {
  eyebrow: 'Martin',
  headline: 'Serve your data as map tiles',
  // Wording from Martin's own site (martin.maplibre.org): "Vector Tiles from Large Databases on the Fly"
  tagline:
    'Vector tiles from large databases, on the fly. An open-source tile server in Rust for PostGIS tables, views and functions, and for PMTiles and MBTiles archives.',
  heroTone: 'dark',
  heroVisual: (
    <div className="ml-pmartin-hero">
      <ArtTerminal
        lines={[
          { t: 'martin postgresql://user:password@localhost/db', kind: 'cmd' },
          { t: 'Discovered sources · serving on :3000', kind: 'ok' },
          { t: 'GET /roads/14/8185/5449  200', kind: 'dim' },
          { t: 'GET /roads/14/8186/5449  200', kind: 'dim' },
        ]}
      />
      {/* Martin's live demo: 2017 New York taxi trips, served as vector tiles by martin.maplibre.org */}
      <MartinDemoMap />
    </div>
  ),
  highlightsHeading: 'Highlights',
  highlights: [
    {
      title: 'Turning data into vector tiles',
      body: 'Martin creates vector tiles from any PostGIS table or view.',
      art: (
        <ArtTerminal
          lines={[
            { t: 'martin postgresql://…', kind: 'cmd' },
            { t: 'Discovered table sources', kind: 'ok' },
          ]}
        />
      ),
    },
    {
      title: 'Tile archives too',
      body: 'Serve PMTiles files from disk or over HTTP, and MBTiles files from disk.',
      art: <ArtChips accent="#ffb86b" items={['PMTiles', 'MBTiles', 'GeoJSON', 'PostGIS']} />,
      tone: 'accent',
    },
    {
      title: 'Tiles from functions',
      body: 'It can create tiles with database functions directly, and pass URL parameters into them to filter features and aggregate values.',
      art: (
        <ArtCode
          lines={keyed([
            <>
              {k('GET')} /get_trips/{'{z}/{x}/{y}'}
            </>,
            <>?date_from=1.1.2017&amp;hour=9</>,
          ])}
        />
      ),
    },
    {
      title: 'More than tiles',
      body: 'It also serves sprites, font glyphs and styles, and can merge sources into one.',
      art: <ArtTiles accent="#ffb86b" n={6} />,
      tone: 'dark',
    },
  ],
  storyHeading: 'From database to map',
  steps: [
    {
      kicker: 'Install',
      title: 'Install one binary',
      body: 'Get it from Homebrew, Cargo or Docker and point it at your data.',
    },
    {
      kicker: 'Discover',
      title: 'It finds your sources',
      body: 'Martin discovers compatible PostGIS tables and functions automatically.',
    },
    {
      kicker: 'Serve',
      title: 'Tiles over HTTP',
      body: 'A catalog lists every source; each one gets TileJSON and z/x/y tile endpoints.',
    },
    {
      kicker: 'Render',
      title: 'Straight into MapLibre',
      body: 'Add the tile URL as a vector source in GL JS or Native, then style it.',
    },
  ],
  storyVisual: <MartinTerminal />,
  bentoHeading: 'The rest of the toolkit',
  bentoLead: 'Alongside live tiles, Martin ships bulk generation, MBTiles tooling, a config file and a built-in preview.',
  // five tiles round the centre (tileGrid: the pinwheel), the community in the middle
  bento: [
    {
      kicker: 'Generate and inspect',
      title: 'martin cp and mbtiles',
      body: 'Bulk-generate MBTiles, then validate, diff and patch them.',
      art: (
        <ArtTerminal
          lines={[
            { t: 'martin cp --output-file tiles.mbtiles …', kind: 'cmd' },
            { t: 'mbtiles validate tiles.mbtiles', kind: 'cmd' },
          ]}
        />
      ),
    },
    {
      kicker: 'Web UI',
      title: 'See your sources',
      body: 'A built-in catalog with map previews.',
      art: <PicCatalog sources={['roads', 'buildings', 'water']} />,
    },
    {
      kicker: 'Rust',
      title: 'Run it your way',
      body: 'Homebrew or Docker.',
      art: <ArtStat value="Rust" label="Single binary" />,
    },
    {
      kicker: 'Open source',
      title: 'Community governed',
      body: 'MIT or Apache-2.0.',
      art: <PicCommunity license="MIT / Apache-2.0" />,
    },
    {
      kicker: 'Configure',
      title: 'One config file',
      body: 'Every setting in one YAML file.',
      art: (
        <ArtCode
          title="config.yaml"
          lines={keyed([
            <>{k('postgres')}:</>,
            <>
              {'  '}connection_string: {s("'postgres://…'")}
            </>,
            <>
              {k('pmtiles')}: {'{'} paths: [{s("'./tiles'")}] {'}'}
            </>,
          ])}
        />
      ),
    },
  ],
};
