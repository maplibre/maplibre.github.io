import { SectionBar } from '@/components/site/SectionNav';
import type { PageMetadata as Metadata } from '@/lib/seo';
import { AboutNext } from '@/components/about/AboutNext';
import { PeopleGrid } from '@/components/content/PeopleGrid';
import { Section, ButtonLink } from '@/components/ui';
import { PageHero } from '@/components/site/PageHero';
import { OrgSheet } from '@/components/about/AboutHeroes';
import { people } from '@/content/site';

export const metadata: Metadata = {
  title: 'Leadership',
  description: 'The MapLibre Governing Board and team.',
};

export default function LeadershipPage() {
  return (
    <>
      <SectionBar section="about" tone="light" />
      <PageHero
        theme="light"
        eyebrow="Leadership"
        title="The people who steer MapLibre."
        lead="MapLibre is led by the community it serves. Each year the Voting Members elect a Governing Board of five, no more than one from any company, to set the direction and look after the finances; a small core team maintains the projects and keeps the organization running."
        visual={
          <OrgSheet
            board={people.board.length}
            caption={
              <>
                {people.board.length} on the Governing Board · {people.team.length} on the team
              </>
            }
          />
        }
      >
        <div className="ml-btn-row">
          <ButtonLink href="/about/governance/" variant="ghost">
            How governance works
          </ButtonLink>
        </div>
      </PageHero>
      <Section theme="light" width="wide" flushTop>
        <h2 className="ml-leaders__group">Governing Board</h2>
        <PeopleGrid
          people={people.board.map((b) => ({ ...b, position: b.position || people.profiles[b.slug]?.position || '' }))}
          fallbackRole="Governing Board"
        />
        <h2 className="ml-leaders__group">Team</h2>
        <PeopleGrid people={people.team} fallbackRole="MapLibre team" />
        <p className="ml-small ml-muted ml-leaders__note">Shown in a random order.</p>
      </Section>
      <AboutNext pages={['Governance', 'Mission']} theme="paper" />
    </>
  );
}
