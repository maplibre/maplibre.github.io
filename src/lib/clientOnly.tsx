import { lazy, Suspense, useEffect, useState, type ComponentProps, type ComponentType } from 'react';

/**
 * A component that is only loaded and rendered in the browser, after the page has mounted: the
 * same behaviour as next/dynamic with `ssr: false`. On the server, and before mount, it renders
 * nothing.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- any component type, as with next/dynamic
export function clientOnly<C extends ComponentType<any>>(load: () => Promise<C>) {
  const Lazy = lazy(() => load().then((c) => ({ default: c })));
  function ClientOnly(props: ComponentProps<C>) {
    const [mounted, setMounted] = useState(false);
    useEffect(() => setMounted(true), []);
    if (!mounted) return null;
    return (
      <Suspense fallback={null}>
        <Lazy {...props} />
      </Suspense>
    );
  }
  return ClientOnly;
}
