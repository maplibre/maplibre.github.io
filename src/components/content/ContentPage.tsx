import type { ReactNode } from 'react';
import { Section } from '@/components/ui';
import { PageHero } from '@/components/site/PageHero';
import { Prose } from './Prose';
import type { Crumb } from '@/components/ui/Breadcrumbs';

/** Shared template for imported editorial pages (jobs, reports, brand assets, policies). */
export function ContentPage({
  eyebrow,
  title,
  lead,
  html,
  children,
  aside,
  visual,
  crumbs,
  compact = true,
}: {
  eyebrow: string;
  title: string;
  lead?: string;
  html: string;
  children?: ReactNode;
  aside?: ReactNode;
  visual?: ReactNode;
  crumbs?: Crumb[];
  /** A shorter hero (the default for imported pages); false gives the full hero with its visual. */
  compact?: boolean;
}) {
  return (
    <>
      <PageHero eyebrow={eyebrow} title={title} lead={lead} compact={compact} visual={visual} crumbs={crumbs} theme="light">
        {children}
      </PageHero>
      <Section flushTop width="none">
        <div className={`ml-container ${aside ? 'ml-content-layout' : 'ml-container--text'}`}>
          <Prose html={html} />
          {aside && <aside className="ml-content-aside">{aside}</aside>}
        </div>
      </Section>
    </>
  );
}
