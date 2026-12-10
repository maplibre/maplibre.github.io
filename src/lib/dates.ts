/**
 * Date helpers with no content imports, so client components can use them without shipping the
 * generated news/people/roadmap/pages JSON that src/content/site.ts loads.
 */

/** A date as the guidelines write it: 1 October 2026 (or 1 Oct 2026 where space is tight). */
export function formatDate(iso: string, month: 'short' | 'long' = 'short') {
  return new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { year: 'numeric', month, day: 'numeric', timeZone: 'UTC' });
}
