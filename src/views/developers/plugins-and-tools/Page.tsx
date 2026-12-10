import { SectionBar } from '@/components/site/SectionNav';
import type { PageMetadata as Metadata } from '@/lib/seo';
import { Section } from '@/components/ui';
import { PageHero } from '@/components/site/PageHero';
import { PluginSheet } from '@/components/about/AboutHeroes';
import { ecosystem } from '@/content/projects';
import { ResourceGroup } from '@/components/developers/ResourceGroup';
import { DirectoryStats } from '@/components/sections/DirectoryStats';
import { EcosystemDirectory } from '@/components/sections/EcosystemDirectory';
import { links } from '@/content/links';
import { FootnoteScope, Footnotes } from '@/components/footnotes';

export const metadata: Metadata = {
  title: 'Plugins & tools',
  description:
    'Plugins, framework integrations and tools for building with MapLibre: style editors, tile servers, wrappers and more.',
};

const NOTES = ['directory'] as const;

const TOOLS = [
  { label: 'Quickstart', href: '/developers/quickstart/' },
  { label: 'Maputnik style editor', href: links.maputnik },
  { label: 'Martin tile server', href: links.martinBook },
  { label: 'Martin live demo', href: links.martinDemo },
  { label: 'Tile Spec implementation status', href: links.tileSpecStatus },
];
const FIND_MORE = [
  { label: 'GL JS plugin directory', href: links.gljsPlugins },
  { label: 'Awesome MapLibre', href: links.awesome },
  { label: 'Make with MapLibre', href: links.makeWith },
  { label: 'All MapLibre repositories', href: links.repos },
];

export default function PluginsAndToolsPage() {
  return (
    <FootnoteScope keys={NOTES}>
      <SectionBar section="developers" tone="light" />
      <PageHero
        theme="light"
        eyebrow="Plugins & tools"
        title="Extend MapLibre your way."
        lead="Extend GL JS with plugins, use MapLibre from your framework of choice, and design, serve and test maps with open tools."
        visual={<PluginSheet caption={`${ecosystem.length} plugins, bindings and integrations listed`} />}
      />
      <Section theme="light" flushTop>
        <div className="ml-rgroups">
          <div id="tools" className="ml-rgroup__anchor">
            <ResourceGroup
              title="Tools"
              description="Design styles, generate starter code, and serve your own tiles."
              links={TOOLS}
            />
          </div>
          <div id="directory" className="ml-rgroup__anchor">
            <ResourceGroup
              title="Plugins, bindings and integrations"
              description="GL JS plugins, and bindings for React Native, Flutter, Compose, SwiftUI, Angular, React, Qt and more. Each card says who maintains it."
            >
              <EcosystemDirectory />
            </ResourceGroup>
          </div>
          <div id="more" className="ml-rgroup__anchor">
            <ResourceGroup
              title="Find more"
              description="Community-curated lists and a directory of products and libraries built with MapLibre."
              links={FIND_MORE}
            />
          </div>
        </div>
      </Section>
      <DirectoryStats theme="paper" />
      <Footnotes keys={NOTES} />
    </FootnoteScope>
  );
}
