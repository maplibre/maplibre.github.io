import { Section, SectionHeader } from '@/components/ui';
import { SectionCards } from '@/components/site/SectionCards';

/**
 * "Keep exploring" band above the footer of About sub-pages: the related pages as cards (from the
 * About menu data), so Mission, Leadership and Governance always link to each other.
 */
export function AboutNext({
  pages,
  theme = 'paper',
}: {
  pages: ('Mission' | 'Leadership' | 'Governance' | 'News' | 'Roadmap')[];
  /** Pick the opposite of the section above, so the band reads as its own step. */
  theme?: 'paper' | 'light';
}) {
  return (
    <Section theme={theme} width="wide" className="ml-about-next">
      <SectionHeader eyebrow="Keep exploring" title="More about MapLibre." />
      <SectionCards group="About" only={pages} layout="row" />
    </Section>
  );
}
