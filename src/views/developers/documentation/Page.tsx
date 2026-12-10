import { SectionBar } from '@/components/site/SectionNav';
import type { PageMetadata as Metadata } from '@/lib/seo';
import { Section } from '@/components/ui';
import { PageHero } from '@/components/site/PageHero';
import { DocSheet } from '@/components/about/AboutHeroes';
import { DocFinder } from '@/components/developers/DocFinder';
import { projects } from '@/content/projects';

export const metadata: Metadata = {
  title: 'Documentation',
  description: 'Documentation, API references, examples and specifications for every MapLibre product.',
};

/** One line per documentation entry (keyed by its label in content/projects). */
const DESC: Record<string, string> = {
  Documentation: 'Guides, concepts and how-tos for building with GL JS.',
  'API reference': 'Every class, option, method and event.',
  Examples: 'Runnable examples to copy and adapt.',
  Plugins: 'Geocoders, drawing, directions and more from the community.',
  'Developer docs': 'The MapLibre Native book: architecture, building and platforms.',
  'iOS documentation': 'Swift and Objective-C API for the iOS SDK.',
  'Android API': 'Kotlin and Java API for the Android SDK.',
  'Android examples': 'Sample activities for common Android use cases.',
  'Core C++ API': 'The C++ core for desktop, embedded and new bindings.',
  'Style Specification': 'Sources, layers, expressions and every style property.',
  'Maputnik style editor': 'Edit styles visually in the browser.',
  Specification: 'The MapLibre Tile format, column by column.',
  'Implementation status': 'Which renderers and tools support the format today.',
  'Publication (ACM)': 'The peer-reviewed paper behind the format.',
  'Martin book': 'Install, configure and run the tile server.',
  'Live demo': 'Martin serving tiles in the browser.',
  'PostGIS connections': 'Serve tables and functions straight from PostGIS.',
  'PMTiles sources': 'Serve single-file PMTiles archives.',
  'MBTiles sources': 'Serve MBTiles databases.',
};

export default function DocumentationPage() {
  return (
    <>
      <SectionBar section="developers" tone="light" />
      <PageHero
        theme="light"
        eyebrow="Documentation"
        title="Docs for every product."
        lead="Each product keeps its documentation next to its code and publishes it on its own site, so it stays current and anyone can fix it with a pull request. The links below open the official docs."
        visual={
          <DocSheet caption={`${projects.reduce((n, p) => n + p.docs.length, 0)} entries across ${projects.length} products`} />
        }
      />
      <Section id="docs" theme="light" flushTop>
        <DocFinder
          projects={projects.map((p) => ({
            slug: p.slug,
            name: p.name,
            short: p.short,
            role: p.role,
            repo: p.repo,
            accent: p.accent,
            docs: p.docs.map((d) => ({ label: d.label, href: d.href, desc: DESC[d.label] ?? '' })),
          }))}
        />
      </Section>
    </>
  );
}
