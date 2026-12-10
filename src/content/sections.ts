import type { ReactNode } from 'react';
import { projects } from '@/content/projects';

/** A page in a section's bar. */
export interface SectionPage {
  href: string;
  label: string;
}

export type SectionKey = 'products' | 'developers' | 'community' | 'about';

/** The line icons an overview card can show (drawn in components/site/SectionCards). */
export type CardIcon =
  | 'rocket'
  | 'book'
  | 'plug'
  | 'heart'
  | 'code'
  | 'chat'
  | 'compass'
  | 'people'
  | 'scales'
  | 'news'
  | 'route'
  | 'chart'
  | 'receipt'
  | 'award'
  | 'palette';

/** One overview card (components/site/SectionCards IconCards): label, headline, one line, call to action. */
export interface IconCard {
  href: string;
  label: string;
  title: string;
  body?: ReactNode;
  cta: string;
  icon: CardIcon;
}

/**
 * Every multi-page section and its bar (components/site/SectionNav): the title, the section's home
 * and its pages, in menu order. Add a page here and it shows in that section's bar.
 */
export const SECTIONS: Record<SectionKey, { title: string; home: string; pages: readonly SectionPage[] }> = {
  products: {
    title: 'Products',
    home: '/products/',
    // Short names keep the bar on one line; each page shows the full name.
    pages: [
      { href: '/products/', label: 'Overview' },
      ...projects.map((p) => ({ href: `/products/${p.slug}/`, label: p.short })),
    ],
  },
  developers: {
    title: 'Developers',
    home: '/developers/',
    pages: [
      { href: '/developers/', label: 'Overview' },
      { href: '/developers/quickstart/', label: 'Quickstart' },
      { href: '/developers/documentation/', label: 'Documentation' },
      { href: '/developers/plugins-and-tools/', label: 'Plugins & tools' },
    ],
  },
  community: {
    title: 'Community',
    home: '/community/',
    // same order as the Community menu
    pages: [
      { href: '/community/', label: 'Overview' },
      { href: '/sponsors/', label: 'Sponsor' },
      { href: '/community/contribute/', label: 'Contribute' },
      { href: '/community/participate/', label: 'Participate' },
    ],
  },
  about: {
    title: 'About',
    home: '/about/',
    pages: [
      { href: '/about/', label: 'Overview' },
      { href: '/about/mission/', label: 'Mission' },
      { href: '/about/leadership/', label: 'Leadership' },
      { href: '/about/governance/', label: 'Governance' },
      { href: '/about/news/', label: 'News' },
      { href: '/about/roadmap/', label: 'Roadmap' },
      { href: '/about/reports/', label: 'Reports' },
      { href: '/about/jobs/', label: 'Jobs' },
    ],
  },
};
