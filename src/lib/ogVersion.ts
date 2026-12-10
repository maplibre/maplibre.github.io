import { createHash } from 'node:crypto';

/**
 * The cache-busting query on og:image URLs. Next.js used a hash of the image; this is a short hash
 * of the image's path and VERSION, so it changes only when VERSION is bumped: bump it whenever the
 * OG images change. The image URL path is the one Next.js served; only this query string differs.
 */
const VERSION = '0.1.0';
export const ogVersion = (path: string) => createHash('sha1').update(`${VERSION}:${path}`).digest('hex').slice(0, 16);
