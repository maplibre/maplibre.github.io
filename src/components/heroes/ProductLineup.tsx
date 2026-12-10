'use client';

import Link from '@/components/ui/Link';
import type { CSSProperties, ReactNode } from 'react';
import { LiveMap } from '@/components/maps/LiveMap';
import { STYLE } from '@/lib/mapStyles';
import { projectBySlug, type ProjectSlug } from '@/content/projects';

/** One city for both live maps, so the renderers visibly draw the same place. */
const CITY = { center: [2.3376, 48.8606] as [number, number], zoom: 15.2, pitch: 55, bearing: -18 };

/** A Style Specification document, abbreviated — the highlighted line cycles through it. */
const STYLE_LINES: [string, string?][] = [
  ['{'],
  ['  "version": 8,', 'num'],
  ['  "sources": { "openmaptiles": … },', 'key'],
  ['  "layers": ['],
  ['    { "id": "water", "type": "fill",', 'key'],
  ['      "paint": { "fill-color": "#9ec7f0" } },', 'str'],
  ['    { "id": "roads", "type": "line",', 'key'],
  ['      "paint": { "line-width": 2 } },', 'num'],
  ['    { "id": "labels", "type": "symbol" }', 'key'],
  ['  ]'],
  ['}'],
];

/** Martin's log: vector tiles requested by z/x/y, served in milliseconds (illustrative). */
const LOG = [
  'GET /roads/14/8299/5636  200  4ms',
  'GET /roads/14/8300/5636  200  3ms',
  'GET /water/14/8299/5637  200  2ms',
  'GET /roads/15/16599/11273  200  5ms',
  'GET /pois/15/16600/11273  200  3ms',
  'GET /roads/15/16600/11274  200  4ms',
];

/** Splits a role into two balanced lines, so every label block in the row has the same height. */
export function roleLines(text: string): [string, string] {
  const words = text.split(' ');
  const mid = Math.ceil(words.length / 2);
  return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
}

function twoLines(text: string) {
  const [a, b] = roleLines(text);
  return (
    <>
      {a}
      <br />
      {b}
    </>
  );
}

function Item({ slug, className, children }: { slug: ProjectSlug; className: string; children: ReactNode }) {
  const p = projectBySlug(slug)!;
  return (
    <li className={`ml-lineup__item ${className}`} style={{ ['--a' as string]: p.accent } as CSSProperties}>
      <Link href={`/products/${slug}/`} className="ml-lineup__link">
        <span className="ml-lineup__device">{children}</span>
        <span className="ml-lineup__name">{p.short}</span>
        <span className="ml-lineup__role">{twoLines(p.role)}</span>
      </Link>
    </li>
  );
}

/**
 * Products hero: the family lineup — one "device" per product, side by side. Two live maps draw the
 * same city (GL JS in a browser, Native on a phone); the specifications and Martin are shown working.
 */
export function ProductLineup() {
  return (
    <ul className="ml-lineup" aria-label="The five official MapLibre products">
      <Item slug="tile-spec" className="ml-lineup__item--tiles">
        <span className="ml-lineup__card ml-lineup__tiles" aria-hidden>
          {Array.from({ length: 16 }).map((_, i) => (
            <i key={i} style={{ ['--d' as string]: `${((i * 7) % 16) * 0.18}s` }} />
          ))}
          <b>z/x/y</b>
        </span>
      </Item>
      <Item slug="gl-js" className="ml-lineup__item--browser">
        <span className="ml-lineup__browser">
          <span className="ml-lineup__bar" aria-hidden>
            <i />
            <i />
            <i />
            <em>your-app.com</em>
          </span>
          <LiveMap
            className="ml-lineup__map"
            label="MapLibre GL JS drawing Paris in a browser"
            style={STYLE.dark}
            camera={CITY}
            interactive={false}
            motion="orbit"
          />
        </span>
      </Item>
      <Item slug="native" className="ml-lineup__item--phone">
        <span className="ml-lineup__phone">
          <span className="ml-lineup__island" aria-hidden />
          <LiveMap
            className="ml-lineup__map"
            label="A Native-style map of the same city on a phone"
            style={STYLE.dark}
            camera={{ ...CITY, zoom: 14.6, bearing: 30 }}
            interactive={false}
            motion="orbit"
          />
        </span>
      </Item>
      <Item slug="style-spec" className="ml-lineup__item--style">
        <span className="ml-lineup__card ml-lineup__code" aria-hidden>
          {STYLE_LINES.map(([t, k], i) => (
            <span key={i} className={k ? `ml-lineup__ln ml-lineup__ln--${k}` : 'ml-lineup__ln'} style={{ ['--i' as string]: i }}>
              {t}
            </span>
          ))}
        </span>
      </Item>
      <Item slug="martin" className="ml-lineup__item--martin">
        <span className="ml-lineup__card ml-lineup__term" aria-hidden>
          <span className="ml-lineup__prompt">$ martin postgres://…</span>
          <span className="ml-lineup__log">
            <span className="ml-lineup__logi">
              {[...LOG, ...LOG].map((l, i) => (
                <span key={i}>{l}</span>
              ))}
            </span>
          </span>
        </span>
      </Item>
    </ul>
  );
}
