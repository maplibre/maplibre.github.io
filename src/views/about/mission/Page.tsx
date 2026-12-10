import { SectionBar } from '@/components/site/SectionNav';
import type { PageMetadata as Metadata } from '@/lib/seo';
import Link from '@/components/ui/Link';
import { AboutNext } from '@/components/about/AboutNext';
import { ArrowLink, Section, SectionHeader } from '@/components/ui';
import { ScrollStatement } from '@/components/site/ScrollStatement';
import { links } from '@/content/links';
import { milestones } from '@/content/about';

export const metadata: Metadata = {
  title: 'Mission',
  description: 'Why MapLibre exists: free access to the best mapping tools, built and governed by its community.',
};

export default function MissionPage() {
  return (
    <>
      <SectionBar section="about" tone="dark" />
      <ScrollStatement
        id="mission-title"
        eyebrow="Mission"
        statement="*Everyone deserves *access to the *best *mapping *tools. Free and open-source, built in the open by a global community, and owned by *no *single *company."
      />
      <Section id="vision" theme="light" width="wide">
        <div className="ml-vision">
          <SectionHeader
            eyebrow="Vision"
            title="Free access to the tools for the best maps."
            lead="Our vision is that everyone has free access to mapping tools to build the best maps, with a focus on performance, advanced cartographic features and developer ease of use."
          />
          <div className="ml-vision__grid">
            <div>
              <h3 className="ml-h4">What we build</h3>
              <p className="ml-muted">
                Free and open-source libraries and tools for mapping that let others build applications and services, around a
                friendly, innovative community of independent projects.
              </p>
            </div>
            <div>
              <h3 className="ml-h4">What we leave to you</h3>
              <p className="ml-muted">
                End-user applications, map design, map hosting and data distribution: we empower users to do these, rather than
                making them part of the MapLibre projects.
              </p>
            </div>
            <div>
              <h3 className="ml-h4">Where we began</h3>
              <p className="ml-muted">
                A community fork of the last open-source release of Mapbox GL JS in December 2020, after Mapbox moved to a non-OSS
                licence. Today: GL JS, Native, the Style and Tile Specifications, Martin and many integrations.
              </p>
            </div>
            <div>
              <h3 className="ml-h4">How we are run</h3>
              <p className="ml-muted">
                The MapLibre Charter defines the Voting Members, the Governing Board and the Technical Steering Committee. No
                company can hold more than one Board seat or more than a tenth of the Voting Members, and the Steering Committee
                is open to everyone.
              </p>
            </div>
          </div>
          <div className="ml-vision__links">
            <ArrowLink href={links.charter}>Read the MapLibre Charter</ArrowLink>
            <ArrowLink href={links.strategy2023}>MapLibre Strategy 2023</ArrowLink>
          </div>
        </div>
      </Section>

      <Section id="milestones" theme="paper" width="wide">
        <SectionHeader eyebrow="Milestones" title="Built in the open since 2020." />
        <ol className="ml-timeline">
          {milestones.map((m) => (
            <li key={m.title}>
              <time className="ml-timeline__date">{m.date}</time>
              <div>
                <h3 className="ml-timeline__t">{'href' in m ? <Link href={m.href}>{m.title}</Link> : m.title}</h3>
                <p className="ml-muted">{m.body}</p>
              </div>
            </li>
          ))}
        </ol>
      </Section>
      <AboutNext pages={['Leadership', 'Governance']} theme="light" />
    </>
  );
}
