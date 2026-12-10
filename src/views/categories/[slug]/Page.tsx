import { Redirect, movedMetadata } from '@/components/site/Redirect';
import { newsCategoryHref } from '@/content/links';
import { categories } from '@/content/site';

export function generateStaticParams() {
  return categories.map((c) => ({ slug: c.slug }));
}
export function generateMetadata({ params }: { params: { slug: string } }) {
  return movedMetadata(newsCategoryHref(params.slug));
}

/** Old /categories/<slug>/ URL: forwards to the news category under About. */
export default function OldCategory({ params }: { params: { slug: string } }) {
  return <Redirect to={newsCategoryHref(params.slug)} />;
}
