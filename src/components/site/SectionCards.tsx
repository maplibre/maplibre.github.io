import type { ReactNode } from 'react';
import { tileLayout } from '@/content/tileGrid';
import type { CardIcon, IconCard } from '@/content/sections';
import { navGroups } from '@/components/site/nav-data';
import { isExternal, Card } from '@/components/ui';
import { ArrowRight, ArrowUpRight } from '@/components/site/Icons';

/** 24×24 line icons, one per card kind; stroke follows currentColor. */
const ICONS: Record<CardIcon, ReactNode> = {
  rocket: (
    <>
      {/* Body, window, fins and a small flame — reads cleanly from 22px up to card-sized art */}
      <path d="M12 2.5c2.9 2.4 4.3 5.7 4.3 9.6V16H7.7v-3.9c0-3.9 1.4-7.2 4.3-9.6z" />
      <circle cx="12" cy="9.3" r="1.8" />
      <path d="M7.7 12.6L5 15.4V19l2.7-1.6M16.3 12.6l2.7 2.8V19l-2.7-1.6" />
      <path d="M10.2 18.6c0 1.4.8 2.3 1.8 2.9 1-.6 1.8-1.5 1.8-2.9" />
    </>
  ),
  book: (
    <>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
      <path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20v-5" />
      <path d="M8 7.5h8M8 11h6" />
    </>
  ),
  plug: (
    <>
      <path d="M9 2v5M15 2v5" />
      <path d="M6 7h12v4a6 6 0 0 1-12 0z" />
      <path d="M12 17v5" />
    </>
  ),
  heart: <path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z" />,
  code: (
    <>
      <path d="M8 7l-5 5 5 5M16 7l5 5-5 5" />
      <path d="M13.5 4l-3 16" />
    </>
  ),
  chat: (
    <>
      <path d="M4 5h16v10H9l-5 4z" />
      <path d="M8 9h8M8 12h5" />
    </>
  ),
  compass: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M15.5 8.5l-2 5-5 2 2-5z" />
    </>
  ),
  people: (
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" />
      <circle cx="17" cy="9" r="2.5" />
      <path d="M16 14.2c2.9.2 5 2.5 5 5.8" />
    </>
  ),
  scales: (
    <>
      <path d="M12 3v18M7 21h10M5 6h14" />
      <path d="M5 6l-3 7a3.2 3.2 0 0 0 6 0zM19 6l-3 7a3.2 3.2 0 0 0 6 0z" />
    </>
  ),
  news: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <path d="M7 8h10M7 12h10M7 16h6" />
    </>
  ),
  route: (
    <>
      <circle cx="6" cy="18" r="2.5" />
      <circle cx="18" cy="6" r="2.5" />
      <path d="M8.5 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.5" />
    </>
  ),
  chart: (
    <>
      <path d="M4 20V4M4 20h16" />
      <path d="M8 16v-4M12 16V8M16 16v-6" />
    </>
  ),
  receipt: (
    <>
      <path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" />
      <path d="M9 8h6M9 12h6M9 16h3" />
    </>
  ),
  award: (
    <>
      <circle cx="12" cy="9" r="5.5" />
      <path d="M8.5 13.5L7 21l5-2.5 5 2.5-1.5-7.5" />
    </>
  ),
  palette: (
    <>
      <path d="M12 3a9 9 0 1 0 0 18c1.2 0 1.8-.9 1.4-2-.4-1.2.4-2 1.6-2H17a4 4 0 0 0 4-4c0-5.5-4-10-9-10z" />
      <circle cx="7.5" cy="11" r="1.2" />
      <circle cx="10.5" cy="7" r="1.2" />
      <circle cx="15" cy="7.5" r="1.2" />
    </>
  ),
};

/** Each tile's accent (the 300 steps of the palette, bright on black). */
const ACCENTS = ['var(--ml-blue-300)', 'var(--ml-violet-300)', 'var(--ml-green-300)', 'var(--ml-amber-300)'];
/** Tile tones in order: two tints of the tile's accent, then light grey, repeating; no dark tiles. */
const TONES = ['tint', 'tint', 'light'] as const;

// IconCard lives with the card data in src/content/sections.ts; re-exported for its users here.
export type { IconCard };

/** Tile sizes of the two-by-two tiles (layout="pairs"), drawn in pages.css (.ml-scards--pairs[data-size]). */
export type TileSize = 'lg';

/**
 * Icon cards (label, headline, one line, call to action) — the overview card pattern. `bento` lays
 * them out on the tile grid: mixed sizes, one tile colour and one accent per grid, with a gradient
 * from the side covering the grid, and each card's icon drawn large as art.
 * `size` (pairs only): the tiles keep their content size, at least the size's height, instead of
 * stretching to fill a full-screen section; the title sits beside the corner icon. `lg` is the
 * four-ways tile every two-by-two set uses (Participate, Contribute, Sponsors), so they look the
 * same. The width is the section's.
 */
