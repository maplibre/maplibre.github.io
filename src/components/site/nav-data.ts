import { links } from '@/content/links';
import { projectBySlug } from '@/content/projects';
import type { CardIcon } from '@/content/sections';

// CardIcon lives with the card data in src/content/sections.ts; re-exported so this module's exports stay as they were.
export type { CardIcon };
export interface NavLink {
  label: string;
  href: string;
  desc?: string;
  external?: boolean;
  /** Overview-page card (components/site/SectionCards): headline, call to action and icon. */
  card?: { title: string; body?: string; cta: string; icon: CardIcon };
}
export type FeatureKind = 'explore' | 'developers' | 'community' | 'about';
export interface NavGroup {
  label: string;
  href: string;
  /** Text of the overview link at the top of the menu (defaults to "<label> overview"). */
  overview?: string;
  /** Large primary links. */
  primary: NavLink[];
  secondary: { title: string; items: NavLink[] }[];
  feature: FeatureKind;
}

export const navGroups: NavGroup[] = [
  {
    label: 'Products',
    href: '/products/',
    primary: [
      { label: 'MapLibre GL JS', href: '/products/gl-js/', desc: projectBySlug('gl-js')!.kind },
      { label: 'MapLibre Native', href: '/products/native/', desc: projectBySlug('native')!.kind },
      { label: 'Style Specification', href: '/products/style-spec/', desc: projectBySlug('style-spec')!.kind },
      { label: 'Tile Specification', href: '/products/tile-spec/', desc: projectBySlug('tile-spec')!.kind },
      { label: 'Martin', href: '/products/martin/', desc: projectBySlug('martin')!.kind },
    ],
    secondary: [
      {
        title: 'Ecosystem',
        items: [
          { label: 'How it fits together', href: '/products/#relationships' },
          { label: 'Integrations', href: '/products/#ecosystem' },
          { label: 'What you can build', href: '/#build' },
        ],
      },
    ],
    feature: 'explore',
  },
  {
    label: 'Developers',
    href: '/developers/',
    overview: 'Developers overview',
    primary: [
      {
        label: 'Quickstart',
        href: '/developers/quickstart/',
        desc: 'Design a map in the Quickstart, get the code',
        card: { title: 'Your first map in minutes.', cta: 'Open the Quickstart', icon: 'rocket' },
      },
      {
        label: 'Documentation',
        href: '/developers/documentation/',
        desc: 'Guides, API references and specs',
        card: { title: 'Every guide and reference.', cta: 'Browse the docs', icon: 'book' },
      },
      {
        label: 'Plugins & tools',
        href: '/developers/plugins-and-tools/',
        desc: 'Plugins, integrations and tools',
        card: { title: 'Extend what MapLibre can do.', cta: 'Find a plugin', icon: 'plug' },
      },
    ],
    secondary: [
      {
        title: 'Popular',
        items: [
          { label: 'GL JS examples', href: links.gljsExamples, external: true },
          { label: 'GL JS API reference', href: links.gljsApi, external: true },
          { label: 'Style Specification', href: links.styleSpec, external: true },
          { label: 'Platforms & install', href: '/developers/#platforms' },
          { label: 'Maputnik style editor', href: links.maputnik, external: true },
          { label: 'GitHub', href: links.github, external: true },
        ],
      },
    ],
    feature: 'developers',
  },
  {
    label: 'Community',
    href: '/community/',
    primary: [
      {
        label: 'Sponsor',
        href: '/sponsors/',
        desc: 'Fund the maintainers',
        card: {
          title: 'Fund the maintainers.',
          body: 'Sponsorship pays the maintainers and funds new development.',
          cta: 'Become a sponsor',
          icon: 'heart',
        },
      },
      {
        label: 'Contribute',
        href: '/community/contribute/',
        desc: 'Code, docs, triage and the contributor map',
        card: {
          title: 'Every kind of help counts.',
          body: 'Code, docs, triage and design, plus a map of community members around the world.',
          cta: 'Start contributing',
          icon: 'code',
        },
      },
      {
        label: 'Participate',
        href: '/community/participate/',
        desc: 'Slack, GitHub and monthly meetings',
        card: {
          title: 'Join the conversation.',
          body: 'GitHub, Slack and the monthly Technical Steering Committee meeting, open to everyone.',
          cta: 'Find your channel',
          icon: 'chat',
        },
      },
    ],
    secondary: [
      {
        title: 'Connect',
        items: [
          { label: 'Newsletter', href: '/about/news/categories/newsletter/' },
          { label: 'Slack', href: links.slack, external: true },
          { label: 'GitHub Discussions', href: links.discussions, external: true },
          { label: 'Bluesky', href: links.bluesky, external: true },
          { label: 'Mastodon', href: links.mastodon, external: true },
          { label: 'Awesome MapLibre', href: links.awesome, external: true },
        ],
      },
    ],
    feature: 'community',
  },
  {
    label: 'About',
    href: '/about/',
    primary: [
      {
        label: 'Mission',
        href: '/about/mission/',
        desc: 'Why MapLibre exists',
        card: { title: 'The best mapping tools, for everyone.', cta: 'Read the mission', icon: 'compass' },
      },
      {
        label: 'Leadership',
        href: '/about/leadership/',
        desc: 'Board and team',
        card: { title: 'An elected board and a dedicated team.', cta: 'Meet the people', icon: 'people' },
      },
      {
        label: 'Governance',
        href: '/about/governance/',
        desc: 'How decisions are made',
        card: { title: 'Community-governed, in the open.', cta: 'How it works', icon: 'scales' },
      },
      {
        label: 'News',
        href: '/about/news/',
        desc: 'Announcements, releases and updates',
        card: { title: 'Newsletters and announcements.', cta: 'Read the news', icon: 'news' },
      },
      {
        label: 'Roadmap',
        href: '/about/roadmap/',
        desc: 'What is planned and shipped',
        card: { title: 'What is planned, funded and shipped.', cta: 'See the roadmap', icon: 'route' },
      },
    ],
    secondary: [
      {
        title: 'Transparency',
        items: [
          { label: 'Sponsors', href: '/sponsors/' },
          { label: 'Financial reports', href: '/about/reports/' },
          { label: 'Jobs', href: '/about/jobs/' },
          { label: 'Brand assets', href: '/brand-assets/' },
          { label: 'Design guidelines', href: '/design-guidelines/' },
          { label: 'Charter', href: links.charter, external: true },
        ],
      },
    ],
    feature: 'about',
  },
];
