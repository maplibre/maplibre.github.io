import type { ReactNode } from 'react';
import { SectionHeader } from '@/components/ui';
import { Gallery } from './Gallery';

/**
 * The live examples section, one component for the home page and the GL JS page: a paper section,
 * a display heading and the Gallery (live map, flip-to-code, the list of examples).
 */
export function GallerySection({
  id,
  eyebrow,
  title,
  lead,
  beside,
}: {
  id: string;
  eyebrow: string;
  title: ReactNode;
  lead: ReactNode;
  /** the lead beside the heading (see SectionHeader) */
  beside?: boolean;
}) {
  return (
    <section
      id={id}
      className="ml-section ml-gallery-sec ml-fill-stack"
      data-theme="paper"
      data-nav-theme="light"
      aria-labelledby={`${id}-title`}
    >
      <div className="ml-container ml-container--wide">
        <SectionHeader size="display" beside={beside} id={`${id}-title`} eyebrow={eyebrow} title={title} lead={lead} />
        <Gallery />
      </div>
    </section>
  );
}