export function IconCards({
  items,
  label,
  layout = 'row',
  tone,
  size,
}: {
  items: readonly IconCard[];
  label: string;
  layout?: 'row' | 'bento' | 'pairs' | 'wide-narrow';
  /** One tone for every tile (a calm grid: About), instead of taking turns. */
  tone?: 'tint' | 'light';
  /** Tile size of the two-by-two tiles; ignored by the other layouts. */
  size?: TileSize;
}) {
  // The tile grid of the design guidelines (3 × 3); outside 3–9 cards it is a plain row
  // 'pairs': tiles two by two, every tile the same size (four ways in)
  const pairs =
    layout === 'pairs'
      ? {
          areas: Array.from(
            { length: Math.ceil(items.length / 2) },
            (_, r) => `"${String.fromCharCode(97 + r * 2)} ${String.fromCharCode(98 + r * 2)}"`,
          ).join(' '),
          boxes: items.map((_, n) => ({ area: String.fromCharCode(97 + n), cols: 1, rows: 1, tablet: 1 as const })),
        }
      : undefined;
  // 'wide-narrow': rows of a wide tile (two columns) and a narrow one, alternating sides
  // (items: wide, narrow, narrow, wide, …)
  const wideNarrow =
    layout === 'wide-narrow'
      ? (() => {
          const rows = Math.ceil(items.length / 2);
          const L = (n: number) => String.fromCharCode(97 + n);
          // row r: the wide tile is item 0 on the first row and item 3, 4, … after; narrow ones follow in order
          const wide = [0, ...Array.from({ length: rows - 1 }, (_, r) => 3 + r * 2)];
          const narrow = items.map((_, n) => n).filter((n) => !wide.includes(n));
          // rows alternate sides: wide on the left, then on the right, so the narrow tiles zigzag
          const areas = Array.from({ length: rows }, (_, r) => {
            const w = L(wide[r]);
            const n = L(narrow[r] ?? wide[r]);
            return r % 2 ? `"${n} ${w} ${w}"` : `"${w} ${w} ${n}"`;
          }).join(' ');
          return {
            areas,
            boxes: items.map((_, n) => ({
              area: L(n),
              cols: wide.includes(n) ? 2 : 1,
              rows: 1,
              tablet: (wide.includes(n) ? 2 : 1) as 1 | 2,
            })),
          };
        })()
      : undefined;
  const bento = layout === 'bento' ? tileLayout(items.length) : (pairs ?? wideNarrow);
  return (
    <ul
      className={
        bento
          ? `ml-scards ml-scards--bento${pairs ? ' ml-scards--pairs' : ''}${wideNarrow ? ' ml-scards--rows' : ''}`
          : 'ml-scards'
      }
      data-n={items.length}
      data-size={pairs ? size : undefined}
      style={{ ['--n' as string]: items.length, ...(bento && { ['--areas' as string]: bento.areas }) }}
      aria-label={label}
    >
      {items.map((c, i) => {
        const box = bento?.boxes[i];
        return (
          <li
            key={c.href}
            data-reveal={i % 4}
            data-tone={bento ? (tone ?? TONES[i % TONES.length]) : undefined}
            data-cols={box?.cols}
            data-rows={box?.rows}
            style={
              box
                ? {
                    ['--area' as string]: box.area,
                    ['--tablet' as string]: box.tablet,
                    ['--a' as string]: ACCENTS[i % ACCENTS.length],
                  }
                : undefined
            }
          >
            <Card href={c.href} className="ml-scard" spotlight>
              {bento && (
                <span className="ml-scard__art" aria-hidden>
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="0.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    {ICONS[c.icon]}
                  </svg>
                </span>
              )}
              {bento ? (
                <span className="ml-eyebrow">{c.label}</span>
              ) : (
                <span className="ml-scard__head">
                  <span className="ml-scard__icon" aria-hidden>
                    <svg
                      viewBox="0 0 24 24"
                      width="22"
                      height="22"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      {ICONS[c.icon]}
                    </svg>
                  </span>
                  <span className="ml-eyebrow">{c.label}</span>
                </span>
              )}
              <strong className="ml-scard__t">{c.title}</strong>
              {c.body && <span className="ml-scard__b">{c.body}</span>}
              <span className="ml-scard__cta">
                {c.cta} {isExternal(c.href) ? <ArrowUpRight size={14} /> : <ArrowRight size={14} />}
              </span>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * "In this section" cards for an overview page. Reads the same nav-data as the mega menu and the
 * section bar, so the three can never drift apart: every primary menu link with a `card` is shown.
 */
export function SectionCards({
  group,
  body,
  only,
  layout = 'bento',
  tone,
  extra = [],
}: {
  tone?: 'tint' | 'light';
  /** More cards after the menu's pages (e.g. the newsletter on Community). */
  extra?: IconCard[];
  group: string;
  body?: Record<string, ReactNode>;
  /** Show just these menu labels, in this order (e.g. related pages at the foot of a page). */
  only?: string[];
  layout?: 'row' | 'bento' | 'pairs' | 'wide-narrow';
}) {
  const g = navGroups.find((x) => x.label === group);
  const links = only
    ? only.map((l) => g?.primary.find((p) => p.label === l)).filter((p): p is NonNullable<typeof p> => !!p)
    : (g?.primary ?? []);
  const items: IconCard[] = links.flatMap((p) =>
    p.card
      ? [
          {
            href: p.href,
            label: p.label,
            title: p.card.title,
            body: body?.[p.label] ?? p.card.body ?? p.desc,
            cta: p.card.cta,
            icon: p.card.icon,
          },
        ]
      : [],
  );
  items.push(...extra);
  if (!items.length) return null;
  return <IconCards items={items} label={`${group} pages`} layout={layout} tone={tone} />;
}
