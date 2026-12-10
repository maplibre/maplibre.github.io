'use client';

/**
 * Pictures for the product feature grids: small flat drawings in one palette (white card, the
 * product's accent colour, neutral greys), so every card reads the same way. Colours come from CSS
 * variables set on the card: --p-acc (accent), --p-ink (accent, dark enough for text), --p-soft
 * (accent tint), --p-line (hairlines), --p-mute (secondary text), --p-paper (a card surface),
 * --p-road (roads on a map) and --p-on (marks drawn on the accent). Dark tiles set a dark set. Text inside a picture is a label,
 * never a sentence. All are decorative (the card's heading says what they show).
 */
import { useId, type ReactNode } from 'react';

const T = { fontFamily: 'inherit', fontSize: 11, fontWeight: 600 } as const;

function Pic({
  w = 320,
  h = 180,
  children,
  className = '',
}: {
  w?: number;
  h?: number;
  children: ReactNode;
  className?: string;
}) {
  return (
    <svg
      className={`ml-pic ${className}`.trim()}
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden
      focusable="false"
    >
      {children}
    </svg>
  );
}

/** A little map: land, a park, water and a few roads, clipped to a rounded rectangle. */
function MiniMap({
  x,
  y,
  w,
  h,
  r = 10,
  roads = true,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  r?: number;
  roads?: boolean;
}) {
  const id = useId();
  return (
    <g>
      <clipPath id={id}>
        <rect x={x} y={y} width={w} height={h} rx={r} />
      </clipPath>
      <g clipPath={`url(#${id})`}>
        <rect x={x} y={y} width={w} height={h} fill="var(--p-soft)" />
        <path
          d={`M${x} ${y + h * 0.72} C ${x + w * 0.3} ${y + h * 0.6}, ${x + w * 0.45} ${y + h * 0.95}, ${x + w * 0.7} ${y + h * 0.82} S ${x + w} ${y + h * 0.7}, ${x + w} ${y + h * 0.7} V ${y + h} H ${x} Z`}
          fill="var(--p-acc)"
          opacity="0.28"
        />
        <rect x={x + w * 0.62} y={y + h * 0.12} width={w * 0.22} height={h * 0.28} rx="6" fill="var(--p-acc)" opacity="0.18" />
        {roads && (
          <g fill="none" stroke="var(--p-road, #fff)" strokeLinecap="round">
            <path d={`M${x - 5} ${y + h * 0.3} L ${x + w + 5} ${y + h * 0.45}`} strokeWidth="7" />
            <path d={`M${x + w * 0.35} ${y - 5} L ${x + w * 0.5} ${y + h + 5}`} strokeWidth="6" />
            <path d={`M${x + w * 0.75} ${y - 5} L ${x + w * 0.58} ${y + h + 5}`} strokeWidth="4" />
          </g>
        )}
      </g>
      <rect x={x} y={y} width={w} height={h} rx={r} fill="none" stroke="var(--p-line)" />
    </g>
  );
}

