'use client';

/*
 * The sections of the /sponsors/ page, exported one by one (WhySponsor, WaysToSponsor,
 * WhereMoneyGoes, IndividualSponsor, AdvisoryCouncil, CorporateSponsor); src/views/sponsors/Page.tsx
 * decides their order on the page.
 * SponsorTiers and Pillars are parts used inside them. The reasons, tiers and funding pillars come from
 * src/content/community.ts; the headings, leads, cards and button labels are written here.
 */

import { IconCards } from '@/components/site/SectionCards';
import { track } from '@/lib/analytics';
import { fundingPillars, sponsorReasons, sponsorTiers } from '@/content/community';
import { links } from '@/content/links';
import { ArrowUpRight, Github, Heart } from '@/components/site/Icons';
import { Section, SectionHeader, SmartLink, ButtonLink, Card, Reasons } from '@/components/ui';

function SponsorTiers() {
  return (
    <>
      <div className="ml-tiers" role="table" aria-label="Sponsorship tiers">
        <div className="ml-tiers__row ml-tiers__row--head" role="row">
          <span role="columnheader">Tier</span>
          <span role="columnheader">Annual fee</span>
          <span role="columnheader">Dev Fund</span>
          <span role="columnheader">Advisory Council</span>
        </div>
        {sponsorTiers.map((t) => (
          <div key={t.name + t.fee} className="ml-tiers__row" role="row">
            <span role="cell" className="ml-tiers__name">
              {t.name}
              {t.note && <span className="ml-muted ml-small"> · {t.note}</span>}
            </span>
            <span role="cell" className="ml-tiers__fee">
              {t.fee}
            </span>
            <span role="cell">{t.devFund}</span>
            <span role="cell">{t.council ? 'Yes' : '—'}</span>
          </div>
        ))}
      </div>
      {/* The official qualifier, straight from maplibre.org/sponsors */}
      <p className="ml-tiers__note ml-small">
        Employee count includes all employees of the company and parent, sister, and subsidiary companies. Excludes third-party
        contractors.
      </p>
    </>
  );
}

function Pillars() {
  return (
    <div className="ml-pillars">
      {fundingPillars.map((p, i) => (
        <div key={p.title} className="ml-pillar" data-reveal={i}>
          <span className="ml-pillar__num">{String(i + 1).padStart(2, '0')}</span>
          <h3 className="ml-h3">{p.title}</h3>
          <p className="ml-muted">{p.body}</p>
        </div>
      ))}
    </div>
  );
}

/* ---------- /sponsors/ sections ---------- */

/** Why sponsor: the reasons, each grounded in the published terms. */
export function WhySponsor() {
  return (
    <Section id="why" theme="light" labelledBy="why-title">
      <SectionHeader
        id="why-title"
        eyebrow="Why sponsor"
        title={
          <>
            You build on MapLibre. <br />
            <span className="ml-muted">Help keep it strong.</span>
          </>
        }
        lead="MapLibre is free for everyone to use. Sponsorship pays the maintainers and funds the development work that keeps it dependable."
      />
      <Reasons items={sponsorReasons} />
    </Section>
  );
}

/** Ways to sponsor: two for individuals, two for organizations. */
export function WaysToSponsor() {
  return (
    <Section id="ways" theme="paper" width="wide" labelledBy="ways-title" className="ml-fill-stack">
      <SectionHeader
        id="ways-title"
        eyebrow="Ways to sponsor"
        title="Four ways to support MapLibre."
        lead="Individuals give once or monthly; organizations join the Sponsorship Program or contribute in kind. Every dollar is held in MapLibre’s public accounts."
      />
      <IconCards
        layout="pairs"
        size="lg"
        label="Ways to sponsor"
        items={[
          {
            href: links.githubSponsors,
            label: 'Individual',
            title: 'GitHub Sponsors',
            body: 'Give monthly or once, billed with your GitHub account.',
            cta: 'Sponsor on GitHub',
            icon: 'heart',
          },
          {
            href: links.openCollective,
            label: 'Individual or organization',
            title: 'Open Collective',
            body: 'Any amount, with every transaction published on the public ledger.',
            cta: 'Give on Open Collective',
            icon: 'receipt',
          },
          {
            href: '#tiers',
            label: 'Organization',
            title: 'Sponsorship Program',
            body: 'Choose a tier from $10,000 a year, with your logo on the website and a seat on the Advisory Council from $80,000.',
            cta: 'See the tiers',
            icon: 'award',
          },
          {
            href: links.teamEmail,
            label: 'Organization',
            title: 'Contribute in kind',
            body: 'Developer hours, infrastructure, documentation, translations or design work.',
            cta: 'team@maplibre.org',
            icon: 'people',
          },
        ]}
      />
    </Section>
  );
}

