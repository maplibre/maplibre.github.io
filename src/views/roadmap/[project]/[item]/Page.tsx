import { Redirect, movedMetadata } from '@/components/site/Redirect';
import { links } from '@/content/links';
import { roadmap } from '@/content/site';

export function generateStaticParams() {
  return Object.values(roadmap.items)
    .filter((i) => i.project && i.slug)
    .map((i) => ({ project: i.project, item: i.slug }));
}
const target = (p: { project: string; item: string }) => `${links.roadmap}${p.project}/${p.item}/`;
export function generateMetadata({ params }: { params: { project: string; item: string } }) {
  return movedMetadata(target(params));
}

/** Old /roadmap/<project>/<item>/ URL: forwards to the item under About. */
export default function OldRoadmapItem({ params }: { params: { project: string; item: string } }) {
  return <Redirect to={target(params)} />;
}
