import type { PageMetadata as Metadata } from '@/lib/seo';
import { GuidePage } from '@/components/brand/GuidePage';

export const metadata: Metadata = {
  title: 'Design guidelines',
  description:
    'The MapLibre design system: brand foundations, design tokens, colour, typography, layout, components, maps, motion, accessibility and writing.',
  alternates: { canonical: '/design-guidelines/' },
};

/** Foundations, the first part; the other parts are /design-guidelines/[part]/. */
export default function DesignGuidelinesPage() {
  return <GuidePage part="" />;
}
