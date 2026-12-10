import type { APIContext } from 'astro';
import { ogImage } from '@/lib/og';
import { projectBySlug, projects } from '@/content/projects';

export function getStaticPaths() {
  return projects.map((p) => ({ params: { slug: p.slug } }));
}

/** Each product's social image, at the same extensionless URL as before (1200 × 630 PNG). */
export function GET({ params }: APIContext) {
  const p = projectBySlug(params.slug ?? '');
  return ogImage(p?.name ?? 'MapLibre', p?.role ?? '', p?.accent);
}
