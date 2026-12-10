import { Redirect, movedMetadata } from '@/components/site/Redirect';
import { links } from '@/content/links';

export const metadata = movedMetadata(links.news);

/** Old /news/ URL: News now lives under About. */
export default function OldNews() {
  return <Redirect to={links.news} />;
}
