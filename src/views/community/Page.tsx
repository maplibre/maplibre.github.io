import { SectionBar } from '@/components/site/SectionNav';
import type { PageMetadata as Metadata } from '@/lib/seo';
import { Footnotes } from '@/components/footnotes';
import { OverviewHero } from '@/components/site/OverviewHero';
import { FaceMosaic } from '@/components/community/FaceMosaic';
import { SectionCards } from '@/components/site/SectionCards';
import { ArrowLink, ButtonLink, ButtonRow, LinkRows, Section, SectionHeader, SmartLink, StatStrip, Tag } from '@/components/ui';
import { socials } from '@/content/community';
import { formatDate, posts, sitePages } from '@/content/site';
import { links, newsCategoryHref, newsPostHref } from '@/content/links';

export const metadata: Metadata = {
  title: 'Community',
  description: 'Sponsor, contribute or participate: MapLibre is built in public by people around the world.',
};

export default function CommunityPage() {
  const members = sitePages.communityMembers;
  const newsletters = posts.filter((p) => p.categories.some((c) => c.slug === 'newsletter'));
  const latest = newsletters[0];
  const recent = posts.filter((p) => p !== latest).slice(0, 4);
  return (
    <>
      <SectionBar section="community" tone="dark" />
      <OverviewHero
        eyebrow="Community"
        title="Maps made by everyone."
        lead="MapLibre is built in public by contributors, maintainers and organizations around the world. You are welcome here."
        actions={
          <>
            <ButtonLink href="/community/contribute/" arrow>
              Start contributing
            </ButtonLink>
            <ButtonLink href={links.slack} variant="glass" arrow>
              Join Slack
            </ButtonLink>
          </>
        }
        stage={<FaceMosaic members={members} columns={12} perColumn={5} />}
        stageLabel={`Avatars of ${members.length} MapLibre community members`}
      />

      <Section id="ways" width="wide">
        <SectionHeader eyebrow="Get involved" title="Four ways in." />
        <SectionCards
          group="Community"
          layout="pairs"
          body={{
            Contribute: `Code, docs, triage and design, plus a map of ${members.length} community members around the world.`,
          }}
          extra={[
            {
              href: newsCategoryHref('newsletter'),
              label: 'Newsletter',
              title: 'News from the project, monthly.',
              body: `${newsletters.length} editions so far, published in the first week of every month.`,
              cta: 'Read the newsletter',
              icon: 'news',
            },
          ]}
        />
      </Section>

      <Section id="numbers" theme="paper" width="wide">
        <SectionHeader eyebrow="In numbers" title="A community that keeps growing." />
        <StatStrip
          theme="light"
          label="The MapLibre community"
          items={[
            { k: String(members.length), l: 'Contributors on the community map', href: '/community/contribute/#map' },
            { k: '12', l: 'Open steering committee meetings a year', href: '/community/participate/' },
            { k: String(newsletters.length), l: 'Newsletter editions so far', href: newsCategoryHref('newsletter') },
            { k: String(posts.length), l: 'Posts in the newsroom', href: links.news },
          ]}
        />
      </Section>

      <Section id="loop">
        <SectionHeader
          eyebrow="Stay in the loop"
          title="What’s happening."
          lead="A monthly newsletter, announcements from the Board and stories from the community."
        />
        <div className="ml-loop">
          {latest && (
            <article className="ml-loop__lead">
              <p className="ml-eyebrow">Newsletter · {formatDate(latest.date, 'long')}</p>
              <h3 className="ml-loop__title">{latest.title}</h3>
              <p className="ml-loop__summary">{latest.summary}</p>
              <ButtonRow>
                <ButtonLink href={newsPostHref(latest.slug)} arrow>
                  Read this edition
                </ButtonLink>
                <ButtonLink href={newsCategoryHref('newsletter')} variant="glass">
                  All newsletters
                </ButtonLink>
              </ButtonRow>
            </article>
          )}
          <div>
            <LinkRows
              stacked
              items={recent.map((n) => ({
                href: newsPostHref(n.slug),
                title: n.title,
                body: formatDate(n.date),
                meta: <Tag>{n.categories[0]?.name ?? 'News'}</Tag>,
                key: n.slug,
              }))}
            />
            <p className="ml-block-after">
              <ArrowLink href={links.news}>All news</ArrowLink>
            </p>
            <p className="ml-loop__follow ml-small ml-muted">
              Follow MapLibre on{' '}
              {socials.map((s, i) => (
                <span key={s.name}>
                  {i > 0 && (i === socials.length - 1 ? ' and ' : ', ')}
                  <SmartLink href={s.href}>{s.name}</SmartLink>
                </span>
              ))}
              .
            </p>
          </div>
        </div>
      </Section>
      <Footnotes keys={['map-data']} />
    </>
  );
}
