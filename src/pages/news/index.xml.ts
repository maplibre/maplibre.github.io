import { posts } from '@/content/site';
import { newsPostHref } from '@/content/links';
import { SITE_URL as SITE } from '@/lib/seo';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** The news feed (RSS 2.0) at /news/index.xml, the address subscribers of the previous site use. */
export function GET() {
  const items = posts
    .slice(0, 50)
    .map((p) => {
      const url = SITE + newsPostHref(p.slug);
      return [
        '<item>',
        `<title>${esc(p.title)}</title>`,
        `<link>${url}</link>`,
        `<guid>${url}</guid>`,
        `<pubDate>${new Date(`${p.date}T12:00:00Z`).toUTCString()}</pubDate>`,
        ...p.categories.map((c) => `<category>${esc(c.name)}</category>`),
        `<description>${esc(p.summary ?? '')}</description>`,
        '</item>',
      ].join('');
    })
    .join('\n');
  const xml = `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>MapLibre News</title>
<link>${SITE}/about/news/</link>
<atom:link href="${SITE}/news/index.xml" rel="self" type="application/rss+xml" />
<description>Newsletters, releases and announcements from MapLibre.</description>
<language>en</language>
${items}
</channel>
</rss>
`;
  return new Response(xml, { headers: { 'content-type': 'application/rss+xml; charset=utf-8' } });
}
