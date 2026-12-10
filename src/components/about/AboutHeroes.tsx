import type { ReactNode } from 'react';

/*
 * Hero visuals for the About pages: neutral (the page's own greys, one accent at most) with a small
 * entrance: items rise in one after another (--i), and stay still with reduced motion.
 */

const i = (n: number) => ({ ['--i' as string]: n });

const SHEET_ICONS = {
  // a briefcase: work with MapLibre
  jobs: (
    <>
      <rect x="3" y="7" width="18" height="13" rx="2.5" />
      <path d="M8.5 7V5.5A1.5 1.5 0 0 1 10 4h4a1.5 1.5 0 0 1 1.5 1.5V7M3 12.5h18M11 12.5v2h2v-2" />
    </>
  ),
  // two people: leadership
  people: (
    <>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5" />
      <circle cx="17" cy="9" r="2.6" />
      <path d="M15.5 14.2c2.3.2 4.1 1.8 4.6 4.3" />
    </>
  ),
  // a bar chart on its axis: the financial reports
  report: <path d="M4 20h16M7 16v-4M12 16V7M17 16v-6" />,
  // a flag on its pole: a milestone ahead, the roadmap
  route: (
    <>
      <path d="M5 21V4" />
      <path d="M5 4h11l-2.5 4L16 12H5" />
    </>
  ),
  // an open book: the documentation
  docs: <path d="M12 6.5C10.2 5 7.6 4.5 4 4.5v13c3.6 0 6.2.5 8 2 1.8-1.5 4.4-2 8-2v-13c-3.6 0-6.2.5-8 2zM12 6.5v13" />,
  // a puzzle piece: plugins and tools
  plugins: (
    <path d="M9 4h3.5v2a1.75 1.75 0 1 0 3.5 0V4H20v5h-2a1.75 1.75 0 1 0 0 3.5h2V20h-5v-2a1.75 1.75 0 1 0-3.5 0v2H4v-7.5h2A1.75 1.75 0 1 0 6 9H4V4z" />
  ),
  // scales: governance
  governance: <path d="M12 4v16M7 20h10M5 7h14M5 7l-2.5 6a2.5 2.5 0 0 0 5 0zM19 7l-2.5 6a2.5 2.5 0 0 0 5 0z" />,
};

type SheetIcon = keyof typeof SHEET_ICONS;

/**
 * The hero sheet of the About pages, one component for all of them: a light grey sheet the same
 * size everywhere (440 x 360, no border), the page's icon in an accent chip, a title placeholder,
 * the page's own abstract drawing, and one caption on the sheet's bottom edge. The drawing is
 * decorative (hidden from assistive tech); the caption is real text.
 */
function HeroSheet({
  icon,
  caption,
  className = '',
  children,
}: {
  icon: SheetIcon;
  caption: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={`ml-ahero ml-sheet ${className}`}>
      <div className="ml-sheet__page">
        <div className="ml-sheet__art" aria-hidden>
          <span className="ml-sheet__icon">
            <svg
              viewBox="0 0 24 24"
              width="24"
              height="24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {SHEET_ICONS[icon]}
            </svg>
          </span>
          <span className="ml-sheet__period" />
          {children}
        </div>
        <p className="ml-sheet__cap">{caption}</p>
      </div>
    </div>
  );
}

const lines = (widths: number[], from = 0) =>
  widths.map((w, n) => <span key={`l${n}`} className="ml-sheet__line" style={{ ...i(from + n), width: `${w}%` }} />);

/** Governance: an abstract ballot, one row per body, each ticked in turn. */
export function BallotSheet({ caption }: { caption: ReactNode }) {
  return (
    <HeroSheet icon="governance" caption={caption} className="ml-ballot">
      {[72, 58, 80].map((w, n) => (
        <span key={n} className="ml-ballot__row" style={i(n)}>
          <svg className="ml-ballot__box" viewBox="0 0 20 20" width="22" height="22">
            <rect x="1" y="1" width="18" height="18" rx="5" />
            <path d="M5.5 10.5l3 3 6-7" />
          </svg>
          <span className="ml-ballot__bar" style={{ width: `${w}%` }} />
        </span>
      ))}
      {lines([88, 64], 3)}
    </HeroSheet>
  );
}

