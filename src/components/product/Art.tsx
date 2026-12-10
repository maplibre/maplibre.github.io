'use client';

import type { CSSProperties, ReactNode } from 'react';
import { useStoryStep } from './StickyStory';

type A = { accent?: string };
const v = (accent?: string) => ({ ['--a' as string]: accent ?? 'var(--ml-blue-300)' }) as CSSProperties;

/** A small code card. */
export function ArtCode({ lines, title }: { lines: ReactNode[]; title?: string }) {
  return (
    <div className="ml-art-code">
      <div className="ml-art-code__bar">
        <i />
        <i />
        <i />
        {title && <span>{title}</span>}
      </div>
      <pre>
        {lines.map((l, i) => (
          <code key={i} style={{ ['--i' as string]: i }}>
            {l}
          </code>
        ))}
      </pre>
    </div>
  );
}

/** Phone + tablet + dashboard silhouettes with map-like screens. */
export function ArtDevices({ accent }: A) {
  return (
    <div className="ml-art-devices" style={v(accent)}>
      <span className="ml-art-devices__tablet" />
      <span className="ml-art-devices__phone" />
      <span className="ml-art-devices__car" />
    </div>
  );
}

/** A chip: plain text, or with a logo (public/logos/…, drawn in the chip colour) and/or a kind. */
type Chip = string | { label: string; icon?: string; kind?: string };

/**
 * Glowing chips. Chips with a `kind` are coloured by it, and `legend` names the kinds
 * (e.g. bindings vs plugins), shown under the chips.
 */
