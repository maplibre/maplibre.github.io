import { SmartLink } from '@/components/ui';
import { links } from '@/content/links';
import { Logo } from './Logo';
import { FooterTheme } from './FooterTheme';

interface FooterColumn {
  title: string;
  items: { label: string; href: string }[];
}

/**
 * Five columns, two groups stacked in each (like apple.com): every page and key link appears once,
 * grouped by what a visitor is looking for: the social channels are in Connect, GitHub in Resources and
 * the news feed in About, the charter in Transparency. The brand line sits below.
 */
const columns: FooterColumn[][] = [
  [
    {
      title: 'Products',
      items: [
        { label: 'Overview', href: '/products/' },
        { label: 'MapLibre GL JS', href: '/products/gl-js/' },
        { label: 'MapLibre Native', href: '/products/native/' },
        { label: 'Style Specification', href: '/products/style-spec/' },
        { label: 'Tile Specification', href: '/products/tile-spec/' },
        { label: 'Martin', href: '/products/martin/' },
      ],
    },
    {
      title: 'Ecosystem',
      items: [
        { label: 'How it fits together', href: '/products/#relationships' },
        { label: 'Make with MapLibre', href: links.makeWith },
        { label: 'Awesome MapLibre', href: links.awesome },
      ],
    },
  ],
  [
    {
      title: 'Developers',
      items: [
        { label: 'Overview', href: '/developers/' },
        { label: 'Quickstart', href: '/developers/quickstart/' },
        { label: 'Documentation', href: '/developers/documentation/' },
        { label: 'Plugins & tools', href: '/developers/plugins-and-tools/' },
      ],
    },
    {
      title: 'Resources',
      items: [
        { label: 'GL JS examples', href: links.gljsExamples },
        { label: 'API reference', href: links.gljsApi },
        { label: 'Native documentation', href: links.nativeBook },
        { label: 'Martin documentation', href: links.martinBook },
        { label: 'Maputnik style editor', href: links.maputnik },
        { label: 'GitHub', href: links.github },
        { label: 'All repositories', href: links.repos },
        { label: 'Good first issues', href: links.goodFirstIssues },
        { label: 'iOS test app privacy', href: '/privacy-policy-ios-testapp/' },
      ],
    },
  ],
  [
    {
      title: 'Community',
      items: [
        { label: 'Overview', href: '/community/' },
        { label: 'Contribute', href: '/community/contribute/' },
        { label: 'Participate', href: '/community/participate/' },
        { label: 'Contributor map', href: '/community/contribute/#map' },
        { label: 'Add yourself to the map', href: links.communityMembers },
        { label: 'Contribute in kind', href: '/community/contribute/#in-kind' },
      ],
    },
    {
      title: 'Connect',
      items: [
        { label: 'Slack', href: links.slack },
        { label: 'GitHub Discussions', href: links.discussions },
        { label: 'Bluesky', href: links.bluesky },
        { label: 'Mastodon', href: links.mastodon },
        { label: 'X (Twitter)', href: links.twitter },
        { label: 'LinkedIn', href: links.linkedin },
        { label: 'Community calendar', href: '/community/participate/#calendar' },
        { label: 'Newsletter', href: '/about/news/categories/newsletter/' },
      ],
    },
  ],
  [
    {
      title: 'Sponsor',
      items: [
        { label: 'Become a sponsor', href: '/sponsors/' },
        { label: 'Sponsorship tiers', href: '/sponsors/#tiers' },
        { label: 'Advisory Council', href: '/sponsors/#council' },
        { label: 'Sponsorship program (PDF)', href: links.sponsorshipPdf },
        { label: 'Open Collective', href: links.openCollective },
        { label: 'GitHub Sponsors', href: links.githubSponsors },
        { label: 'Contact sponsorship', href: links.sponsorEmail },
      ],
    },
    {
      title: 'Transparency',
      items: [
        { label: 'Public transactions', href: links.openCollectiveTx },
        { label: 'Financial reports', href: links.reports },
        { label: 'Governance', href: '/about/governance/' },
        { label: 'Charter', href: links.charter },
      ],
    },
  ],
  [
    {
      title: 'About',
      items: [
        { label: 'Overview', href: '/about/' },
        { label: 'Mission', href: '/about/mission/' },
        { label: 'Leadership', href: '/about/leadership/' },
        { label: 'News', href: '/about/news/' },
        { label: 'RSS', href: links.rss },
        { label: 'Roadmap', href: links.roadmap },
        { label: 'Jobs', href: links.jobs },
      ],
    },
    {
      title: 'Brand',
      items: [
        { label: 'Brand assets', href: links.brandAssets },
        { label: 'Design guidelines', href: links.designGuidelines },
        { label: 'Contact the team', href: links.teamEmail },
      ],
    },
  ],
];

function Columns({ cols, label }: { cols: FooterColumn[][]; label: string }) {
  return (
    <nav className="ml-footer__row" aria-label={label}>
      {cols.map((groups) => (
        <div key={groups[0].title} className="ml-footer__col">
          {groups.map((c) => (
            <div key={c.title} className="ml-footer__group">
              <p className="ml-footer__title">{c.title}</p>
              <ul>
                {c.items.map((it) => (
                  <li key={it.label}>
                    <SmartLink href={it.href}>{it.label}</SmartLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      ))}
    </nav>
  );
}

export function Footer() {
  return (
    <footer className="ml-footer" data-theme="dark" data-nav-theme="dark">
      <div className="ml-container ml-container--wide">
        <hr className="ml-hairline ml-footer__divider" />
        <Columns cols={columns} label="Site" />
        <hr className="ml-hairline" />
        <div className="ml-footer__bottom">
          <div className="ml-footer__brand">
            {/* Both logos; the footer's tone (FooterTheme) shows the matching one */}
            <span className="ml-footer__logo ml-footer__logo--dark">
              <Logo variant="dark" height={24} />
            </span>
            <span className="ml-footer__logo ml-footer__logo--light">
              <Logo variant="light" height={24} />
            </span>
            <p className="ml-muted ml-small">
              The MapLibre Organization is an umbrella for open-source mapping libraries, free for everyone and developed in the
              open.
            </p>
          </div>
        </div>
      </div>
      <FooterTheme />
    </footer>
  );
}
