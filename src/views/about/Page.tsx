import { SectionBar } from '@/components/site/SectionNav';
import type { PageMetadata as Metadata } from '@/lib/seo';
import { Footnotes } from '@/components/footnotes';
import { OverviewHero } from '@/components/site/OverviewHero';
import { SettleOn } from '@/components/site/SettleOn';
import { LatestNews } from '@/components/sections/Community';
import { JourneyRoute } from '@/components/heroes/JourneyRoute';
import { IconCards, SectionCards } from '@/components/site/SectionCards';
import { ButtonLink, Section, SectionHeader, StatStrip } from '@/components/ui';
import { links } from '@/content/links';
import { latestPosts, people, sitePages } from '@/content/site';
import { projects } from '@/content/projects';
import { brandResources, transparency } from '@/content/about';

export const metadata: Metadata = {
  title: 'About',
  description: 'The MapLibre Organization: mission, leadership, governance and transparency.',
};

export default function AboutPage() {
  return (
    <>
      <SectionBar section="about" tone="dark" />
      <OverviewHero
        eyebrow="About MapLibre"
        title="Built in the open, since 2020."
        lead="The MapLibre Organization develops free and open-source mapping libraries and tools so others can build applications and services."
        actions={
          <>
            <ButtonLink href="/about/mission/" arrow>
              Our mission
            </ButtonLink>
            <ButtonLink href="/about/leadership/" variant="glass">
              Meet the people
            </ButtonLink>
          </>
        }
        stage={<JourneyRoute />}
      />

      {/* One window tall (Section fill); a scroll down out of the hero settles here (SettleOn) */}
      <Section id="who" width="wide" fill>
        <SectionHeader eyebrow="In this section" title="Who we are and how we work." />
        <SectionCards group="About" tone="light" />
      </Section>

      {/* the home page's news section, on Paper to keep the page's rhythm */}
      <LatestNews latest={latestPosts(8)} theme="paper" />

      <Section id="transparency" width="wide">
        <SectionHeader
          eyebrow="Transparency"
          title="Open books, open process."
          lead="How MapLibre spends its money and recognizes its contributors is public."
        />
        <IconCards items={transparency} label="Transparency" />
        {/* MapLibre at a glance: the figures behind the open books, under the transparency cards */}
        <div className="ml-glance ml-glance--after">
          <StatStrip
            theme="light"
            label="MapLibre at a glance"
            items={[
              { k: '2020', l: 'Founded as a community fork', href: '/about/mission/' },
              { k: String(projects.length), l: 'Official open-source products', href: '/products/' },
              { k: String(people.board.length), l: 'Elected Governing Board members', href: '/about/leadership/' },
              { k: String(people.team.length), l: 'Team members', href: '/about/leadership/' },
              {
                k: String(sitePages.sponsors.gold.length + sitePages.sponsors.silver.length),
                l: 'Sponsorship Program members',
                href: '/sponsors/',
              },
              {
                k: String((sitePages.reports.html.match(/<h4/g) ?? []).length),
                l: 'Financial reports published',
                href: links.reports,
              },
            ]}
          />
        </div>
      </Section>

      <Section id="brand" theme="paper" width="wide">
        <SectionHeader
          eyebrow="Brand and design"
          title="Show MapLibre the right way."
          lead="The official logos and colours, and the guidelines this site is built with."
        />
        <IconCards items={brandResources} label="Brand and design" />
      </Section>
      <Footnotes keys={['map-data']} />
      <SettleOn id="who" />
    </>
  );
}
