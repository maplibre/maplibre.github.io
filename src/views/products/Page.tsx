import { SectionBar } from '@/components/site/SectionNav';
import type { PageMetadata as Metadata } from '@/lib/seo';
import { SnapPage } from '@/components/site/SnapPage';
import { Footnotes } from '@/components/footnotes';
import { ProductHero } from '@/components/product/ProductHero';
import { FinalCta } from '@/components/sections/FinalCta';
import { ProductLineup } from '@/components/heroes/ProductLineup';
import { EcosystemDirectory } from '@/components/sections/EcosystemDirectory';
import { ProductStack } from '@/components/sections/ProductStack';
import { ArrowLink, ButtonLink, Section, SectionHeader, Tag } from '@/components/ui';
import { maintainerLabel, projects, type Maintainer, type ProjectSlug } from '@/content/projects';
import { links } from '@/content/links';
import { ProjectBento } from '@/components/sections/ProjectCards';
import { productContent } from '@/components/product/content';

export const metadata: Metadata = {
  title: 'Products',
  description: 'MapLibre GL JS, MapLibre Native, the Style and Tile Specifications, Martin, and the wider MapLibre ecosystem.',
};

const legend: { kind: Maintainer; text: string }[] = [
  { kind: 'official', text: 'Core products listed above' },
  { kind: 'org', text: 'Hosted in the MapLibre GitHub organization' },
  { kind: 'third', text: 'Independent projects that work with MapLibre' },
];

const headlines = Object.fromEntries(projects.map((p) => [p.slug, productContent[p.slug].headline])) as Record<
  ProjectSlug,
  string
>;

export default function ExplorePage() {
  return (
    <>
      <SectionBar section="products" tone="dark" />
      {/* the same pinned hero as each product page: silver title, the lineup grows to fill the screen */}
      <ProductHero
        eyebrow="Products"
        title="Open-source maps, from data to screen."
        tagline="Each has its own maintainers and releases. Around them is a growing set of integrations, built by the MapLibre organization and the wider community."
        actions={
          <>
            <ButtonLink href="#projects" arrow>
              Explore the products
            </ButtonLink>
            <ButtonLink href="#relationships" variant="glass">
              How it fits together
            </ButtonLink>
          </>
        }
        visual={<ProductLineup />}
      />

      <Section id="projects" className="ml-fill-stack">
        <SectionHeader
          beside
          eyebrow="Official products"
          title="The core products."
          lead="Five independent products that cover the path from serving tiles to drawing them on screen. Pick one to see what it does and how to get started."
        />
        <ProjectBento headlines={headlines} />
      </Section>

      <Section id="relationships" theme="paper" className="ml-fill-stack">
        <SectionHeader
          beside
          eyebrow="How it fits together"
          title="They work together; none needs the others."
          lead="The Style Specification is the language both renderers share, Martin serves their tiles, and the Tile Specification is a newer format for them. Use one product on its own or combine them."
        />
        <ProductStack />
      </Section>

      <Section id="ecosystem">
        <SectionHeader
          eyebrow="Integrations"
          title="Built on MapLibre."
          lead="We label every project by who maintains it, so you always know what you are adopting."
        >
          <ul className="ml-legend-row">
            {legend.map((l) => (
              <li key={l.kind}>
                <Tag kind={l.kind}>{maintainerLabel[l.kind]}</Tag> {l.text}
              </li>
            ))}
          </ul>
        </SectionHeader>
        <EcosystemDirectory
          limit={4}
          more={{ href: '/developers/plugins-and-tools/#directory', label: 'See all {n} on Plugins & tools' }}
        />
        <p className="ml-muted ml-small ml-block-after">
          Looking for more? The community keeps a curated list at <ArrowLink href={links.awesome}>Awesome MapLibre</ArrowLink>
        </p>
      </Section>

      <FinalCta
        id="start-title"
        title="Start with one product."
        lead="Design a map in the Quickstart and take the code to the web, iOS, Android and more, or see what others have made with MapLibre."

        primary={{ href: '/developers/quickstart/', label: 'Open the Quickstart' }}
        secondary={{ href: links.makeWith, label: 'Make with MapLibre' }}
      />
      <SnapPage />
      <Footnotes keys={['map-data']} />
    </>
  );
}
