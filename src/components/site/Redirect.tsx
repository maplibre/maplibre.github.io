import Link from '@/components/ui/Link';
import type { PageMetadata as Metadata } from '@/lib/seo';

/** Metadata for a moved page: keep it out of search and point crawlers at the new URL. */
export const movedMetadata = (to: string): Metadata => ({
  title: 'Moved',
  robots: { index: false, follow: true },
  alternates: { canonical: to },
});

/**
 * Static-export stand-in for a 301: old URLs (shared links, search results) forward to their new
 * home immediately, with a visible link if refresh is blocked.
 */
export function Redirect({ to }: { to: string }) {
  return (
    <>
      <meta httpEquiv="refresh" content={`0;url=${to}`} />
      <section className="ml-section" data-nav-theme="light">
        <div className="ml-container ml-container--text">
          <p className="ml-lead">
            This page has moved to <Link href={to}>{to}</Link>.
          </p>
        </div>
      </section>
    </>
  );
}
