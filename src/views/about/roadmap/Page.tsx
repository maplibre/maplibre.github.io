import { SectionBar } from '@/components/site/SectionNav';
import type { PageMetadata as Metadata } from '@/lib/seo';
import { Section, Card } from '@/components/ui';
import { PageHero } from '@/components/site/PageHero';
import { RoadmapSheet } from '@/components/about/AboutHeroes';
import { RoadmapTabs } from '@/components/content/RoadmapTabs';
import { roadmap, STATUS_ORDER } from '@/content/site';
import { ArrowRight } from '@/components/site/Icons';

export const metadata: Metadata = {
  title: 'Roadmap',
  description: 'What MapLibre projects are working on, considering and have released.',
};

export default function RoadmapPage() {
  const totals = STATUS_ORDER.map((s) => [s, roadmap.projects.reduce((n, p) => n + (p.counts[s] ?? 0), 0)] as const);
  const sum = totals.reduce((n, [, v]) => n + v, 0) || 1;
  return (
    <>
      <SectionBar section="about" tone="light" />
      <PageHero
        theme="light"
        eyebrow="Roadmap"
        title="Where MapLibre is heading."
        lead={roadmap.intro}
        visual={
          <RoadmapSheet
            caption={
              <>
                {roadmap.projects.length} projects · {totals.reduce((n, [, v]) => n + v, 0)} items,{' '}
                {totals.find(([s]) => s === 'In Progress')?.[1] ?? 0} in progress
              </>
            }
          />
        }
      />
      <Section flushTop width="none">
        <div className="ml-container ml-container--wide">
          <RoadmapTabs />
          <div className="ml-rm-total" aria-label="All roadmap items by status">
            <div className="ml-rm-bar">
              {totals.map(([s, v]) => (
                <span
                  key={s}
                  className={`ml-rm-bar__seg ml-status--${s.toLowerCase().replace(/\s+/g, '-')}`}
                  style={{ flexGrow: v }}
                  title={`${s}: ${v}`}
                />
              ))}
            </div>
            <ul className="ml-rm-legend">
              {totals.map(([s, v]) => (
                <li key={s}>
                  <span className={`ml-rm-dot ml-status--${s.toLowerCase().replace(/\s+/g, '-')}`} /> {v} {s}
                  <span className="ml-muted"> · {Math.round((v / sum) * 100)}%</span>
                </li>
              ))}
            </ul>
          </div>
          <ul className="ml-rm-projects">
            {roadmap.projects.map((p) => (
              <li key={p.slug}>
                <Card href={`/about/roadmap/${p.slug}/`} className="ml-rm-project">
                  <span className="ml-h3">{p.name}</span>
                  <span className="ml-muted">{p.summary}</span>
                  <ul className="ml-rm-counts">
                    {STATUS_ORDER.map((s) => (
                      <li key={s}>
                        <strong>{p.counts[s] ?? 0}</strong>
                        <span>{s}</span>
                      </li>
                    ))}
                  </ul>
                  <span className="ml-link-arrow">
                    View roadmap <ArrowRight size={14} />
                  </span>
                </Card>
              </li>
            ))}
          </ul>
        </div>
      </Section>
    </>
  );
}
