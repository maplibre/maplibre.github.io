import { Fragment, type CSSProperties, type ReactNode } from 'react';
import { ScrollCue } from '@/components/ui';
import { Breadcrumbs, type Crumb } from '@/components/ui/Breadcrumbs';

/**
 * Full-screen statement hero: the section pins while its words light up one by one as you scroll
 * (CSS scroll-driven keyframes on a named view timeline — no JavaScript). Words marked with `*` take
 * the accent colour. Without scroll-timeline support, or with reduced motion, the statement simply
 * shows in full. Used by Mission and Sponsors.
 */
export function ScrollStatement({
  id,
  eyebrow,
  statement,
  accent,
  children,
  crumbs,
}: {
  id: string;
  eyebrow: string;
  /** Words separated by spaces; prefix a word with `*` to colour it. */
  statement: string;
  /** Accent for the starred words and the eyebrow (defaults to MapLibre sky). */
  accent?: string;
  /** Actions shown under the statement (they light up with its last words). */
  children?: ReactNode;
  /** Parent sections and this page, shown in place of the eyebrow. */
  crumbs?: Crumb[];
}) {
  const words = statement.split(' ');
  const n = words.length;
  return (
    <section
      className="ml-manifesto"
      data-scene
      data-theme="dark"
      data-nav-theme="dark"
      aria-labelledby={id}
      style={accent ? ({ ['--manifesto-accent' as string]: accent } as CSSProperties) : undefined}
    >
      <div className="ml-manifesto__sticky">
        <div className="ml-manifesto__grid" aria-hidden />
        <div className="ml-manifesto__inner ml-container ml-container--wide">
          {crumbs ? (
            <Breadcrumbs trail={crumbs} className="ml-manifesto__eyebrow" />
          ) : (
            <p className="ml-eyebrow ml-manifesto__eyebrow">{eyebrow}</p>
          )}
          <h1 id={id} className="ml-manifesto__text">
            {words.map((w, i) => {
              const star = w.startsWith('*');
              const a = (i / n) * 80;
              return (
                <Fragment key={i}>
                  <span
                    className={star ? 'ml-manifesto__w ml-manifesto__w--accent' : 'ml-manifesto__w'}
                    style={{ ['--a' as string]: `${a.toFixed(1)}%`, ['--b' as string]: `${(a + 10).toFixed(1)}%` }}
                  >
                    {star ? w.slice(1) : w}
                  </span>{' '}
                </Fragment>
              );
            })}
          </h1>
          {children && <div className="ml-manifesto__actions">{children}</div>}
        </div>
        <ScrollCue label="Scroll" className="ml-manifesto__cue" />
      </div>
    </section>
  );
}
