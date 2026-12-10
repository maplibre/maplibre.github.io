import { Redirect, movedMetadata } from '@/components/site/Redirect';
import { links } from '@/content/links';
import { roadmap } from '@/content/site';

export function generateStaticParams() {
  return roadmap.projects.map((p) => ({ project: p.slug }));
}
export function generateMetadata({ params }: { params: { project: string } }) {
  return movedMetadata(`${links.roadmap}${params.project}/`);
}

/** Old /roadmap/<project>/ URL: forwards to the project's roadmap under About. */
export default function OldRoadmapProject({ params }: { params: { project: string } }) {
  return <Redirect to={`${links.roadmap}${params.project}/`} />;
}