/** Where the money goes: the three funding pillars and links to the public accounts. */
export function WhereMoneyGoes() {
  return (
    <section
      id="funding"
      className="ml-section ml-sponsor"
      data-theme="light"
      data-nav-theme="light"
      aria-labelledby="funding-title"
    >
      <div className="ml-container ml-container--wide">
        <SectionHeader
          id="funding-title"
          eyebrow="Where the money goes"
          title="Three ways funding keeps MapLibre healthy."
          lead="Funds are held by Open Source Collective, our fiscal host. Every expense is public, and financial reports are published."
        />
        <Pillars />
        <div className="ml-btn-row">
          <ButtonLink href={links.openCollectiveTx} variant="ghost" arrow>
            Public transactions
          </ButtonLink>
          <ButtonLink href={links.reports} variant="ghost" arrow>
            Financial reports
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}

/** Individual sponsorship: one-off or monthly donations. */
export function IndividualSponsor() {
  return (
    <Section id="individual" labelledBy="individual-title">
      <div className="ml-give">
        <SectionHeader
          id="individual-title"
          eyebrow="Individual sponsorship"
          title="Every contribution helps."
          lead="Give once or monthly, in any amount, through GitHub Sponsors or Open Collective. Your donation is held in MapLibre’s public accounts, with every transaction visible."
        />
        <div className="ml-give__options">
          <Card className="ml-give__card" href={links.githubSponsors}>
            <Github size={22} />
            <span className="ml-give__title">GitHub Sponsors</span>
            <span className="ml-muted ml-small">Monthly or one-time, billed with your GitHub account.</span>
            <span className="ml-link-arrow">
              Sponsor on GitHub <ArrowUpRight size={14} />
            </span>
          </Card>
          <Card className="ml-give__card" href={links.openCollective}>
            <Heart size={22} />
            <span className="ml-give__title">Open Collective</span>
            <span className="ml-muted ml-small">Contribute through Open Collective, with every transaction public.</span>
            <span className="ml-link-arrow">
              Give on Open Collective <ArrowUpRight size={14} />
            </span>
          </Card>
        </div>
      </div>
    </Section>
  );
}

/** The Advisory Council, as described on maplibre.org/sponsors/. */
export function AdvisoryCouncil() {
  return (
    <Section id="council" theme="paper" width="wide" labelledBy="council-title">
      <SectionHeader
        id="council-title"
        eyebrow="Advisory Council"
        title="A seat at the table."
        lead="Sponsors at $80,000 a year and above take a seat on the Advisory Council."
      />
      <Reasons
        items={[
          {
            title: 'A quarterly forum',
            body: 'Sponsors and the MapLibre Organization meet every quarter to exchange feedback and forge collaborations.',
          },
          {
            title: 'Shape the roadmap',
            body: 'Discuss future engineering investments and align on a common roadmap for the project.',
          },
          {
            title: 'Open to the Board',
            body: 'Members of the Governing Board are welcome to join the Council’s meetings.',
          },
          {
            title: 'Advice, not control',
            body: 'The Council has no binding decision power; it strengthens the long-term stability of the project.',
          },
        ]}
      />
    </Section>
  );
}

/** Corporate sponsorship: tiers and how to get in touch. */
export function CorporateSponsor() {
  return (
    <section id="tiers" className="ml-section ml-sponsor" data-theme="dark" data-nav-theme="dark" aria-labelledby="tiers-title">
      <div className="ml-container ml-container--wide">
        <SectionHeader
          beside
          id="tiers-title"
          eyebrow="Corporate sponsorship"
          title="Sponsorship tiers and benefits"
          lead="Sponsors choose a tier and commit for at least 2 years. All tiers include logo placement on the MapLibre website and GitHub README, and recognition in presentations."
        />
        <SponsorTiers />
        <div className="ml-btn-row ml-tiers__ctas">
          <ButtonLink href={links.sponsorEmail} onClick={() => track('sponsor:contact-clicked')} variant="accent">
            Contact us about sponsorship
          </ButtonLink>
          <ButtonLink href={links.openCollective} variant="glass" arrow>
            Contribute on Open Collective
          </ButtonLink>
        </div>
        <p className="ml-small ml-muted ml-tiers__docs">
          For full program details, see the <SmartLink href={links.sponsorshipPdf}>Sponsorship Program PDF</SmartLink> and{' '}
          <SmartLink href={links.sponsorshipDeck}>Slide Deck</SmartLink>.
        </p>
      </div>
    </section>
  );
}
