import { IconCards, type IconCard } from '@/components/site/SectionCards';
import { TILE_COLUMNS, TILE_LAYOUTS, TILE_ROWS, tileLayout } from '@/content/tileGrid';

/** Real pages, so the live example is also a working set of links. */
const SAMPLE: IconCard[] = [
  {
    href: '/products/gl-js/',
    label: 'Web',
    title: 'MapLibre GL JS',
    body: 'Vector maps in the browser.',
    cta: 'Explore GL JS',
    icon: 'rocket',
  },
  {
    href: '/products/native/',
    label: 'Mobile',
    title: 'MapLibre Native',
    body: 'iOS, Android, desktop.',
    cta: 'Explore Native',
    icon: 'code',
  },
  { href: '/developers/documentation/', label: 'Docs', title: 'Documentation', cta: 'Read the docs', icon: 'book' },
  { href: '/community/', label: 'People', title: 'Community', cta: 'Join in', icon: 'people' },
  { href: '/sponsors/', label: 'Support', title: 'Sponsors', cta: 'See sponsors', icon: 'award' },
];

/**
 * The tile grid on /design-guidelines/: the layout for each tile count drawn as a 3 × 3 plan (each
 * tile lettered in reading order, with its size), then a live grid built with the same
 * IconCards the overview pages use.
 */
export function TileGrid() {
  return (
    <div className="ml-dtiles">
      <div className="ml-dtiles__plans">
        {Object.keys(TILE_LAYOUTS).map((n) => {
          const g = tileLayout(Number(n))!;
          return (
            <figure key={n} className="ml-dtiles__plan">
              <div
                className="ml-dtiles__cols"
                style={{ ['--cols' as string]: TILE_COLUMNS, ['--rows' as string]: TILE_ROWS, ['--areas' as string]: g.areas }}
                aria-hidden
              >
                {g.boxes.map((b) => (
                  <span key={b.area} style={{ gridArea: b.area }}>
                    {b.area}
                    <small>
                      {b.cols}×{b.rows}
                    </small>
                  </span>
                ))}
              </div>
              <figcaption>
                {n} tiles: {g.layout.join(' / ')}
              </figcaption>
            </figure>
          );
        })}
      </div>
      <IconCards items={SAMPLE} label="Live tile grid with five tiles" layout="bento" />
    </div>
  );
}
