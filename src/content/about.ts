import type { IconCard } from './sections';
import { links } from './links';

/** Milestones, each backed by a post on maplibre.org/news (or the Charter). */
export const milestones = [
  {
    date: 'Dec 2020',
    title: 'MapLibre is founded',
    body: 'A community fork of the last open-source release of Mapbox GL JS, after Mapbox moved to a non-OSS licence.',
  },
  {
    date: 'May 2022',
    title: 'Terrain3D lands in GL JS',
    body: '3D terrain is merged into MapLibre GL JS.',
    href: '/about/news/2022-05-20-terrain3d/',
  },
  {
    date: 'Aug 2022',
    title: 'The Charter is approved',
    body: 'Voting Members approve the MapLibre Charter and elect the Governing Board.',
    href: '/about/news/2022-09-02-election/',
  },
  {
    date: 'Oct 2022',
    title: 'A first coordinator',
    body: 'Oliver Wipfli becomes MapLibre’s first Coordinator.',
    href: '/about/news/2022-10-07-oliver-coordinator/',
  },
  {
    date: 'Jan 2023',
    title: 'The first contracted maintainers',
    body: 'Bart Louwers and Ovidiu Voda start as Maintainers Native, and Harel Mazor as Maintainer Web (GL JS).',
    href: '/about/news/2023-01-03-announcement-bart/',
  },
  {
    date: 'Jan 2024',
    title: 'Metal on iOS',
    body: 'MapLibre Native iOS ships with a Metal renderer.',
    href: '/about/news/2024-01-19-metal-support-for-maplibre-native-ios-is-here/',
  },
  {
    date: 'Dec 2024',
    title: 'Vulkan on Android',
    body: 'MapLibre Android is released with Vulkan support.',
    href: '/about/news/2024-12-12-maplibre-android-vulkan/',
  },
  {
    date: 'Jan 2026',
    title: 'MapLibre Tile',
    body: 'A modern, efficient vector tile format is announced.',
    href: '/about/news/2026-01-23-mlt-release/',
  },
] as const;

/** The three governance bodies, as defined by the MapLibre Charter. */
export const governanceBodies = [
  {
    title: 'Voting Members',
    body: 'Elect the Governing Board and vote on changes to the Charter. Anyone who has contributed in a non-trivial way or donated to MapLibre can be nominated.',
    facts: [
      'Elect the Board every year by ranked-choice voting',
      'At most 10% may work for any one company',
      'Charter changes need a two-thirds majority',
    ],
  },
  {
    title: 'Governing Board',
    body: 'Five elected representatives who shape the organization’s scope and direction and are responsible for its finances.',
    facts: [
      'One-year terms, no remuneration',
      'No more than one member per company',
      'Meets at least four times a year and publishes quarterly financial reports',
    ],
  },
  {
    title: 'Technical Steering Committee',
    body: 'Discusses technical topics that affect several projects, coordinates work, and decides on proposals with a major impact.',
    facts: [
      'Meets monthly on a video call',
      'Open to everyone, with no requirements to join',
      'Projects may run their own steering groups',
    ],
  },
] as const;

export const governanceLinks = [
  { title: 'MapLibre Charter', body: 'The full rules for how MapLibre is organized and governed.', href: links.charter },
  { title: 'Board election 2026', body: 'Results and the newest Voting Members.', href: links.boardElection2026 },
  {
    title: 'Steering Committee meetings',
    body: 'Usually the second Wednesday of each month · open to all.',
    href: '/community/participate/',
  },
  { title: 'Posts from the Board', body: 'Announcements and updates.', href: '/about/maplibre-board/' },
] as const;

/** Transparency links on the About overview, as icon cards (components/site/SectionCards → IconCards). */
export const transparency = [
  {
    label: 'Financial reports',
    title: 'Quarterly reports.',
    body: 'For the General account and the Development Fund.',
    cta: 'Read the reports',
    icon: 'chart',
    href: links.reports,
  },
  {
    label: 'Public transactions',
    title: 'Every expense, public.',
    body: 'Live on Open Collective.',
    cta: 'Open Collective',
    icon: 'receipt',
    href: links.openCollectiveTx,
  },
  {
    label: 'Jobs and recognition',
    title: 'Contributions are rewarded.',
    body: 'How sustained work on MapLibre is recognized.',
    cta: 'See how',
    icon: 'award',
    href: links.jobs,
  },
] as const satisfies readonly IconCard[];

/** Brand and design links on the About overview: how to show MapLibre, kept apart from the money. */
export const brandResources = [
  {
    label: 'Brand assets',
    title: 'Logos and colours.',
    body: 'Official MapLibre brand assets.',
    cta: 'Download',
    icon: 'palette',
    href: links.brandAssets,
  },
  {
    label: 'Design guidelines',
    title: 'How the site looks and reads.',
    body: 'Type, colour, spacing, motion and writing for maplibre.org.',
    cta: 'Read the guidelines',
    icon: 'book',
    href: links.designGuidelines,
  },
] as const satisfies readonly IconCard[];
