/**
 * The newest of an IntersectionObserver batch's entries. One callback can carry several entries for
 * the same element, oldest first: a quick wheel or snap glide that leaves an element and comes back
 * delivers [left, back in view] together, so the first entry is stale. Observers that watch one
 * element read this one.
 */
export const latestEntry = (entries: IntersectionObserverEntry[]) => entries[entries.length - 1];
