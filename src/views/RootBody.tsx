import type { ComponentType, ReactNode } from 'react';
import { NAV_THEME_SCRIPT } from '@/lib/navTheme';
import { PathnameContext } from '@/lib/navigation';
import { IslandPage } from '@/lib/islands/server';
import { TileCache } from '@/components/site/TileCache';
import { RevealOnce } from '@/components/site/RevealOnce';
import { Nav } from '@/components/site/Nav';
import { Spotlight } from '@/components/site/Spotlight';
import { Footer } from '@/components/site/Footer';
import { SiteSearch } from '@/components/site/SiteSearch';
import { latestPosts } from '@/content/site';

const ANALYTICS_DOMAIN = import.meta.env.PUBLIC_ANALYTICS_DOMAIN;
const ANALYTICS_SRC = import.meta.env.PUBLIC_ANALYTICS_SRC ?? 'https://plausible.io/js/script.js';

/** Everything inside <body> on every page. */
function RootBody({ children }: { children: ReactNode }) {
  return (
    <>
      {/* Cookieless analytics, enabled only when a domain is configured at build time (see src/lib/analytics.ts) */}
      {ANALYTICS_DOMAIN && <script defer data-domain={ANALYTICS_DOMAIN} src={ANALYTICS_SRC} />}
      <a href="#main" className="ml-skip-link">
        Skip to content
      </a>
      <Nav latest={latestPosts(1)[0]} />
      <SiteSearch posts={latestPosts(8).map((p) => ({ slug: p.slug, title: p.title }))} />
      <noscript>
        <style>{'[data-ready="false"]{visibility:visible!important}.nav[data-pending] .nav__bar{opacity:1!important}'}</style>
      </noscript>
      <main id="main">{children}</main>
      {/* Before the JavaScript loads, give the menu the colours of the section under it (the same
          probe Nav runs), so it never flashes grey ink over a dark hero. */}
      <script dangerouslySetInnerHTML={{ __html: NAV_THEME_SCRIPT }} />
      <TileCache />
      <RevealOnce />
      <Footer />
      <Spotlight />
    </>
  );
}

/**
 * The React tree of one page: the page body inside the root layout, with the current path and the
 * island counter provided to everything below. Astro pages render this, without a client directive;
 * the interactive parts hydrate as islands (src/lib/islands).
 *
 * Each view (`src/views/<route>/Page.tsx`) keeps the names of the Next.js App Router page contract on
 * purpose: a default export for the body, `metadata` or `generateMetadata({ params })` for the head,
 * `generateStaticParams()` for dynamic routes (the route's index.astro turns it into `getStaticPaths`),
 * and `notFound()` from `@/lib/navigation`. Keep these names; docs/ARCHITECTURE.md ("How a page is
 * built") describes the same flow. A view may export more for its shell (the home page's `headLinks`).
 */
export function PageRoot<P extends object>({
  pathname,
  view: View,
  props,
}: {
  pathname: string;
  view: ComponentType<P>;
  props: P;
}) {
  return (
    <IslandPage>
      <PathnameContext.Provider value={pathname}>
        <RootBody>
          <View {...props} />
        </RootBody>
      </PathnameContext.Provider>
    </IslandPage>
  );
}