/** GL JS: a map with the built-in controls (zoom, compass, locate, fullscreen, scale) and a marker with a popup. */
export function PicControls() {
  const btn = (y: number, child: ReactNode, rows = 1) => (
    <g transform={`translate(270 ${y})`}>
      <rect width="30" height={30 * rows} rx="7" fill="var(--p-paper, #fff)" stroke="var(--p-line)" />
      {child}
    </g>
  );
  return (
    <Pic>
      <MiniMap x={8} y={8} w={304} h={164} r={14} />
      {btn(
        18,
        <g stroke="var(--p-ink)" strokeWidth="2" strokeLinecap="round">
          <path d="M9 15h12M15 9v12M9 45h12" />
          <path d="M0 30h30" stroke="var(--p-line)" strokeWidth="1" />
          <path d="M15 63l4 10h-8z" fill="var(--p-acc)" stroke="none" />
          <path d="M15 85l4-10h-8z" fill="var(--p-line)" stroke="none" />
          <path d="M0 60h30" stroke="var(--p-line)" strokeWidth="1" />
        </g>,
        3,
      )}
      {btn(
        116,
        <g fill="none" stroke="var(--p-ink)" strokeWidth="2">
          <circle cx="15" cy="15" r="5" />
          <path d="M15 5v4M15 21v4M5 15h4M21 15h4" strokeLinecap="round" />
        </g>,
      )}
      {/* Marker and popup */}
      <g transform="translate(118 64)">
        <rect x="-44" y="-40" width="88" height="28" rx="7" fill="var(--p-paper, #fff)" stroke="var(--p-line)" />
        <path d="M-6 -12h12l-6 7z" fill="var(--p-paper, #fff)" />
        <rect x="-34" y="-31" width="40" height="5" rx="2.5" fill="var(--p-ink)" />
        <rect x="-34" y="-22" width="62" height="4" rx="2" fill="var(--p-line)" />
        <path
          d="M0 22c-9-12-13-18-13-25a13 13 0 0 1 26 0c0 7-4 13-13 25z"
          fill="var(--p-acc)"
          stroke="var(--p-on, #fff)"
          strokeWidth="2"
        />
        <circle cy="-3" r="4.5" fill="var(--p-on, #fff)" />
      </g>
      {/* Scale bar */}
      <g transform="translate(20 150)">
        <rect width="70" height="14" rx="3" fill="var(--p-paper, #fff)" opacity="0.9" />
        <path d="M6 4v6h58V4" fill="none" stroke="var(--p-ink)" strokeWidth="1.5" />
      </g>
    </Pic>
  );
}

/** A hub: the product in the middle, the things it works with around it (two kinds, in two colours). */
export function PicHub({ center, items }: { center: string; items: { label: string; kind?: 'a' | 'b'; dashed?: boolean }[] }) {
  const n = items.length;
  return (
    <Pic w={340} h={190}>
      {items.map((it, i) => {
        const a = -Math.PI / 2 + (i / n) * Math.PI * 2;
        const x = 170 + Math.cos(a) * 118;
        const y = 95 + Math.sin(a) * 72;
        const w = it.label.length * 7.4 + 20;
        const b = it.kind === 'b';
        return (
          <g key={it.label}>
            <path d={`M170 95 L${x} ${y}`} stroke="var(--p-line)" strokeDasharray={it.dashed ? '3 3' : undefined} />
            <rect
              x={x - w / 2}
              y={y - 13}
              width={w}
              height="26"
              rx="13"
              fill={b ? 'var(--p-soft)' : 'var(--p-paper, #fff)'}
              stroke={b ? 'var(--p-acc)' : 'var(--p-line)'}
              strokeDasharray={it.dashed ? '3 3' : undefined}
            />
            <text x={x} y={y + 4.5} textAnchor="middle" {...T} fontSize={12.5} fill="var(--p-ink)">
              {it.label}
            </text>
          </g>
        );
      })}
      <circle cx="170" cy="95" r="30" fill="var(--p-acc)" />
      <text x="170" y="99" textAnchor="middle" {...T} fontSize={11.5} fill="var(--p-on, #fff)">
        {center}
      </text>
    </Pic>
  );
}

