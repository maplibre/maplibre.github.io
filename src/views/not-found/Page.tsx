import type { PageMetadata as Metadata } from '@/lib/seo';
import Link from '@/components/ui/Link';
import { NullIsland } from '@/components/site/NullIsland';
import { NotFoundSearch } from '@/components/site/NotFoundSearch';
import { ButtonLink } from '@/components/ui';
import { ArrowRight } from '@/components/site/Icons';

// Next.js marked its not-found page noindex automatically; the same, written out. No canonical: the
// page is served for every unknown URL.
export const metadata: Metadata = { title: 'Page not found', robots: { index: false }, alternates: { canonical: null } };

const POPULAR = [
  { label: 'Get started', href: '/developers/quickstart/' },
  { label: 'MapLibre GL JS', href: '/products/gl-js/' },
  { label: 'MapLibre Native', href: '/products/native/' },
  { label: 'Documentation', href: '/developers/documentation/' },
  { label: 'News', href: '/about/news/' },
  { label: 'Sponsor MapLibre', href: '/sponsors/' },
];

export default function NotFound() {
  return (
    <section className="ml-page-hero ml-page-hero--split ml-nf" data-theme="dark" data-nav-theme="dark">
      <div className="ml-container ml-container--wide ml-nf__grid">
        <div className="ml-page-hero__inner">
          <p className="ml-eyebrow">Error 404</p>
          <h1 className="ml-page-hero__title">Page not found</h1>
          <p className="ml-lead">
            The link may be out of date, or the address mistyped. Search for what you need, or pick one of the pages below.
          </p>
          <div className="ml-btn-row">
            <NotFoundSearch />
            <ButtonLink href="/" variant="glass">
              Go to the home page
            </ButtonLink>
          </div>
          <nav className="ml-nf-links" aria-label="Popular pages">
            <p className="ml-small ml-muted">Popular pages</p>
            <ul>
              {POPULAR.map((l) => (
                <li key={l.href}>
                  <Link href={l.href}>
                    {l.label}
                    <ArrowRight size={14} />
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <NullIsland />
      </div>
    </section>
  );
}
