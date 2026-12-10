import type { ReactNode } from 'react';

/**
 * The opening of a detail page (a news post, a roadmap item): eyebrow, title and a meta line, in
 * the text column the page body uses. `top` sits above it at full width (for example page tabs).
 */
export function DetailHero({
  eyebrow,
  title,
  meta,
  top,
  children,
}: {
  eyebrow: ReactNode;
  title: ReactNode;
  meta?: ReactNode;
  top?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="ml-post__head" data-nav-theme="light">
      {top && <div className="ml-container ml-container--wide ml-post__top">{top}</div>}
      <div className="ml-container ml-container--text">
        <p className="ml-eyebrow">{eyebrow}</p>
        <h1 className="ml-post__title">{title}</h1>
        {meta && <div className="ml-post__meta">{meta}</div>}
        {children}
      </div>
    </header>
  );
}
