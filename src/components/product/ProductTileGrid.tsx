'use client';

import { SectionHeader } from '@/components/ui';
import type { ReactNode } from 'react';
import { tileLayout } from '@/content/tileGrid';
import { tileTheme, type TileVariant } from './tileThemes';

export interface ProductTile {
  kicker?: string;
  title: string;
  body?: string;
  art?: ReactNode;
  /** A link at the foot of the card (external links open in a new tab). */
  href?: string;
  cta?: string;
}

/**
 * The product tile grid, shared by every product page: feature tiles on the 3 × 3 tile grid of the
 * design guidelines (src/content/tileGrid.ts), laid out by the number of tiles or by the page's own
 * layout (the community tile in the centre). Every tile is dark with a corner glow of the product
 * colour (tileThemes) and one shared hover: a small lift and a spotlight. A label in the product
 * colour, a headline, one short line and one picture.
 */
export function ProductTileGrid({
  id,
  heading,
  lead,
  items,
  variant,
  layout,
}: {
  id?: string;
  heading: string;
  lead?: string;
  items: ProductTile[];
  variant: TileVariant;
  /** A page's own arrangement instead of the standard one for its tile count. */
  layout?: readonly [string, string, string];
}) {
  const grid = tileLayout(items.length, layout);
  return (
    <section
      id={id}
      className="ml-section ml-pbento ml-fill-stack"
      data-theme="paper"
      data-nav-theme="light"
      style={tileTheme(variant)}
    >
      <div className="ml-container ml-container--wide">
        <SectionHeader beside className="ml-pbento__head" eyebrow="Features" title={heading} lead={lead} />
        <ul className="ml-pbento__grid" style={grid && { ['--areas' as string]: grid.areas }}>
          {items.map((b, i) => {
            const box = grid?.boxes[i];
            return (
              <li
                key={b.title}
                className="ml-pbento__card ml-ptile"
                data-spotlight
                style={box && { ['--area' as string]: box.area, ['--tablet' as string]: box.tablet }}
                data-cols={box?.cols}
                data-rows={box?.rows}
                data-wide={(box && box.cols > box.rows) || undefined}
                data-reveal={i % 3}
              >
                <div className="ml-pbento__text">
                  {b.kicker && <p className="ml-pbento__kicker">{b.kicker}</p>}
                  <h3>{b.title}</h3>
                  {b.body && <p className="ml-pbento__body">{b.body}</p>}
                  {b.href && (
                    <a
                      className="ml-pbento__cta"
                      href={b.href}
                      {...(/^https?:/.test(b.href) ? { target: '_blank', rel: 'noopener' } : {})}
                    >
                      {b.cta ?? 'Learn more'} <span aria-hidden>↗</span>
                    </a>
                  )}
                </div>
                {b.art && (
                  <div className="ml-pbento__art" aria-hidden>
                    {b.art}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
