import { SectionBar } from '@/components/site/SectionNav';
import type { PageMetadata as Metadata } from '@/lib/seo';
import { Studio } from '@/components/studio/Studio';
import { FootnoteRef, FootnoteScope, Footnotes } from '@/components/footnotes';
import { ArrowLink, Section, SectionHeader } from '@/components/ui';
import { CodeBlock } from '@/components/site/CodeBlock';
import { projects } from '@/content/projects';
import { links } from '@/content/links';

export const metadata: Metadata = {
  title: 'Quickstart',
  description:
    'Build your first MapLibre map: choose a start point, controls and gestures, preview it on any device, and copy working code for GL JS, React, React Native, iOS, Android or Flutter.',
};

const NOTES = ['studio-preview'] as const;

export default function QuickstartPage() {
  return (
    <FootnoteScope keys={NOTES}>
      <SectionBar section="developers" tone="dark" />
      <Section theme="dark" className="ml-qs-page" labelledBy="qs-title">
        {/* Heading and Studio fill the screen under the header and section bar */}
        <div className="ml-qs-page__screen">
          <header className="ml-qs-page__head">
            <div>
              <p className="ml-eyebrow">Quickstart</p>
              <h1 id="qs-title" className="ml-qs-page__title">
                Build your first map app.
              </h1>
            </div>
            <p className="ml-qs-page__lead">
              Choose a start point, controls and gestures, preview the map on any screen, then copy working code for GL JS (HTML
              or React), MapLibre Native for iOS and Android, React Native or Flutter.
              <FootnoteRef k="studio-preview" />
            </p>
          </header>
          <Studio />
        </div>
        <nav className="ml-qs-page__next" aria-label="Next steps">
          <ArrowLink href={links.gljsExamples}>GL JS examples</ArrowLink>
          <ArrowLink href={links.gljsApi}>GL JS API reference</ArrowLink>
          <ArrowLink href="/products/native/">MapLibre Native</ArrowLink>
          <ArrowLink href="/developers/documentation/">All documentation</ArrowLink>
        </nav>
      </Section>
      <Section id="from-scratch" theme="paper">
        <SectionHeader
          eyebrow="From scratch"
          title="Start from a single HTML file."
          lead={
            <>
              The official quickstart, a single short HTML file. Save it as index.html and serve the folder (for example{' '}
              <code className="ml-kbd">npx serve</code>), or install from npm with{' '}
              <code className="ml-kbd">npm install maplibre-gl</code>.
            </>
          }
        />
        <CodeBlock code={projects.find((p) => p.slug === 'gl-js')!.quickstart.code} lang="html" title="index.html" />
      </Section>
      <Footnotes keys={NOTES} />
    </FootnoteScope>
  );
}
