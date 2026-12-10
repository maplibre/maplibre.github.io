/*
 * Privacy-friendly product analytics (Plausible-compatible, cookieless).
 * Off by default: set PUBLIC_ANALYTICS_DOMAIN (and optionally PUBLIC_ANALYTICS_SRC for a
 * self-hosted instance) at build time to enable the script in src/views/RootBody.tsx. `track` is a
 * safe no-op until then, so call sites never need to check.
 */
declare global {
  interface Window {
    plausible?: (event: string, options?: { props?: Record<string, string | number | boolean> }) => void;
  }
}

type AnalyticsEvent =
  | 'studio:code-copied'
  | 'studio:code-downloaded'
  | 'studio:get-code-opened'
  | 'studio:template-applied'
  | 'sponsor:contact-clicked';

export function track(event: AnalyticsEvent, props?: Record<string, string | number | boolean>) {
  try {
    window.plausible?.(event, props ? { props } : undefined);
  } catch {
    /* analytics must never break the page */
  }
}