export function ArtChips({ items, accent, legend }: A & { items: Chip[]; legend?: Record<string, string> }) {
  return (
    <div className="ml-art-chips-wrap">
      <ul className="ml-art-chips" style={v(accent)}>
        {items.map((c, i) => {
          const chip = typeof c === 'string' ? { label: c } : c;
          return (
            <li key={chip.label} style={{ ['--i' as string]: i }} data-kind={chip.kind}>
              {chip.icon && (
                <i
                  className="ml-art-chips__icon"
                  style={{ maskImage: `url(${chip.icon})`, WebkitMaskImage: `url(${chip.icon})` }}
                />
              )}
              {chip.label}
            </li>
          );
        })}
      </ul>
      {legend && (
        <ul className="ml-art-chips__legend">
          {Object.entries(legend).map(([kind, label]) => (
            <li key={kind} data-kind={kind}>
              {label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * A row of logos (e.g. the graphics backends), in greyscale until hovered. The names stay as alt
 * text and a tooltip, so the row reads as logos, not labels.
 */
export function ArtLogos({ items }: { items: { name: string; src: string; hover?: string; h?: number }[] }) {
  return (
    <ul className="ml-art-logos">
      {items.map((l) => (
        <li key={l.name} title={l.name} data-swap={l.hover ? '' : undefined}>
          {/* --h is the logo's height at full size; in a narrow card every logo shrinks with the row */}
          <img src={l.src} alt={l.name} style={{ ['--h' as string]: `${l.h ?? 44}px` }} loading="lazy" />
          {/* Logos with a dedicated colour version swap to it on hover instead of being filtered */}
          {l.hover && (
            <img
              className="ml-art-logos__hover"
              src={l.hover}
              alt=""
              style={{ ['--h' as string]: `${l.h ?? 44}px` }}
              loading="lazy"
            />
          )}
        </li>
      ))}
    </ul>
  );
}

/** Sequentially lighting tile grid. */
export function ArtTiles({ accent, n = 6 }: A & { n?: number }) {
  return (
    <div className="ml-art-tiles" style={{ ...v(accent), ['--n' as string]: n }}>
      {Array.from({ length: n * n }).map((_, i) => (
        <span key={i} style={{ ['--d' as string]: ((i * 7) % 23) / 10 }} />
      ))}
    </div>
  );
}

/** A terminal with typed lines. */
export function ArtTerminal({ lines }: { lines: { t: string; kind?: 'cmd' | 'ok' | 'dim' }[] }) {
  return (
    <div className="ml-art-term">
      <div className="ml-art-code__bar">
        <i />
        <i />
        <i />
        <span>terminal</span>
      </div>
      <div className="ml-art-term__body">
        {lines.map((l, i) => (
          <p key={i} className={`ml-art-term__l ml-art-term__l--${l.kind ?? 'dim'}`} style={{ ['--i' as string]: i }}>
            {l.kind === 'cmd' && <span className="ml-art-term__ps">$ </span>}
            {l.t}
          </p>
        ))}
      </div>
    </div>
  );
}

/** Big typographic statement. */
export function ArtStat({ value, label }: { value: string; label: string }) {
  return (
    <div className="ml-art-stat">
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

/** A zoom-interpolation curve, as drawn by an expression. */
export function ArtCurve({ accent }: A) {
  return (
    <svg className="ml-art-curve" viewBox="0 0 240 140" style={v(accent)}>
      {[0, 1, 2, 3].map((i) => (
        <line key={i} x1="20" x2="230" y1={20 + i * 35} y2={20 + i * 35} stroke="currentColor" strokeOpacity="0.1" />
      ))}
      <path
        d="M20 125 C 110 122, 160 95, 230 18"
        fill="none"
        stroke="var(--a)"
        strokeWidth="3"
        strokeLinecap="round"
        className="ml-art-curve__path"
      />
      {[
        [20, 125],
        [120, 112],
        [230, 18],
      ].map(([x, y]) => (
        <circle key={x} cx={x} cy={y} r="5" fill="var(--a)" />
      ))}
      <text x="20" y="138" fontSize="9" fill="currentColor" opacity="0.5">
        zoom 10
      </text>
      <text x="196" y="138" fontSize="9" fill="currentColor" opacity="0.5">
        zoom 18
      </text>
    </svg>
  );
}

/** Columns of encoded values. */
export function ArtColumns({ accent }: A) {
  return (
    <div className="ml-art-cols" style={v(accent)}>
      {[0.9, 0.55, 0.75, 0.35, 0.65].map((h, i) => (
        <span key={i} style={{ ['--h' as string]: h, ['--i' as string]: i }} />
      ))}
    </div>
  );
}

/* ---------- Story visuals ---------- */

const ROWS = 6;
const COLS = [
  { k: 'id', c: '#95befa' },
  { k: 'geometry', c: '#6fe0ad' },
  { k: 'class', c: '#ffb86b' },
  { k: 'name', c: '#ff9fb2' },
];

/** Tile Specification: rows → columns → per-column encodings → fast decode to the GPU. */
export function ColumnarDiagram() {
  const step = useStoryStep();
  return (
    <div className="ml-colsdiag" data-step={step}>
      <div className="ml-colsdiag__grid">
        {COLS.map((col, ci) =>
          Array.from({ length: ROWS }).map((_, ri) => (
            <span
              key={`${ci}-${ri}`}
              className="ml-colsdiag__cell"
              style={{
                ['--c' as string]: col.c,
                ['--ci' as string]: ci,
                ['--ri' as string]: ri,
                ['--k' as string]: [0.45, 0.8, 0.3, 0.6][ci],
              }}
            />
          )),
        )}
      </div>
      <div className="ml-colsdiag__labels">
        {COLS.map((c) => (
          <span key={c.k} style={{ color: c.c }}>
            {c.k}
          </span>
        ))}
      </div>
      <div className="ml-colsdiag__gpu">
        <span>Decoded</span> <strong>ready to render</strong>
      </div>
      <p className="ml-colsdiag__cap">
        {
          [
            'Features stored one after another, each with all of its properties',
            'The same data, grouped by property into columns',
            'Each column encoded with a technique suited to its values',
            'Columns decode straight into the buffers the renderer needs',
          ][step]
        }
      </p>
    </div>
  );
}

const MARTIN_STEPS = [
  [
    { t: 'brew install martin', kind: 'cmd' as const },
    { t: 'martin postgresql://user:password@localhost/db', kind: 'cmd' as const },
  ],
  [
    { t: 'martin postgresql://user:password@localhost/db', kind: 'cmd' as const },
    { t: 'Discovered table source: public.roads', kind: 'ok' as const },
    { t: 'Discovered table source: public.buildings', kind: 'ok' as const },
    { t: 'Discovered function source: public.heatmap', kind: 'ok' as const },
  ],
  [
    { t: 'curl localhost:3000/catalog', kind: 'cmd' as const },
    { t: '{ "tiles": { "roads": …, "buildings": …, "heatmap": … } }', kind: 'dim' as const },
    { t: 'curl localhost:3000/roads/14/8185/5449', kind: 'cmd' as const },
    { t: '200 OK · application/x-protobuf', kind: 'ok' as const },
  ],
  [
    { t: "map.addSource('roads', {", kind: 'dim' as const },
    { t: "  type: 'vector', url: 'http://localhost:3000/roads'", kind: 'dim' as const },
    { t: '});', kind: 'dim' as const },
    { t: 'Rendering in MapLibre GL JS / Native', kind: 'ok' as const },
  ],
];

/** Martin: illustrative terminal session that advances with the story. Output lines are examples. */
export function MartinTerminal() {
  const step = useStoryStep();
  return (
    <div className="ml-martin-story">
      <ArtTerminal key={step} lines={MARTIN_STEPS[step] ?? MARTIN_STEPS[0]} />
      <ArtTiles accent="#ffb86b" n={step >= 2 ? 8 : 5} />
      <p className="ml-martin-story__note">Illustrative session — table and function names are examples.</p>
    </div>
  );
}