/** Roadmap: abstract project rows, each bar growing in (done, then underway, in two tones). */
export function RoadmapSheet({ caption }: { caption: ReactNode }) {
  const rows: [number, number][] = [
    [62, 18],
    [40, 34],
    [28, 46],
    [50, 22],
    [36, 30],
  ];
  return (
    <HeroSheet icon="route" caption={caption} className="ml-rsheet">
      {rows.map(([done, now], n) => (
        <span key={n} className="ml-rsheet__row" style={i(n)}>
          <span className="ml-rsheet__name" />
          <span className="ml-rsheet__bar">
            <span style={{ width: `${done}%` }} />
            <span style={{ width: `${now}%` }} />
          </span>
        </span>
      ))}
    </HeroSheet>
  );
}

/** Leadership: an abstract chart, the elected board above the team, joined by a line. */
export function OrgSheet({ board, caption }: { board: number; caption: ReactNode }) {
  const row = (n: number, from: number, kind: string) => (
    <span className={`ml-org__row ml-org__row--${kind}`}>
      {Array.from({ length: n }, (_, k) => (
        <span key={k} className="ml-org__p" style={i(from + k)} />
      ))}
    </span>
  );
  return (
    <HeroSheet icon="people" caption={caption} className="ml-org">
      <span className="ml-org__k" />
      {row(board, 0, 'board')}
      <span className="ml-org__link" style={i(board)} />
      <span className="ml-org__k" />
      {row(5, board + 1, 'team')}
      {row(5, board + 6, 'team')}
    </HeroSheet>
  );
}

/** Jobs: an abstract job posting; no real role is implied. */
export function JobSheet({ caption }: { caption: ReactNode }) {
  return (
    <HeroSheet icon="jobs" caption={caption} className="ml-jobsheet">
      <span className="ml-jobsheet__tags">
        {[30, 38, 26].map((w, n) => (
          <span key={n} style={{ ...i(n), width: `${w}%` }} />
        ))}
      </span>
      {lines([90, 76, 84, 58], 2)}
      <span className="ml-jobsheet__apply" style={i(6)} />
    </HeroSheet>
  );
}

/** Documentation: an abstract docs page, a few lines and a code block typed in. */
export function DocSheet({ caption }: { caption: ReactNode }) {
  return (
    <HeroSheet icon="docs" caption={caption} className="ml-docsheet">
      {lines([82, 94, 68], 0)}
      <span className="ml-docsheet__code" style={i(3)}>
        {[46, 70, 58, 34].map((w, n) => (
          <span key={n} style={{ ...i(n + 4), width: `${w}%` }} />
        ))}
      </span>
      {lines([88, 54], 8)}
    </HeroSheet>
  );
}

/** Plugins & tools: abstract directory cards, one plugging in with the accent. */
export function PluginSheet({ caption }: { caption: ReactNode }) {
  return (
    <HeroSheet icon="plugins" caption={caption} className="ml-plugsheet">
      <span className="ml-plugsheet__grid">
        {[0, 1, 2, 3, 4, 5].map((n) => (
          <span key={n} className="ml-plugsheet__card" style={i(n)} data-on={n === 4 || undefined}>
            <span />
            <span />
          </span>
        ))}
      </span>
    </HeroSheet>
  );
}

/** Financial reports: the latest report as a sheet, its lines and bars drawn in. */
export function LatestReport({ count }: { period?: string; count: number }) {
  return (
    <HeroSheet icon="report" caption={`${count} quarterly reports published`}>
      {lines([86, 72, 92, 60])}
      <span className="ml-sheet__bars">
        {[38, 62, 46, 80, 58].map((h, n) => (
          <span key={n} style={{ ...i(n), height: `${h}%` }} />
        ))}
      </span>
    </HeroSheet>
  );
}
