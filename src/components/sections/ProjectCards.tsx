import Link from '@/components/ui/Link';
import type { ReactNode } from 'react';
import { projects, type ProjectSlug } from '@/content/projects';
import { Chevron } from '@/components/site/Icons';
import { PRODUCT_TILE_VARIANT, tileTheme } from '@/components/product/tileThemes';

/** One-line label per card (the product's kind), so every card's rows line up. */
const KICKER = Object.fromEntries(projects.map((p) => [p.slug, p.kind])) as Record<ProjectSlug, string>;

/* ---------- Illustrations: one 320×260 canvas each, same stroke weights and palette ---------- */

/** A small stylised vector map (water, park, blocks, streets, a pin), used inside the device frames. */
function MiniMap({ x, y, w, h, id }: { x: number; y: number; w: number; h: number; id: string }) {
  const X = (f: number) => x + w * f;
  const Y = (f: number) => y + h * f;
  return (
    <g>
      <clipPath id={id}>
        <rect x={x} y={y} width={w} height={h} rx="4" />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <rect x={x} y={y} width={w} height={h} fill="#111723" />
        <path
          d={`M${x} ${Y(0.72)} C ${X(0.25)} ${Y(0.58)}, ${X(0.45)} ${Y(0.96)}, ${X(0.7)} ${Y(0.8)} S ${X(1)} ${Y(0.72)}, ${X(1)} ${Y(0.72)} V ${y + h} H ${x} Z`}
          fill="#16314f"
        />
        <rect x={X(0.58)} y={Y(0.12)} width={w * 0.24} height={h * 0.24} rx="3" fill="#183626" />
        <g fill="#1c2433">
          {[
            [0.04, 0.06],
            [0.24, 0.06],
            [0.04, 0.3],
            [0.24, 0.3],
            [0.46, 0.3],
            [0.62, 0.42],
          ].map(([fx, fy]) => (
            <rect key={`${fx}${fy}`} x={X(fx)} y={Y(fy)} width={w * 0.14} height={h * 0.16} rx="2" />
          ))}
        </g>
        <g fill="none" stroke="#2f3a4e" strokeWidth="1.5">
          <line x1={x} y1={Y(0.26)} x2={X(1)} y2={Y(0.22)} />
          <line x1={x} y1={Y(0.52)} x2={X(1)} y2={Y(0.6)} />
          <line x1={X(0.2)} y1={y} x2={X(0.22)} y2={y + h} />
          <line x1={X(0.42)} y1={y} x2={X(0.46)} y2={y + h} />
          <line x1={X(0.86)} y1={y} x2={X(0.84)} y2={y + h} />
        </g>
        <g transform={`translate(${X(0.44)} ${Y(0.47)})`}>
          <path d="M0 0c-6-7-9-11-9-15a9 9 0 0 1 18 0c0 4-3 8-9 15z" fill="var(--a)" />
          <circle cy="-15" r="3.2" fill="#0b0e14" />
        </g>
      </g>
    </g>
  );
}

/** Maps a 100×100 square onto an isometric plane centred at (cx, cy): 168 wide, 84 tall. */
const iso = (cx: number, cy: number) => `matrix(0.84 0.42 -0.84 0.42 ${cx} ${cy - 42})`;