/** Open source: a licence document in the middle of a ring of contributors. */
export function PicCommunity({ license }: { license: string }) {
  const people = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    return [160 + Math.cos(a) * 110, 90 + Math.sin(a) * 62];
  });
  return (
    <Pic>
      {people.map(([x, y], i) => (
        <g key={i}>
          <path d={`M160 90 L${x} ${y}`} stroke="var(--p-line)" />
          <circle
            cx={x}
            cy={y}
            r="13"
            fill={i % 3 === 0 ? 'var(--p-acc)' : 'var(--p-soft)'}
            stroke="var(--p-paper, #fff)"
            strokeWidth="2"
          />
          <circle cx={x} cy={y - 3} r="4" fill="var(--p-on, #fff)" />
          <path d={`M${x - 7} ${y + 8} a7 6 0 0 1 14 0`} fill="var(--p-on, #fff)" />
        </g>
      ))}
      <g transform="translate(126 52)">
        <rect width="68" height="76" rx="8" fill="var(--p-paper, #fff)" stroke="var(--p-line)" />
        <rect x="10" y="12" width="48" height="5" rx="2.5" fill="var(--p-ink)" />
        {[26, 34, 42].map((y) => (
          <rect key={y} x="10" y={y} width="48" height="3.5" rx="1.75" fill="var(--p-line)" />
        ))}
        {/* long licence names (dual licences) get a smaller size so they fit the document */}
        <text x="34" y="64" textAnchor="middle" {...T} fontSize={license.length > 12 ? 6.4 : 8.5} fill="var(--p-ink)">
          {license}
        </text>
      </g>
    </Pic>
  );
}

/** Style Spec: one swatch per layer type, drawn as that layer draws. */
export function PicLayerTypes({ types }: { types: string[] }) {
  const draw: Record<string, ReactNode> = {
    fill: <path d="M8 30 L20 8 L44 12 L48 34 L22 40Z" fill="var(--p-acc)" opacity="0.6" />,
    line: <path d="M6 34 C 18 4, 34 44, 50 12" fill="none" stroke="var(--p-acc)" strokeWidth="4" strokeLinecap="round" />,
    symbol: (
      <g>
        <path d="M18 34c-6-8-9-12-9-17a9 9 0 0 1 18 0c0 5-3 9-9 17z" fill="var(--p-acc)" />
        <text x="32" y="30" {...T} fontSize={13} fill="var(--p-ink)">
          Aa
        </text>
      </g>
    ),
    circle: (
      <g fill="var(--p-acc)">
        {[
          [14, 14, 5],
          [34, 12, 7],
          [22, 32, 8],
          [44, 32, 4],
        ].map(([x, y, r]) => (
          <circle key={x} cx={x} cy={y} r={r} opacity="0.75" />
        ))}
      </g>
    ),
    heatmap: (
      <g>
        <circle cx="28" cy="22" r="18" fill="var(--p-acc)" opacity="0.2" />
        <circle cx="28" cy="22" r="11" fill="var(--p-acc)" opacity="0.45" />
        <circle cx="28" cy="22" r="4" fill="var(--p-ink)" />
      </g>
    ),
    'fill-extrusion': (
      <g>
        <path d="M14 16 l14 -7 l14 7 v18 l-14 7 l-14 -7z" fill="var(--p-acc)" opacity="0.45" />
        <path d="M14 16 l14 -7 l14 7 l-14 7z" fill="var(--p-acc)" />
      </g>
    ),
    raster: (
      <g>
        {Array.from({ length: 16 }, (_, i) => (
          <rect
            key={i}
            x={10 + (i % 4) * 9}
            y={6 + Math.floor(i / 4) * 9}
            width="8"
            height="8"
            fill="var(--p-acc)"
            opacity={0.2 + ((i * 7) % 5) * 0.16}
          />
        ))}
      </g>
    ),
    hillshade: (
      <g>
        <path d="M4 40 L22 10 L34 26 L42 16 L54 40Z" fill="var(--p-acc)" opacity="0.35" />
        <path d="M22 10 L34 26 L26 40 L4 40Z" fill="var(--p-ink)" opacity="0.5" />
      </g>
    ),
    'color-relief': (
      <g>
        {['var(--p-soft)', 'var(--p-acc)', 'var(--p-ink)'].map((c, i) => (
          <path
            key={i}
            d={`M4 ${40 - i * 10} C 20 ${30 - i * 10}, 36 ${44 - i * 10}, 54 ${32 - i * 10} V44 H4Z`}
            fill={c}
            opacity={0.4 + i * 0.25}
          />
        ))}
      </g>
    ),
    background: <rect x="6" y="6" width="46" height="34" rx="4" fill="var(--p-acc)" opacity="0.3" />,
  };
  const cols = 5;
  return (
    <Pic w={320} h={140}>
      {types.map((t, i) => {
        const x = 4 + (i % cols) * 63;
        const y = 4 + Math.floor(i / cols) * 68;
        return (
          <g key={t} transform={`translate(${x} ${y})`}>
            <rect width="58" height="46" rx="8" fill="var(--p-soft)" opacity="0.5" />
            {draw[t]}
            <text x="29" y="60" textAnchor="middle" {...T} fontSize={9} fill="var(--p-ink)">
              {t}
            </text>
          </g>
        );
      })}
    </Pic>
  );
}

