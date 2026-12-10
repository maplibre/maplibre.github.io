import Link from '@/components/ui/Link';
import { Section, SectionHeader } from '@/components/ui';
import { ArrowRight } from '@/components/site/Icons';
import { BrandMark3D } from '@/components/heroes/LiveHeroes';
import { DesignSpecimen } from './DesignGuide';

const PAGES = {
  brand: {
    href: '/brand-assets/',
    title: 'Brand assets',
    body: 'Logos in every format, the four brand colours, the Alata typeface and slide templates.',
    cta: 'Open brand assets',
  },
  guidelines: {
    href: '/design-guidelines/',
    title: 'Design guidelines',
    body: 'The design system built on the brand: tokens, colour roles, type styles, components and writing.',
    cta: 'Open the guidelines',
  },
} as const;

/** A preview of the page the tile leads to: that page's own hero visual, at tile size. */
function Preview({ page }: { page: keyof typeof PAGES }) {
  return (
    <div className="ml-brand-next__art" data-page={page} aria-hidden>
      {page === 'brand' ? <BrandMark3D /> : <DesignSpecimen />}
    </div>
  );
}

/** The band above the footer that ties Brand assets and the design guidelines together. */
export function BrandNext({ current }: { current: keyof typeof PAGES }) {
  const target = current === 'brand' ? 'guidelines' : 'brand';
  const other = PAGES[target];
  return (
    <Section theme="paper" width="wide" className="ml-brand-next">
      <SectionHeader
        eyebrow="Brand and design"
        title={current === 'brand' ? 'Put the brand to work.' : 'Start from the brand.'}
      />
      <Link href={other.href} className="ml-brand-next__card" data-theme="dark">
        <span className="ml-brand-next__text">
          <strong>{other.title}</strong>
          <span>{other.body}</span>
          <span className="ml-brand-next__cta">
            {other.cta} <ArrowRight size={16} />
          </span>
        </span>
        <Preview page={target} />
      </Link>
    </Section>
  );
}
