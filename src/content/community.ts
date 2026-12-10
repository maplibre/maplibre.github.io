import { links } from './links';

/** Sponsorship terms as published at https://maplibre.org/sponsors/ (minimum 2-year commitment). */
export const sponsorTiers = [
  { name: 'Diamond', fee: '$500,000', devFund: '40%', council: true, note: '' },
  { name: 'Platinum', fee: '$300,000', devFund: '35%', council: true, note: '' },
  { name: 'Gold', fee: '$150,000', devFund: '25%', council: true, note: '' },
  { name: 'Silver', fee: '$80,000', devFund: '20%', council: true, note: '1,000+ employees' },
  { name: 'Silver', fee: '$10,000', devFund: '—', council: false, note: '1–999 employees' },
] as const;

export const fundingPillars = [
  {
    title: 'Maintenance',
    body: 'Paid maintainers for MapLibre GL JS and MapLibre Native, covering infrastructure, pull request review, issue triage, user support and documentation.',
  },
  {
    title: 'Coordination',
    body: 'A paid coordinator handling fundraising, recruitment, the monthly newsletter, social media, budgets and financial reporting.',
  },
  {
    title: 'Development Fund',
    body: 'Directed technical improvements to the maps toolkit, funded by a share of every major sponsorship.',
  },
] as const;

/** Why organizations sponsor. Every point follows from the published tier terms above. */
export const inKind = [
  { title: 'Code & developer hours', body: 'Bug fixes, new features and pull request review.' },
  { title: 'Infrastructure', body: 'CI/CD resources, hosting and testing environments.' },
  { title: 'Documentation & translations', body: 'Guides, references and localization.' },
  { title: 'Design & marketing', body: 'Visual assets, outreach and event support.' },
] as const;

export const sponsorReasons = [
  {
    title: 'Secure what you ship',
    body: 'If your product renders maps with MapLibre, sponsorship pays the maintainers who review, test and release the code you depend on.',
  },
  {
    title: 'Shape the direction',
    body: 'Sponsors at $80,000 a year and above take a seat on the Advisory Council, a quarterly advisory forum with the MapLibre Organization. A share of every major sponsorship also goes to the Development Fund.',
  },
  {
    title: 'Share the cost',
    body: 'Fund one open toolkit together with the rest of the industry, instead of carrying the cost of a private fork alone.',
  },
  {
    title: 'Be seen supporting open source',
    body: 'Every tier includes logo placement on the MapLibre website and GitHub README, and recognition in presentations.',
  },
] as const;

export const channels = [
  {
    name: 'GitHub',
    body: 'Issues, pull requests and discussions happen in the open, in every public repository.',
    href: links.github,
    cta: 'github.com/maplibre',
  },
  {
    name: 'Slack',
    body: 'Join the OpenStreetMap US Slack, then #maplibre or topic channels like #maplibre-gl-js. Join requests are reviewed manually.',
    href: links.slack,
    cta: 'slack.openstreetmap.us',
  },
  {
    name: 'Technical Steering Committee',
    body: 'Monthly, usually the second Wednesday in the evening (Europe time). Open to everyone; the Zoom link is posted in Slack about a week ahead.',
    href: links.aboutPage,
    cta: 'Governance details',
  },
  {
    name: 'Newsletter & news',
    body: 'A monthly newsletter covers releases, community work and sponsorship.',
    href: links.news,
    cta: 'Read the news',
  },
] as const;

/** Why contribute (Contribute page) */
export const contributeReasons = [
  {
    title: 'Fix what you depend on',
    body: 'If your product runs on MapLibre, the quickest way to get a bug fixed or a feature in is to work on it with the maintainers.',
  },
  {
    title: 'Learn from map makers',
    body: 'Pull requests are reviewed by the people who build GL JS, Native and Martin, in the open where everyone can learn from them.',
  },
  {
    title: 'Reach people everywhere',
    body: 'What you write ships in apps and websites that people use every day, in every part of the world.',
  },
  {
    title: 'Be recognized',
    body: 'Sustained contributions are recognized every quarter, and long-time contributors become maintainers.',
  },
] as const;

/** Why take part (Participate page) */
export const participateReasons = [
  {
    title: 'Get answers from the source',
    body: 'Ask on Slack or GitHub and hear from the people who write the code, not a support queue.',
  },
  {
    title: 'Hear about changes early',
    body: 'Proposals, releases and the roadmap are discussed in the open before they are decided.',
  },
  {
    title: 'Help steer the project',
    body: 'The monthly Technical Steering Committee meeting is open to everyone: listen in or bring a topic.',
  },
  {
    title: 'Meet the community',
    body: 'Developers, cartographers and companies from around the world, all building on the same open maps.',
  },
] as const;

/** Your first contribution (Contribute page), in four steps */
export const firstContribution = [
  {
    title: 'Pick an issue',
    body: 'Issues labelled “good first issue” are small, well described and have a maintainer ready to help.',
    link: { href: links.goodFirstIssues, label: 'Good first issues' },
  },
  {
    title: 'Set up the project',
    body: 'Each repository explains how to build and test it in its contributing guide.',
    link: { href: 'https://github.com/maplibre/maplibre-gl-js/blob/main/CONTRIBUTING.md', label: 'GL JS contributing guide' },
  },
  {
    title: 'Open a pull request',
    body: 'Keep it small and focused, add a test, and say what it fixes. Checks run on every pull request.',
  },
  {
    title: 'Get it reviewed',
    body: 'A maintainer reviews it in the open. Questions are welcome on Slack in #maplibre.',
    link: { href: links.slack, label: 'Join Slack' },
  },
] as const;

export const contributeWays = [
  {
    title: 'Fix a bug or build a feature',
    body: 'Start with issues labelled “good first issue” across the organization.',
    href: links.goodFirstIssues,
    cta: 'Find an issue',
  },
  {
    title: 'Improve the docs',
    body: 'Examples, guides and API references live alongside the code, and pull requests are welcome.',
    href: links.gljsDocs,
    cta: 'Open the docs',
  },
  {
    title: 'Review and triage',
    body: 'Reproducing issues and reviewing pull requests keeps releases moving.',
    href: links.repos,
    cta: 'Browse repositories',
  },
  {
    title: 'Shape the roadmap',
    body: 'See what is planned and where help is needed most.',
    href: links.roadmap,
    cta: 'View the roadmap',
  },
] as const;

export const socials = [
  { name: 'GitHub', href: links.github },
  { name: 'Bluesky', href: links.bluesky },
  { name: 'Mastodon', href: links.mastodon },
  { name: 'LinkedIn', href: links.linkedin },
  { name: 'X (Twitter)', href: links.twitter },
  { name: 'RSS', href: links.rss },
] as const;
