import { SectionBar } from '@/components/site/SectionNav';
import type { PageMetadata as Metadata } from '@/lib/seo';
import { DetailHero } from '@/components/site/DetailHero';
import { Section } from '@/components/ui';
import { notFound } from '@/lib/navigation';
import { RoadmapTabs, StatusTag } from '@/components/content/RoadmapTabs';
import { Prose } from '@/components/content/Prose';
import { roadmap, roadmapItem, roadmapProject } from '@/content/site';

export function generateStaticParams() {
  return Object.values(roadmap.items)
    .filter((i) => i.project && i.slug)
    .map((i) => ({ project: i.project, item: i.slug }));
}
export function generateMetadata({ params }: { params: { project: string; item: string } }): Metadata {
  const { project, item } = params;
  const it = roadmapItem(project, item);
  return it ? { title: `${it.title} · Roadmap` } : {};
}

export default function RoadmapItemPage({ params }: { params: { project: string; item: string } }) {
  const { project, item } = params;
  const it = roadmapItem(project, item);
  const proj = roadmapProject(project);
  if (!it || !proj) notFound();
  return (
    <>
      <SectionBar section="about" tone="light" />
      <DetailHero
        top={<RoadmapTabs active={project} />}
        eyebrow={`Roadmap · ${proj.name}`}
        title={it.title}
        meta={
          <>
            {it.status && <StatusTag status={it.status} />}
            {it.released && <span>Released {it.released}</span>}
          </>
        }
      />
      <Section flushTop width="none">
        <div className="ml-container ml-container--text">
          {it.image && (
            <figure className="ml-rm-item-figure">
              <img src={it.image} alt={it.title} />
            </figure>
          )}
          <Prose html={it.html} />
        </div>
      </Section>
    </>
  );
}
