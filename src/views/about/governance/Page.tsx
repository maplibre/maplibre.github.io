import { SectionBar } from '@/components/site/SectionNav';
import type { PageMetadata as Metadata } from '@/lib/seo';
import { AboutNext } from '@/components/about/AboutNext';
import { Section, SectionHeader, ButtonLink, Card } from '@/components/ui';
import { PageHero } from '@/components/site/PageHero';
import { BallotSheet } from '@/components/about/AboutHeroes';
import { ArrowRight } from '@/components/site/Icons';
import { links } from '@/content/links';
import { governanceBodies, governanceLinks } from '@/content/about';

export const metadata: Metadata = {
  title: 'Governance',
  description: 'How MapLibre is governed: Voting Members, the Governing Board and the Technical Steering Committee.',
};

export default function GovernancePage() {
  return (
    <>
      <SectionBar section="about" tone="light" />
      <PageHero
        theme="light"
        eyebrow="Governance"
        title="Community-governed, in the open."
        lead="MapLibre has three governance bodies that support and represent the wider community, all defined by the MapLibre Charter. No single company can control any of them."
        visual={<BallotSheet caption={<>Three bodies, one Charter · no single company in control</>} />}
      >
        <div className="ml-btn-row">
          <ButtonLink href={links.charter} variant="ghost">
            Read the Charter
          </ButtonLink>
        </div>
      </PageHero>
      <Section theme="light" width="wide" flushTop>
        <ol className="ml-gov-bodies">
          {governanceBodies.map((g, i) => (
            <li key={g.title}>
              <div className="ml-gov-bodies__main">
                <span className="ml-gov-bodies__n" aria-hidden>
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h2 className="ml-h3">{g.title}</h2>
                <p className="ml-muted">{g.body}</p>
              </div>
              <ul className="ml-gov-bodies__facts">
                {g.facts.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="take-part" theme="paper" width="wide" fill>
        <SectionHeader eyebrow="Take part" title="Follow and join the process." />
        <div className="ml-gov-links">
          {governanceLinks.map((g) => (
            <Card key={g.title} href={g.href} className="ml-gov-link">
              <span className="ml-gov-link__k">{g.title}</span>
              <span className="ml-muted ml-small">{g.body}</span>
              <ArrowRight size={16} />
            </Card>
          ))}
        </div>
        <p className="ml-small ml-muted ml-gov-note">
          Summary of the Charter approved by the Voting Members on 2022-08-25. The Charter itself is authoritative.
        </p>
      </Section>
      <AboutNext pages={['Leadership', 'Mission']} theme="light" />
    </>
  );
}
