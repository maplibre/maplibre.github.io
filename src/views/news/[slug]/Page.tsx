import { Redirect, movedMetadata } from '@/components/site/Redirect';
import { newsPostHref } from '@/content/links';
import { posts } from '@/content/site';

export function generateStaticParams() {
  return posts.map((p) => ({ slug: p.slug }));
}
export function generateMetadata({ params }: { params: { slug: string } }) {
  return movedMetadata(newsPostHref(params.slug));
}

/** Old /news/<slug>/ URL: forwards to the post under About. */
export default function OldPost({ params }: { params: { slug: string } }) {
  return <Redirect to={newsPostHref(params.slug)} />;
}
