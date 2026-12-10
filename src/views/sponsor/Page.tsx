import type { PageMetadata as Metadata } from '@/lib/seo';
import Link from '@/components/ui/Link';

export const metadata: Metadata = { title: 'Sponsor', robots: { index: false }, alternates: { canonical: '/sponsors/' } };

/** Short alias for /sponsors/ (static export: meta refresh instead of a server redirect). */
export default function SponsorAlias() {
  return (
    <section className="ml-page-hero" data-theme="light" data-nav-theme="light">
      <meta httpEquiv="refresh" content="0; url=/sponsors/" />
      <div className="ml-container ml-container--wide">
        <h1 className="ml-h2">Sponsors</h1>
        <p className="ml-lead">
          Redirecting to <Link href="/sponsors/">Sponsors</Link>…
        </p>
      </div>
    </section>
  );
}
