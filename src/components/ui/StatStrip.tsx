import { SmartLink } from './SmartLink';
import { CountUp } from './CountUp';
import type { ReactNode } from 'react';

interface Stat {
  /** The big value. */
  k: string;
  /** The label under it. */
  l: string;
  /** Optional trailing element after the label (e.g. a footnote ref). */
  note?: ReactNode;
  href?: string;
}

/** A row of large figures with small labels, separated by hairlines. The figures count up the first time they come into view. */
export function StatStrip({ items, theme = 'dark', label }: { items: Stat[]; theme?: 'dark' | 'light'; label?: string }) {
  return (
    <ul className={`ml-stat-strip ml-stat-strip--${theme}`} aria-label={label} style={{ ['--n' as string]: items.length }}>
      {items.map((it) => {
        const body = (
          <>
            <span className="ml-stat-strip__k">
              <CountUp value={it.k} />
            </span>
            <span className="ml-stat-strip__l">{it.l}</span>
          </>
        );
        return (
          <li key={it.l}>
            {it.href ? (
              <SmartLink href={it.href} className="ml-stat-strip__item">
                {body}
              </SmartLink>
            ) : (
              <span className="ml-stat-strip__item">{body}</span>
            )}
            {/* Outside the item link, so a footnote link is never nested in another link. It is laid over
                the item with hidden copies of the figure and label, so the mark lands right after the
                figure whatever the label's width. */}
            {it.note && (
              <span className="ml-stat-strip__item ml-stat-strip__note">
                <span className="ml-stat-strip__k">
                  <span className="ml-stat-strip__ghost" aria-hidden>
                    {it.k}
                  </span>
                  {it.note}
                </span>
                <span className="ml-stat-strip__l ml-stat-strip__ghost" aria-hidden>
                  {it.l}
                </span>
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
