import { SectionBar } from '@/components/site/SectionNav';
import { SnapPage } from '@/components/site/SnapPage';
import { HeroEndScript } from '@/components/site/HeroEndScript';
import type { PageMetadata as Metadata } from '@/lib/seo';
import { Footnotes } from '@/components/footnotes';
import { PageHero } from '@/components/site/PageHero';
import { IconCards } from '@/components/site/SectionCards';
import { ContribGrid } from '@/components/community/ContribGrid';
import { RepoContributors } from '@/components/sections/Community';
import { ArrowLink, Section, SectionHeader, ButtonLink, Reasons, Steps } from '@/components/ui';
import { CommunityMap } from '@/components/content/CommunityMap';
import { contributeReasons, contributeWays, firstContribution, inKind } from '@/content/community';
import { FinalCta } from '@/components/sections/FinalCta';
import { sitePages } from '@/content/site';
import { links } from '@/content/links';

export const metadata: Metadata = {
  title: 'Contribute',
  description: 'Code, documentation, triage, design and sponsorship: every way to help MapLibre.',
};

export default function ContributePage() {
  return (
    <>
      <SectionBar section="community" tone="light" />
      <PageHero
        theme="light"
        eyebrow="Contribute"
        title="Every kind of help counts."
        lead="Code is only one way in. Documentation, triage, design, translations and sponsorship all keep MapLibre healthy, and sustained contributions are recognized."
        visual={<ContribGrid />}
      >
        <div className="ml-btn-row">
          <ButtonLink href={links.goodFirstIssues}>Find a good first issue</ButtonLink>
          <ButtonLink href={links.jobs} variant="ghost">
            Jobs and recognition
          </ButtonLink>
        </div>
      </PageHero>

      <Section id="why" width="wide" labelledBy="why-title" className="ml-snap-join">
        {/* first in the section: the hero above has its final size, this section not yet painted */}
        <HeroEndScript />
        <SectionHeader
          beside
          id="why-title"
          eyebrow="Why contribute"
          title="Make the maps you use better."
          lead="MapLibre is built by the people who use it. Every fix, page of docs and review makes it better for everyone, you included."
        />
        <Reasons items={contributeReasons} />
      </Section>

      <Section id="ways" theme="paper" width="wide" labelledBy="ways-title" className="ml-fill-stack">
        <SectionHeader
          id="ways-title"
          eyebrow="Ways to help"
          title="Four ways to help."
          lead="Fix a bug or build a feature, improve the docs, review and triage, or help shape the roadmap. Issues labelled “good first issue” are a good place to start."
        />
        <IconCards
          layout="pairs"
          size="lg"
          label="Ways to contribute"
          items={contributeWays.map((w, i) => ({
            href: w.href,
            label: (['Code', 'Docs', 'Triage', 'Roadmap'] as const)[i],
            title: w.title,
            body: w.body,
            cta: w.cta,
            icon: (['code', 'book', 'chat', 'route'] as const)[i],
          }))}
        />
      </Section>

      <Section id="first" width="wide" labelledBy="first-title">
        <SectionHeader
          id="first-title"
          eyebrow="Your first contribution"
          title="From issue to merged, in four steps."
          lead="Most first contributions are small: a bug fix, a clearer example or a missing test. Here is how they get in."
        />
        <Steps items={firstContribution} label="Your first contribution" />
      </Section>

      {/* Work and resources instead of code, laid out like the Advisory Council on Sponsors */}
      <Section id="in-kind" theme="paper" width="wide" labelledBy="in-kind-title">
        <SectionHeader
          id="in-kind-title"
          eyebrow="Contribute in kind"
          title="Not every contribution is code."
          lead="Give time, skills or resources. Tell us what you can offer."
          action={<ArrowLink href={links.teamEmail}>team@maplibre.org</ArrowLink>}
        />
        <Reasons items={inKind} />
      </Section>

      <Section id="map" theme="dark" width="wide">
        <SectionHeader
          eyebrow="Contributor map"
          title="Contributors worldwide."
          lead={
            <>
              {sitePages.communityMembers.length} community members (contributors, alumni and board members) who chose to appear
              on the map. Hover a face to see who it is; click to open their GitHub profile.{' '}
              <ArrowLink href={links.communityMembers}>Add yourself</ArrowLink>
            </>
          }
        />
        <div className="ml-community-page-map">
          <CommunityMap members={sitePages.communityMembers} />
        </div>
      </Section>

      <Section theme="paper" width="wide">
        <SectionHeader
          eyebrow="Contributors"
          title="The people who make MapLibre."
          lead="Pick a project to see its contributors on GitHub, most active first."
        />
        <RepoContributors count={100} />
      </Section>
      <FinalCta
        id="next-title"
        title="Ready to make your first contribution?"
        lead="Pick a good first issue, or say hello on Slack and ask where help is needed."
        primary={{ href: links.goodFirstIssues, label: 'Find a good first issue' }}
        secondary={{ href: links.slack, label: 'Join Slack' }}
        tertiary={{ href: '/sponsors/', label: 'Or sponsor' }}
      />
      <Footnotes keys={['map-data']} />
      <SnapPage />
    </>
  );
}
