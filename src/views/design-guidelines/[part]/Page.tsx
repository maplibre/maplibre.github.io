import type { PageMetadata as Metadata } from '@/lib/seo';
import { notFound } from '@/lib/navigation';
import { GuidePage } from '@/components/brand/GuidePage';
import { GROUPS, partHref } from '@/content/designGuidelines';

export function generateStaticParams() {
  return GROUPS.filter((g) => g.slug).map((g) => ({ part: g.slug }));
}
export function generateMetadata({ params }: { params: { part: string } }): Metadata {
  const { part } = params;
  const g = GROUPS.find((x) => x.slug === part);
  return g
    ? {
        title: `${g.title} · Design guidelines`,
        description: `MapLibre design guidelines: ${g.title.toLowerCase()}.`,
        alternates: { canonical: partHref(g.slug) },
      }
    : {};
}

export default function GuidePartPage({ params }: { params: { part: string } }) {
  const { part } = params;
  if (!GROUPS.some((g) => g.slug === part && part)) notFound();
  return <GuidePage part={part} />;
}
