import { Redirect, movedMetadata } from '@/components/site/Redirect';
import { links } from '@/content/links';

export const metadata = movedMetadata(links.roadmap);

/** Old /roadmap/ URL: the roadmap now lives under About. */
export default function OldRoadmap() {
  return <Redirect to={links.roadmap} />;
}
