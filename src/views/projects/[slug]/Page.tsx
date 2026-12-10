import type { PageMetadata as Metadata } from '@/lib/seo';
import { projects } from '@/content/projects';

/**
 * Product pages moved from /projects/<slug>/ to /products/<slug>/. The static export has no server
 * redirects, so each old URL is a tiny page that forwards at once and tells search engines where
 * the page lives now.
 */
export function generateStaticParams() {
  return projects.map((p) => ({ slug: p.slug }));
}

export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const { slug } = params;
  return { title: 'Moved', robots: { index: false }, alternates: { canonical: `/products/${slug}/` } };
}

export default function MovedProduct({ params }: { params: { slug: string } }) {
  const { slug } = params;
  const to = `/products/${slug}/`;
  return (
    <section className="ml-section" data-nav-theme="light">
      <meta httpEquiv="refresh" content={`0; url=${to}`} />
      <div className="ml-container ml-container--wide">
        <h1 className="ml-h2">This page has moved</h1>
        <p className="ml-lead">
          It is now at <a href={to}>{to}</a>.
        </p>
      </div>
    </section>
  );
}