/** Style layers, bottom to top: terrain, water, roads, buildings, data. */
const STYLE_LAYERS: { id: string; content: ReactNode }[] = [
  {
    id: 'terrain',
    content: (
      <>
        <rect width="100" height="100" fill="#14241c" />
        {[42, 32, 22, 12].map((r) => (
          <ellipse
            key={r}
            cx="38"
            cy="44"
            rx={r * 1.15}
            ry={r}
            fill="none"
            stroke="#3f7a57"
            strokeOpacity="0.8"
            strokeWidth="0.9"
          />
        ))}
        {[16, 9].map((r) => (
          <ellipse
            key={r}
            cx="80"
            cy="80"
            rx={r}
            ry={r * 0.8}
            fill="none"
            stroke="#3f7a57"
            strokeOpacity="0.8"
            strokeWidth="0.9"
          />
        ))}
      </>
    ),
  },
  {
    id: 'water',
    content: (
      <path
        d="M0 62 C 22 52, 40 74, 62 64 S 92 50, 100 56 V 100 H 0 Z M 70 0 C 66 18, 80 30, 74 46 L 84 48 C 90 30, 78 18, 82 0 Z"
        fill="#2c6bd1"
        fillOpacity="0.85"
      />
    ),
  },
  {
    id: 'roads',
    content: (
      <g fill="none" strokeLinecap="round">
        <path d="M0 30 L 100 22 M 0 80 L 100 74" stroke="#c7ccd6" strokeWidth="2" />
        <path d="M30 0 L 36 100 M 64 0 L 60 100" stroke="#8e96a6" strokeWidth="1.4" />
        <path d="M0 52 C 30 46, 60 60, 100 48" stroke="#ffb86b" strokeWidth="3" />
      </g>
    ),
  },
  {
    id: 'buildings',
    content: (
      <g fill="#aab3c5">
        {[
          [6, 6, 18, 16],
          [40, 4, 16, 14],
          [70, 6, 22, 12],
          [8, 34, 16, 12],
          [40, 32, 14, 18],
          [70, 30, 20, 14],
          [44, 82, 12, 12],
          [72, 82, 18, 12],
        ].map(([bx, by, bw, bh]) => (
          <rect key={`${bx}-${by}`} x={bx} y={by} width={bw} height={bh} rx="1.5" />
        ))}
      </g>
    ),
  },
  {
    id: 'data',
    content: (
      <g fill="var(--a)">
        {[
          [20, 24, 7],
          [54, 40, 11],
          [80, 20, 6],
          [30, 70, 9],
          [76, 66, 8],
        ].map(([cx, cy, r]) => (
          <g key={`${cx}-${cy}`}>
            <circle cx={cx} cy={cy} r={r} fillOpacity="0.25" />
            <circle cx={cx} cy={cy} r={r * 0.4} />
          </g>
        ))}
      </g>
    ),
  },
];