/** Style Spec: the three projections. */
export function PicProjections() {
  return (
    <Pic>
      <g transform="translate(14 30)">
        <rect width="84" height="84" rx="6" fill="var(--p-soft)" stroke="var(--p-line)" />
        {[21, 42, 63].map((v) => (
          <path key={v} d={`M${v} 0v84M0 ${v}h84`} stroke="var(--p-acc)" opacity="0.5" />
        ))}
        <text x="42" y="104" textAnchor="middle" {...T} fontSize={10} fill="var(--p-ink)">
          mercator
        </text>
      </g>
      <g transform="translate(118 30)" fill="none" stroke="var(--p-acc)">
        <circle cx="42" cy="42" r="42" fill="var(--p-soft)" stroke="var(--p-line)" />
        <ellipse cx="42" cy="42" rx="18" ry="42" opacity="0.6" />
        <path d="M0 42h84M6 22h72M6 62h72" opacity="0.6" />
        <text x="42" y="104" textAnchor="middle" {...T} fontSize={10} fill="var(--p-ink)" stroke="none">
          globe
        </text>
      </g>
      <g transform="translate(222 30)">
        <path d="M0 84 L18 18 H66 L84 84Z" fill="var(--p-soft)" stroke="var(--p-line)" />
        {[0.25, 0.5, 0.75].map((k) => (
          <path
            key={k}
            d={`M${18 - 18 * k * 0 + k * 0} ${18 + 66 * k} H${66 + 18 * k}`}
            stroke="var(--p-acc)"
            opacity="0.5"
            transform={`translate(${-18 * k} 0)`}
          />
        ))}
        <path d="M42 18 V84" stroke="var(--p-acc)" opacity="0.5" />
        <text x="42" y="104" textAnchor="middle" {...T} fontSize={10} fill="var(--p-ink)">
          vertical-perspective
        </text>
      </g>
    </Pic>
  );
}

/** Martin: the built-in web page: a list of sources and a map preview. */
export function PicCatalog({ sources }: { sources: string[] }) {
  return (
    <Pic>
      <rect x="8" y="8" width="304" height="164" rx="12" fill="var(--p-paper, #fff)" stroke="var(--p-line)" />
      <rect x="8" y="8" width="304" height="24" rx="12" fill="var(--p-soft)" />
      <rect x="8" y="20" width="304" height="12" fill="var(--p-soft)" />
      <rect x="70" y="14" width="180" height="12" rx="6" fill="var(--p-paper, #fff)" />
      <text x="160" y="23.5" textAnchor="middle" {...T} fontSize={8.5} fill="var(--p-mute)">
        localhost:3000
      </text>
      {sources.map((s, i) => (
        <g key={s}>
          <rect
            x="18"
            y={44 + i * 30}
            width="104"
            height="22"
            rx="6"
            fill={i === 0 ? 'var(--p-soft)' : 'var(--p-paper, #fff)'}
            stroke={i === 0 ? 'var(--p-acc)' : 'var(--p-line)'}
          />
          <text x="28" y={59 + i * 30} {...T} fontSize={10} fill="var(--p-ink)">
            {s}
          </text>
        </g>
      ))}
      <MiniMap x={132} y={44} w={170} h={118} r={8} />
    </Pic>
  );
}

