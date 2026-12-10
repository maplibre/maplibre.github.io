import { SectionBar } from '@/components/site/SectionNav';
import { SnapPage } from '@/components/site/SnapPage';
import { HeroEndScript } from '@/components/site/HeroEndScript';
import type { PageMetadata as Metadata } from '@/lib/seo';
import { PageHero } from '@/components/site/PageHero';
import { ChannelChat } from '@/components/community/ChannelChat';
import { LinkRows, Reasons, Section, SectionHeader } from '@/components/ui';
import { IconCards } from '@/components/site/SectionCards';
import { channels, participateReasons, socials } from '@/content/community';
import { links } from '@/content/links';
import { FinalCta } from '@/components/sections/FinalCta';
import { NextMeeting } from '@/components/community/NextMeeting';
import { CommunityCalendar } from '@/components/community/CommunityCalendar';

export const metadata: Metadata = {
  title: 'Participate',
  description: 'Where the MapLibre community talks: GitHub, Slack and monthly Technical Steering Committee meetings.',
};

export default function ParticipatePage() {
  return (
    <>
      <SectionBar section="community" tone="light" />
      <PageHero
        theme="light"
        eyebrow="Participate"
        title="Join the conversation."
        lead="The community talks on GitHub, on Slack and in the monthly Technical Steering Committee meeting, and a monthly newsletter keeps everyone up to date. Come and say hi."
        visual={<ChannelChat />}
      />

      <Section id="why" width="wide" labelledBy="why-title" className="ml-snap-join">
        {/* first in the section: the hero above has its final size, this section not yet painted */}
        <HeroEndScript />
        <SectionHeader
          beside
          id="why-title"
          eyebrow="Why take part"
          title="Be part of the maps you use."
          lead="You don’t need to write code to make a difference: questions, ideas and feedback shape what MapLibre becomes."
        />
        <Reasons items={participateReasons} />
      </Section>

      <Section id="channels" theme="paper" width="wide" labelledBy="channels-title" className="ml-fill-stack ml-fill-stack--fit">
        <SectionHeader
          id="channels-title"
          align="center"
          eyebrow="Ways to take part"
          title="Four ways to join in."
          lead="Everything happens in the open: code on GitHub, everyday chat on Slack, decisions in the monthly meeting and news in the newsletter."
        />
        <IconCards
          layout="pairs"
          size="md"
          label="Ways to take part"
          items={channels.map((c, i) => ({
            href: c.href,
            label: (['GitHub', 'Slack', 'Meetings', 'Newsletter'] as const)[i],
            title: (['Discuss and report', 'Chat with the community', 'Join the monthly meeting', 'Follow the news'] as const)[i],
            body: c.body,
            cta: c.cta,
            icon: (['code', 'chat', 'people', 'news'] as const)[i],
          }))}
        />
      </Section>

      <Section id="meetings" width="wide" labelledBy="meetings-title">
        <SectionHeader
          id="meetings-title"
          eyebrow="Technical Steering Committee"
          title="Monthly meetings, open to all."
          lead="The TSC meets once a month to review proposals, releases and anything the community raises. You can listen in or bring a topic."
        />
        <NextMeeting />
      </Section>

      <Section id="calendar" theme="paper" width="wide" labelledBy="calendar-title" className="ml-fill-stack">
        <SectionHeader
          id="calendar-title"
          eyebrow="Community calendar"
          title="Every meeting, in your time zone."
          lead="All MapLibre meetings in one calendar. Pick a view and a time zone, or add it to your own calendar app."
          beside
        />
        <CommunityCalendar />
      </Section>

      <Section id="loop" width="wide" labelledBy="loop-title">
        <SectionHeader
          id="loop-title"
          eyebrow="Stay in the loop"
          title="Follow along from anywhere."
          lead="News and releases are posted on these channels."
        />
        <LinkRows items={socials.filter((s) => s.name !== 'GitHub').map((s) => ({ href: s.href, title: s.name }))} />
      </Section>

      <FinalCta
        id="next-title"
        title="Come and say hi."
        lead="Join Slack, introduce yourself in #maplibre and ask anything, or open a discussion on GitHub."
        primary={{ href: links.slack, label: 'Join Slack' }}
        secondary={{ href: links.github, label: 'MapLibre on GitHub' }}
        tertiary={{ href: '/community/contribute/', label: 'Or contribute' }}
      />
      <SnapPage />
    </>
  );
}
