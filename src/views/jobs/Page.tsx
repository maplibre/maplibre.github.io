import type { PageMetadata as Metadata } from '@/lib/seo';
import Link from '@/components/ui/Link';

export const metadata: Metadata = { title: 'Jobs', robots: { index: false }, alternates: { canonical: '/about/jobs/' } };

/** Jobs moved under About; old links land here (static export: meta refresh instead of a server redirect). */
export default function JobsAlias() {
  return (
    <section className="ml-page-hero" data-theme="light" data-nav-theme="light">
      <meta httpEquiv="refresh" content="0; url=/about/jobs/" />
      <div className="ml-container ml-container--wide">
        <h1 className="ml-h2">Jobs</h1>
        <p className="ml-lead">
          Redirecting to <Link href="/about/jobs/">Jobs</Link>…
        </p>
      </div>
    </section>
  );
}
