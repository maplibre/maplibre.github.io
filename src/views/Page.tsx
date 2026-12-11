import { Hero } from '@/components/sections/Hero';
import { SectionHeader } from '@/components/ui';
import { TrustedBy } from '@/components/sections/TrustedBy';
import { SwitchSection } from '@/components/sections/Switch';
import { EcosystemStory } from '@/components/sections/EcosystemStory';
import { EcosystemMore } from '@/components/sections/EcosystemMore';
import { GallerySection } from '@/components/demos/gallery/GallerySection';
import { ExplodedSection } from '@/components/exploded/ExplodedSection';
import { Platforms } from '@/components/sections/Platforms';
import { CommunitySection, LatestNews } from '@/components/sections/Community';
import { SponsorBand } from '@/components/sections/SponsorBand';
import { FinalCta } from '@/components/sections/FinalCta';
import { SnapPage } from '@/components/site/SnapPage';
import { latestPosts } from '@/content/site';
import { STYLE } from '@/lib/mapStyles';
import { FootnoteRef, FootnoteScope, Footnotes } from '@/components/footnotes';

/** Homepage footnotes cover data credits and logo use only; other asides belong in captions. */
const STYLE_DARK = STYLE.dark;

const NOTES = [
  'hero-globe',
  'hero-terrain',
  'hero-buildings',
  'hero-data',
  'trusted',
  'github-live',
  'gallery-imagery',
  'sponsor-logos',
] as const;

export const metadata = {
  alternates: { canonical: '/' },
};

/**
 * Links for <head>: start fetching the hero map styles before the JavaScript runs (they were
 * react-dom preconnect/preload calls). The hero opens on the dark style (globe); the day style is
 * fetched as the tour flies to the Alps.
 */
export const headLinks = [
  { rel: 'preconnect', href: 'https://tiles.openfreemap.org', crossorigin: '' },
  { rel: 'preconnect', href: 'https://s3.amazonaws.com', crossorigin: '' },
  { rel: 'preload', href: STYLE_DARK, as: 'fetch', crossorigin: '' },
];

export default function Home() {
  return (
    <FootnoteScope keys={NOTES}>
      <Hero />
      <TrustedBy />
      <SwitchSection />

      <EcosystemStory />
      <EcosystemMore />

      <ExplodedSection />

      <GallerySection
        id="build"
        eyebrow="What can you build?"
        title={
          <>
            Live examples, <br />
            <span className="ml-muted">ready to copy.</span>
          </>
        }
        lead={
          <>
            Each preview is a real MapLibre GL JS map running in your browser. Pan it, rotate it, change it, then copy the code.
            <FootnoteRef k="gallery-imagery" />
          </>
        }
      />

      <section id="platforms" className="ml-section ml-fill-stack" data-nav-theme="light" aria-labelledby="platforms-title">
        <div className="ml-container ml-container--wide">
          <SectionHeader
            size="display"
            id="platforms-title"
            eyebrow="Every platform"
            title={
              <>
                One style, <br />
                <span className="ml-muted">on every platform.</span>
              </>
            }
            lead="MapLibre GL JS draws maps in the browser. MapLibre Native draws the same styles on Android, iOS, desktop, embedded systems and in cars, with bindings for React Native, Flutter and other frameworks."
          />
          <Platforms />
        </div>
      </section>

      <SponsorBand compact />
      <CommunitySection />
      <LatestNews latest={latestPosts(8)} />
      <FinalCta />
      <Footnotes keys={NOTES} />
      <SnapPage selector="main > section, main > .estory" />
    </FootnoteScope>
  );
}
