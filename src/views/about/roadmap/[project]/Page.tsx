import { SectionBar } from '@/components/site/SectionNav';
import type { PageMetadata as Metadata } from '@/lib/seo';
import { Section } from '@/components/ui';
import Link from '@/components/ui/Link';
import { notFound } from '@/lib/navigation';
import { PageHero } from '@/components/site/PageHero';
import { RoadmapBars } from '@/components/heroes/StaticHeroes';
import { RoadmapTabs, StatusTag } from '@/components/content/RoadmapTabs';
import { roadmap, roadmapItem, roadmapProject, roadmapSummary, STATUS_ORDER } from '@/content/site';

export function generateStaticParams() {
  return roadmap.projects.map((p) => ({ project: p.slug }));
}
export function generateMetadata({ params }: { params: { project: string } }): Metadata {
  const { project } = params;
  const p = roadmapProject(project);
  return p ? { title: `${p.name} roadmap`, description: p.intro } : {};
}

export default function RoadmapProjectPage({ params }: { params: { project: string } }) {
  const { project } = params;
  const p = roadmapProject(project);
  if (!p) notFound();
  const sections = [...p.sections].sort((a, b) => STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status));
  return (
    <>
      <SectionBar section="about" tone="light" />
      <PageHero theme="light" eyebrow="Roadmap" title={p.name} lead={p.intro} compact visual={<RoadmapBars projects={[p]} />} />
      <Section flushTop width="none">
        <div className="ml-container ml-container--wide">
          <RoadmapTabs active={p.slug} />
          {sections.map((s) => (
            <div key={s.status} className="ml-rm-section">
              <h2 className="ml-rm-section__title">
                <StatusTag status={s.status} /> <span className="ml-muted ml-small">{s.items.length}</span>
              </h2>
              <ul className="ml-rm-cards">
                {s.items.map((it) => (
                  <li key={it.slug}>
                    <Link href={`/about/roadmap/${p.slug}/${it.slug}/`} className="ml-rm-card">
                      <span className="ml-rm-card__img">{it.image && <img src={it.image} alt="" loading="lazy" />}</span>
                      <span className="ml-rm-card__body">
                        <span className="ml-rm-card__title">{it.title}</span>
                        {roadmapSummary(p.slug, it.slug) && (
                          <span className="ml-rm-card__summary">{roadmapSummary(p.slug, it.slug)}</span>
                        )}
                        {s.status === 'Released' && roadmapItem(p.slug, it.slug)?.released && (
                          <span className="ml-rm-card__meta">Released {roadmapItem(p.slug, it.slug)!.released}</span>
                        )}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>
    </>
  );
}