/** Tile Spec: rows of features turned into columns of values. */
export function PicColumns({ columns }: { columns: string[] }) {
  return (
    <Pic>
      {columns.map((c, i) => {
        const x = 22 + i * 72;
        return (
          <g key={c}>
            <text x={x + 28} y="26" textAnchor="middle" {...T} fontSize={10} fill="var(--p-ink)">
              {c}
            </text>
            {Array.from({ length: 6 }, (_, r) => (
              <rect
                key={r}
                x={x}
                y={36 + r * 22}
                width="56"
                height="16"
                rx="4"
                fill="var(--p-acc)"
                opacity={0.25 + ((r + i) % 3) * 0.22}
              />
            ))}
          </g>
        );
      })}
    </Pic>
  );
}

/** Tile Spec / roadmaps: milestones on a line, no dates. */
export function PicMilestones({ items }: { items: string[] }) {
  const n = items.length;
  return (
    <Pic w={360} h={120}>
      <path d="M20 60 H340" stroke="var(--p-line)" strokeWidth="2" />
      {items.map((it, i) => {
        const x = 20 + ((i + 0.5) / n) * 320;
        const up = i % 2 === 0;
        return (
          <g key={it}>
            <circle
              cx={x}
              cy="60"
              r="8"
              fill={i === 0 ? 'var(--p-acc)' : 'var(--p-paper, #fff)'}
              stroke="var(--p-acc)"
              strokeWidth="2"
            />
            <text x={x} y={up ? 38 : 92} textAnchor="middle" {...T} fontSize={10.5} fill="var(--p-ink)">
              {it}
            </text>
          </g>
        );
      })}
    </Pic>
  );
}

/** A terrain profile under a sky, with the sun: terrain, sky and light in a style. */
export function PicTerrain() {
  const id = useId();
  return (
    <Pic>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--p-soft)" />
          <stop offset="1" stopColor="var(--p-paper, #fff)" />
        </linearGradient>
      </defs>
      <rect x="8" y="8" width="304" height="164" rx="14" fill={`url(#${id})`} stroke="var(--p-line)" />
      <circle cx="244" cy="50" r="16" fill="var(--p-acc)" opacity="0.8" />
      <path d="M8 150 L70 78 L104 110 L150 56 L206 120 L240 96 L312 150 V172 H8Z" fill="var(--p-acc)" opacity="0.45" />
      <path d="M150 56 L206 120 L170 172 H96Z" fill="var(--p-ink)" opacity="0.35" />
    </Pic>
  );
}

/** GL JS: the keyboard: arrow keys pan, + and − zoom, with Shift the arrows rotate and tilt. */
export function PicKeys() {
  const key = (x: number, y: number, label: string, on = false, w = 40) => (
    <g transform={`translate(${x} ${y})`}>
      <rect
        width={w}
        height="40"
        rx="9"
        fill={on ? 'var(--p-acc)' : 'var(--p-paper, #fff)'}
        stroke={on ? 'var(--p-acc)' : 'var(--p-line)'}
      />
      <text x={w / 2} y="26" textAnchor="middle" {...T} fontSize={18} fill={on ? 'var(--p-on, #fff)' : 'var(--p-ink)'}>
        {label}
      </text>
    </g>
  );
  return (
    <Pic>
      {key(90, 22, '↑', true)}
      {key(42, 70, '←')}
      {key(90, 70, '↓')}
      {key(138, 70, '→')}
      {key(214, 22, '+')}
      {key(214, 70, '−')}
      {key(42, 118, '⇧ Shift', false, 136)}
      <text x="214" y="143" {...T} fontSize={16} fill="var(--p-mute)">
        rotate, tilt
      </text>
    </Pic>
  );
}

