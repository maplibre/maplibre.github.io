import { defineMiddleware } from 'astro:middleware';

/**
 * React 19 in Next.js moved some tags a page renders in its body into <head>: the meta refresh
 * and canonical link of the moved-page stubs. Astro renders React inside <body>, so this does the
 * same move on every built page, keeping the old head and body exactly.
 */
const HOIST = /<meta http-equiv="refresh"[^>]*\/?>|<link rel="canonical"[^>]*\/?>/g;

export const onRequest = defineMiddleware(async (_ctx, next) => {
  const res = await next();
  if (!res.headers.get('content-type')?.includes('text/html')) return res;
  const html = await res.text();
  const bodyAt = html.indexOf('<body');
  const body = html.slice(bodyAt);
  const tags = body.match(HOIST);
  if (!tags) return new Response(html, res);
  const head = html.slice(0, bodyAt).replace('</head>', `${tags.join('')}</head>`);
  return new Response(head + body.replace(HOIST, ''), res);
});
