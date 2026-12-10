import type { ReactNode } from 'react';

/**
 * Hero for section overview pages (Products, Developers, Community, About): a centred statement —
 * eyebrow, headline, one line and two actions — over a wide stage holding the section's own live
 * visual. The stage grows into place as it scrolls into view (CSS scroll-driven; static otherwise).
 */
export function OverviewHero({
  eyebrow,
  title,
  lead,
  actions,
  stage,
  stageLabel,
}: {
  eyebrow: string;
  title: ReactNode;
  lead: ReactNode;
  actions?: ReactNode;
  stage: ReactNode;
  /** Short description of the stage for assistive tech, when the visual itself has no label. */
  stageLabel?: string;
}) {
  return (
    <section className="ml-ohero" data-theme="dark" data-nav-theme="dark">
      <div className="ml-container ml-ohero__copy">
        <p className="ml-eyebrow">{eyebrow}</p>
        <h1 className="ml-ohero__title">{title}</h1>
        <p className="ml-ohero__lead">{lead}</p>
        {actions && <div className="ml-ohero__actions">{actions}</div>}
      </div>
      <div className="ml-container ml-container--wide">
        <div className="ml-ohero__stage" role={stageLabel ? 'img' : undefined} aria-label={stageLabel}>
          {stage}
        </div>
      </div>
    </section>
  );
}
