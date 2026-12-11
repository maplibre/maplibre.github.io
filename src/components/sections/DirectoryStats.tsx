import { makewith } from '@/content/makewith';
import { Section, SectionHeader, SmartLink, StatStrip } from '@/components/ui';
import { ChipCount } from '@/components/ui/Chip';
import { links } from '@/content/links';
import { FootnoteRef } from '@/components/footnotes';
import { ArrowUpRight } from '@/components/site/Icons';

const MW = links.makeWith.replace(/\/$/, '');

/** The wider ecosystem in numbers, from the Make with MapLibre directory (CC-BY-4.0). */
export function DirectoryStats({ theme = 'light' }: { theme?: 'light' | 'paper' | 'dark' }) {
  const c = makewith.counts;
  return (
    <Section theme={theme} labelledBy="dir-title">
      <SectionHeader
        id="dir-title"
        eyebrow="Make with MapLibre"
        title={
          <>
            A large ecosystem around the core products.
            <FootnoteRef k="directory" />
          </>
        }
        lead="Libraries, basemaps, geocoders and the products built on them, catalogued by the community."
      />
      <StatStrip
        theme={theme === 'dark' ? 'dark' : 'light'}
        label="Make with MapLibre directory"
        items={[
          { k: String(c.products), l: 'Products built with MapLibre', href: `${MW}/products/` },
          { k: String(c.libraries), l: 'Libraries & plugins', href: `${MW}/libraries/` },
          { k: String(c.basemaps), l: 'Basemaps', href: `${MW}/basemaps/` },
          { k: String(c.makers), l: 'Makers & companies', href: `${MW}/makers/` },
        ]}
      />
      <div className="ml-dir-cats">
        {makewith.categories.slice(0, 10).map((cat) => (
          <SmartLink key={cat.slug} href={`${MW}/products/category/${cat.slug}/`} className="ml-dir-cats__item">
            <ChipCount>{cat.count}</ChipCount> {cat.name} <ArrowUpRight size={12} />
          </SmartLink>
        ))}
      </div>
    </Section>
  );
}