const ART: Record<ProjectSlug, ReactNode> = {
  'gl-js': (
    <svg viewBox="0 0 320 260">
      <rect x="22" y="34" width="276" height="196" rx="12" fill="#0f141d" stroke="#2a3446" />
      <line x1="22" y1="60" x2="298" y2="60" stroke="#2a3446" />
      {[38, 50, 62].map((cx) => (
        <circle key={cx} cx={cx} cy="47" r="3.5" fill="#3a4558" />
      ))}
      <rect x="96" y="40" width="128" height="14" rx="7" fill="#1a2130" />
      <MiniMap x={28} y={66} w={264} h={158} id="pa-gl" />
      <g transform="translate(266 76)" fill="#1a2130" stroke="#2a3446">
        <rect width="18" height="34" rx="4" />
        <path d="M5 11h8M9 7v8M5 25h8" stroke="#8e8e93" />
      </g>
    </svg>
  ),
  native: (
    <svg viewBox="0 0 320 260">
      {/* Tablet (portrait) behind, phone in front */}
      <rect x="48" y="12" width="172" height="236" rx="14" fill="#0f141d" stroke="#2a3446" />
      <MiniMap x={58} y={22} w={152} h={216} id="pa-tab" />
      <circle cx="134" cy="17" r="1.6" fill="#3a4558" />
      <rect x="196" y="88" width="82" height="160" rx="16" fill="#0f141d" stroke="#2a3446" />
      <MiniMap x={202} y={94} w={70} h={148} id="pa-ph" />
      <rect x="225" y="99" width="24" height="7" rx="3.5" fill="#05070b" />
      <rect x="225" y="236" width="24" height="2.5" rx="1.25" fill="#8e8e93" />
    </svg>
  ),
  'style-spec': (
    <svg viewBox="0 0 320 260">
      {STYLE_LAYERS.map((l, i) => (
        <g key={l.id} transform={`translate(0 ${-i * 38})`}>
          {/* Animated child is separate: a CSS transform would replace the SVG transform attribute */}
          <g className="ml-part__layer" style={{ ['--i' as string]: i }}>
            <g transform={iso(160, 200)}>
              {l.content}
              <rect
                width="100"
                height="100"
                fill="none"
                stroke="#ffffff"
                strokeOpacity="0.18"
                vectorEffect="non-scaling-stroke"
              />
            </g>
          </g>
        </g>
      ))}
    </svg>
  ),
  'tile-spec': (
    <svg viewBox="0 0 320 260">
      <g>
        {Array.from({ length: 9 }).map((_, i) => (
          <rect
            key={i}
            x={18 + (i % 3) * 46}
            y={60 + Math.floor(i / 3) * 46}
            width="42"
            height="42"
            rx="5"
            fill={i === 4 ? 'color-mix(in srgb, var(--a) 30%, #0f141d)' : '#0f141d'}
            stroke={i === 4 ? 'var(--a)' : '#2a3446'}
          />
        ))}
      </g>
      <path d="M162 130h22" stroke="var(--a)" strokeWidth="1.5" strokeDasharray="3 3" className="ml-part__flow" />
      <g>
        {['id', 'geom', 'kind', 'name'].map((k, ci) => (
          <g key={k} transform={`translate(${194 + ci * 28} 0)`}>
            {Array.from({ length: 6 }).map((_, ri) => (
              <rect
                key={ri}
                className="ml-part__cell"
                x="0"
                y={56 + ri * 23}
                width="22"
                height="19"
                rx="3"
                fill="var(--a)"
                style={{ ['--d' as string]: `${(ci * 6 + ri) * 90}ms`, opacity: 0.25 + ((ci * 3 + ri * 2) % 5) * 0.15 }}
              />
            ))}
            <text x="11" y="210" textAnchor="middle" fontFamily="var(--ml-font-mono)" fontSize="8" fill="#8e8e93">
              {k}
            </text>
          </g>
        ))}
      </g>
    </svg>
  ),
  martin: (
    <svg viewBox="0 0 320 260">
      <g fill="#0f141d" stroke="#2a3446">
        <path d="M26 86 v88 a38 12 0 0 0 76 0 v-88" />
        <ellipse cx="64" cy="86" rx="38" ry="12" />
        <path d="M26 115 a38 12 0 0 0 76 0 M26 144 a38 12 0 0 0 76 0" fill="none" />
      </g>
      <text x="64" y="212" textAnchor="middle" fontFamily="var(--ml-font-mono)" fontSize="8.5" fill="#8e8e93">
        PostGIS · PMTiles
      </text>
      <rect x="126" y="108" width="68" height="46" rx="10" fill="color-mix(in srgb, var(--a) 18%, #0f141d)" stroke="var(--a)" />
      <text x="160" y="135" textAnchor="middle" fontSize="11" fontWeight="700" fill="#f5f5f7">
        martin
      </text>
      <path d="M106 131h16M198 131h16" stroke="var(--a)" strokeWidth="1.5" strokeDasharray="3 3" className="ml-part__flow" />
      <g>
        {Array.from({ length: 9 }).map((_, i) => (
          <rect
            key={i}
            className="ml-part__cell"
            x={222 + (i % 3) * 28}
            y={90 + Math.floor(i / 3) * 28}
            width="24"
            height="24"
            rx="4"
            fill="var(--a)"
            style={{ ['--d' as string]: `${((i * 4) % 9) * 140}ms` }}
          />
        ))}
      </g>
      <text x="258" y="212" textAnchor="middle" fontFamily="var(--ml-font-mono)" fontSize="8.5" fill="#8e8e93">
        /{'{z}/{x}/{y}'}
      </text>
    </svg>
  ),
};

/** Products the bento shows large (two-up); the rest sit three-up below. */
const FEATURED: ProjectSlug[] = ['gl-js', 'native'];

/**
 * Official products as a bento grid: every product visible at once — the two renderers large with
 * art beside the copy, the specs and Martin three-up below. Every card is the same height; copy sits
 * at the top and the art at the bottom, so lines and illustrations align across a row.
 */
export function ProjectBento({ headlines }: { headlines: Record<ProjectSlug, string> }) {
  return (
    <ul className="ml-prodgrid" aria-label="Official MapLibre products">
      {projects.map((p, i) => {
        const big = FEATURED.includes(p.slug);
        return (
          <li
            key={p.slug}
            className={big ? 'ml-prodgrid__item ml-prodgrid__item--big' : 'ml-prodgrid__item'}
            data-reveal={big ? i : i - 2}
          >
            <Link
              href={`/products/${p.slug}/`}
              className="ml-pcard ml-prodgrid__card ml-ptile"
              data-spotlight
              style={tileTheme(PRODUCT_TILE_VARIANT[p.slug])}
            >
              <span className="ml-prodgrid__copy">
                <span className="ml-pcard__k">{KICKER[p.slug]}</span>
                <span className="ml-pcard__t">{p.name}</span>
                <span className="ml-pcard__h">{headlines[p.slug]}</span>
                <span className="ml-prodgrid__cta">
                  Learn more <Chevron size={12} />
                </span>
              </span>
              <span className="ml-pcard__art" aria-hidden style={{ ['--a' as string]: p.accent }}>
                {ART[p.slug]}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
