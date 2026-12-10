import type { PageMetadata as Metadata } from '@/lib/seo';
import Link from '@/components/ui/Link';

// The canonical goes in the head (lib/seo.ts), which gives every page exactly one
export const metadata: Metadata = { title: 'Products', robots: { index: false }, alternates: { canonical: '/products/' } };

/** /explore/ moved to /products/ — static export can't redirect server-side, so this page forwards. */
export default function ExploreMoved() {
  return (
    <section className="ml-section" data-nav-theme="light" style={{ paddingTop: 'calc(var(--ml-nav-height) + 64px)' }}>
      <meta httpEquiv="refresh" content="0; url=/products/" />
      <div className="ml-container ml-container--wide">
        <h1 className="ml-h2">This page has moved</h1>
        <p>
          Products now live at <Link href="/products/">/products/</Link>.
        </p>
      </div>
    </section>
  );
}
