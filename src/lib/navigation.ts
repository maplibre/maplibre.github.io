import { createContext, useContext } from 'react';

/**
 * The current path, as next/navigation's usePathname gave it. Astro provides it to every page
 * render and to every island (src/lib/islands/shared.tsx), so server HTML and hydration agree.
 */
export const PathnameContext = createContext<string | null>(null);

export function usePathname(): string {
  const fromContext = useContext(PathnameContext);
  if (fromContext !== null) return fromContext;
  return typeof window === 'undefined' ? '/' : window.location.pathname;
}

/** The parts of next/navigation's router the site uses. Every page is a full page load. */
export function useRouter() {
  return {
    push: (href: string) => window.location.assign(href),
    replace: (href: string) => window.location.replace(href),
  };
}

/** next/navigation's notFound(). Astro only builds the paths getStaticPaths lists, so it never runs. */
export function notFound(): never {
  throw new Error('notFound(): this path is not built');
}