/** GL JS: work split across threads: tiles are fetched and decoded in workers, the main thread draws. */
export function PicWorkers() {
  const lane = (y: number, label: string, blocks: [number, number][], main = false) => (
    <g transform={`translate(0 ${y})`}>
      <text x="4" y="19" {...T} fontSize={15} fill="var(--p-mute)">
        {label}
      </text>
      <rect x="84" y="4" width="226" height="18" rx="9" fill="var(--p-soft)" />
      {blocks.map(([x, w], i) => (
        <rect
          key={i}
          x={84 + x}
          y="4"
          width={w}
          height="18"
          rx="9"
          fill={main ? 'var(--p-ink)' : 'var(--p-acc)'}
          opacity={main ? 0.9 : 0.55 + (i % 3) * 0.15}
        />
      ))}
    </g>
  );
  return (
    <Pic>
      {lane(
        22,
        'main',
        [
          [0, 18],
          [42, 18],
          [84, 18],
          [126, 18],
          [168, 18],
          [208, 18],
        ],
        true,
      )}
      {lane(64, 'worker 1', [
        [6, 70],
        [96, 54],
        [170, 46],
      ])}
      {lane(100, 'worker 2', [
        [20, 46],
        [80, 80],
        [176, 40],
      ])}
      {lane(136, 'worker 3', [
        [0, 60],
        [72, 40],
        [130, 80],
      ])}
    </Pic>
  );
}

/** GL JS: a camera flight from one view to another along an arc, the framed area at the end. */
export function PicCamera() {
  return (
    <Pic>
      <MiniMap x={8} y={8} w={304} h={164} r={14} />
      <path
        d="M58 136 C 90 30, 200 20, 236 66"
        fill="none"
        stroke="var(--p-acc)"
        strokeWidth="3"
        strokeDasharray="2 8"
        strokeLinecap="round"
      />
      <circle cx="58" cy="136" r="8" fill="var(--p-acc)" stroke="var(--p-paper, #fff)" strokeWidth="3" />
      <rect
        x="206"
        y="58"
        width="84"
        height="56"
        rx="9"
        fill="none"
        stroke="var(--p-ink)"
        strokeWidth="2.5"
        strokeDasharray="7 5"
      />
      <text x="206" y="138" {...T} fontSize={16} fill="var(--p-ink)">
        fitBounds
      </text>
      <text x="76" y="162" {...T} fontSize={16} fill="var(--p-ink)">
        flyTo
      </text>
    </Pic>
  );
}

/**
 * Style Spec: Maputnik at work. The editor picks a layer (water, then roads, then buildings), its
 * colour changes in the swatch, and the map preview beside it is restyled live. A 9 s loop
 * (.ml-ped in product.css); with reduced motion it shows the restyled map, still.
 */
