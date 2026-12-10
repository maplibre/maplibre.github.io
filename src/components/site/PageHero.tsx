'use client';

import type { ReactNode } from 'react';
import { Breadcrumbs, type Crumb } from '@/components/ui/Breadcrumbs';

interface Props {
  eyebrow: string;
  title: ReactNode;
  lead?: ReactNode;
  children?: ReactNode;
  /** A page-specific illustration or live demo shown beside the copy (see components/heroes). */
  visual?: ReactNode;
  theme?: 'dark' | 'light';
  /** A shorter hero for content pages: it sits close to the content it introduces. */
  compact?: boolean;
  /** Parent sections and this page, shown in place of the eyebrow. */
  crumbs?: Crumb[];
}

/**
 * Standard opening of inner pages. Each page passes its own `visual`, so every hero is specific to
 * its page; the visual drifts on scroll (parallax) and the copy lifts away as the page scrolls.
 */
export function PageHero({ eyebrow, title, lead, children, visual, theme = 'dark', compact, crumbs }: Props) {
  return (
    <section
      className={`ml-page-hero ${visual ? 'ml-page-hero--split' : ''}`}
      data-theme={theme}
      data-nav-theme={theme}
      data-compact={compact || undefined}
    >
      <div className="ml-container ml-container--wide ml-page-hero__grid">
        <div className="ml-page-hero__inner ml-fx-exit">
          {crumbs ? <Breadcrumbs trail={crumbs} /> : <p className="ml-eyebrow">{eyebrow}</p>}
          <h1 className="ml-page-hero__title">{title}</h1>
          {lead && <p className="ml-lead">{lead}</p>}
          {children}
        </div>
        {visual && <div className="ml-page-hero__visual ml-fx-rise">{visual}</div>}
      </div>
    </section>
  );
}
