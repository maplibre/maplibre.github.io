'use client';

/**
 * The interactive demo section of a product page, picked by project slug (gallery, style editor, platforms, Martin).
 */
import type { ProjectSlug } from '@/content/projects';
import { StyleEditor } from './StyleEditor';
import { Platforms } from '@/components/sections/Platforms';
import { GallerySection } from '@/components/demos/gallery/GallerySection';
import { MartinDemo } from './MartinDemo';
import { SectionHeader } from '@/components/ui';

export function ProjectDemo({ slug }: { slug: ProjectSlug }) {
  if (slug === 'gl-js') {
    return (
      <GallerySection
        beside
        id="demos"
        eyebrow="Interactive demos"
        title={
          <>
            What GL JS can do, <br />
            <span className="ml-muted">ready to copy.</span>
          </>
        }
        lead="Live maps, each linked to the official example it is based on."
      />
    );
  }
  if (slug === 'style-spec') {
    return (
      <section className="ml-section ml-pdemo-sec ml-fill-stack" data-theme="dark" data-nav-theme="dark">
        <div className="ml-container ml-container--wide">
          <SectionHeader
            beside
            eyebrow="Interactive demo"
            title="Edit a style. Watch the map change."
            lead="This is a real MapLibre style document. Change a colour, a zoom stop or a layer and the map redraws as you type."
          />
          <StyleEditor />
        </div>
      </section>
    );
  }
  if (slug === 'native') {
    return (
      <section className="ml-section ml-pdemo-sec ml-fill-stack" data-theme="paper" data-nav-theme="light">
        <div className="ml-container ml-container--wide">
          <SectionHeader
            beside
            eyebrow="Platforms"
            title="One engine across devices."
            lead="SDKs for Android and iOS, a core C++ library for desktop and embedded, and bindings maintained in the MapLibre organization."
          />
          <Platforms initial="ios" />
        </div>
      </section>
    );
  }
  if (slug === 'martin') {
    return (
      <section className="ml-section ml-pdemo-sec ml-fill-stack" data-theme="dark" data-nav-theme="dark">
        <div className="ml-container ml-container--wide">
          <SectionHeader
            beside
            eyebrow="Interactive demo"
            title="114 million taxi trips, filtered as you go."
            lead="Martin's live demo: 2017 New York City taxi trips in a 13 GB database. Choose what to show, a date range and an hour, and Martin serves new tiles for them."
          />
          <MartinDemo />
        </div>
      </section>
    );
  }
  // The Tile Specification is fully covered by the story, bento and fact sheet.
  return null;
}