export function PicEditor() {
  const rows = ['water', 'roads', 'buildings'];
  return (
    <Pic className="ml-ped">
      <rect x="6" y="6" width="308" height="168" rx="12" fill="var(--p-paper, #fff)" stroke="var(--p-line)" />
      <circle cx="20" cy="19" r="3" fill="var(--p-line)" />
      <circle cx="30" cy="19" r="3" fill="var(--p-line)" />
      <circle cx="40" cy="19" r="3" fill="var(--p-line)" />
      <text x="54" y="23" {...T} fontSize={10} fill="var(--p-mute)">
        Maputnik
      </text>
      <path d="M6 32h308" stroke="var(--p-line)" />
      {/* layer list */}
      <text x="16" y="48" {...T} fontSize={9} fill="var(--p-mute)">
        LAYERS
      </text>
      {rows.map((r, i) => (
        <g key={r} transform={`translate(14 ${56 + i * 24})`}>
          <rect
            className={`ml-ped__row ml-ped__row--${i + 1}`}
            width="104"
            height="20"
            rx="6"
            fill="var(--p-soft)"
            stroke="var(--p-acc)"
          />
          <rect className={`ml-ped__chip ml-ped__chip--${i + 1}`} x="8" y="6" width="8" height="8" rx="2" />
          <text x="24" y="14" {...T} fontSize={10} fill="var(--p-ink)">
            {r}
          </text>
        </g>
      ))}
      {/* the property being edited */}
      <text x="16" y="146" {...T} fontSize={9} fill="var(--p-mute)">
        fill-color
      </text>
      <rect className="ml-ped__swatch" x="70" y="136" width="48" height="16" rx="5" />
      {/* live preview */}
      <g>
        <clipPath id="ml-ped-map">
          <rect x="130" y="40" width="174" height="124" rx="9" />
        </clipPath>
        <g clipPath="url(#ml-ped-map)">
          <rect x="130" y="40" width="174" height="124" fill="var(--p-soft)" />
          <path className="ml-ped__water" d="M130 128 C 170 110, 196 150, 236 136 S 290 112, 304 118 V 164 H 130 Z" />
          <g className="ml-ped__bldg">
            <rect x="146" y="54" width="22" height="16" rx="2" />
            <rect x="174" y="54" width="14" height="24" rx="2" />
            <rect x="232" y="50" width="26" height="18" rx="2" />
            <rect x="264" y="58" width="18" height="22" rx="2" />
            <rect x="150" y="88" width="18" height="14" rx="2" />
            <rect x="240" y="88" width="22" height="14" rx="2" />
          </g>
          <g className="ml-ped__roads" fill="none" strokeLinecap="round">
            <path d="M126 82 L 308 76" strokeWidth="6" />
            <path d="M206 36 L 214 168" strokeWidth="5" />
            <path d="M126 112 L 210 104" strokeWidth="3" />
          </g>
        </g>
        <rect x="130" y="40" width="174" height="124" rx="9" fill="none" stroke="var(--p-line)" />
      </g>
      {/* pointer */}
      <path
        className="ml-ped__cursor"
        d="M0 0 L0 13 L4 10 L7 16 L9 15 L6 9 L11 9 Z"
        fill="var(--p-ink)"
        stroke="var(--p-paper, #fff)"
        strokeWidth="1"
      />
    </Pic>
  );
}

/**
 * One style document read by both renderers: style.json on the left, an arrow to GL JS (a browser)
 * and to Native (a phone), each drawing the same little map. Used where the Highlights say "the
 * same style on the web and in native apps".
 */
export function PicSameStyle() {
  return (
    <Pic w={340} h={190}>
      <g transform="translate(14 46)">
        <rect width="92" height="98" rx="10" fill="var(--p-paper, #fff)" stroke="var(--p-line)" />
        <text x="12" y="22" {...T} fontSize={11} fill="var(--p-ink)">
          style.json
        </text>
        {[36, 50, 64, 78].map((y, i) => (
          <rect
            key={y}
            x="12"
            y={y}
            width={[60, 44, 52, 36][i]}
            height="6"
            rx="3"
            fill="var(--p-acc)"
            opacity={0.35 + i * 0.12}
          />
        ))}
      </g>
      <g fill="none" stroke="var(--p-acc)" strokeWidth="1.5" strokeLinecap="round">
        <path d="M110 84 C 140 84, 150 52, 176 52" />
        <path d="M110 106 C 140 106, 150 138, 176 138" />
        <path d="M170 47 l6 5 -6 5 M170 133 l6 5 -6 5" />
      </g>
      {/* GL JS: a browser window */}
      <g transform="translate(184 14)">
        <rect width="142" height="78" rx="8" fill="var(--p-paper, #fff)" stroke="var(--p-line)" />
        <MiniMap x={6} y={18} w={130} h={54} r={5} />
        <text x="10" y="12" {...T} fontSize={9.5} fill="var(--p-mute)">
          GL JS
        </text>
      </g>
      {/* Native: a phone */}
      <g transform="translate(184 100)">
        <rect width="142" height="78" rx="8" fill="var(--p-paper, #fff)" stroke="var(--p-line)" />
        <rect x="96" y="6" width="38" height="66" rx="7" fill="var(--p-ink)" opacity="0.25" />
        <MiniMap x={99} y={10} w={32} h={58} r={5} roads={false} />
        <text x="10" y="44" {...T} fontSize={9.5} fill="var(--p-mute)">
          Native
        </text>
      </g>
    </Pic>
  );
}
