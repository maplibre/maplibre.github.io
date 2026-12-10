import { SectionBar } from '@/components/site/SectionNav';
import type { PageMetadata as Metadata } from '@/lib/seo';
import { DetailHero } from '@/components/site/DetailHero';
import Link from '@/components/ui/Link';
import { notFound } from '@/lib/navigation';
import { avatarFor, formatDate, postBySlug, posts } from '@/content/site';
import { Prose } from '@/components/content/Prose';
import { Avatar } from '@/components/content/Avatar';
import { ArrowLeft, ArrowRight } from '@/components/site/Icons';
import { newsPostHref } from '@/content/links';

export function generateStaticParams() {
  return posts.map((p) => ({ slug: p.slug }));
}
export function generateMetadata({ params }: { params: { slug: string } }): Metadata {
  const { slug } = params;
  const p = postBySlug(slug);
  if (!p) return {};
  return {
    title: p.title,
    description: p.summary,
    openGraph: { title: p.title, description: p.summary, type: 'article', images: p.image ? [p.image] : undefined },
  };
}

export default function PostPage({ params }: { params: { slug: string } }) {
  const { slug } = params;
  const p = postBySlug(slug);
  if (!p) notFound();
  const i = posts.indexOf(p);
  const newer = posts[i - 1];
  const older = posts[i + 1];
  const related = posts
    .filter((x) => x !== p && x.categories.some((c) => p.categories.some((pc) => pc.slug === c.slug)))
    .slice(0, 3);
  return (
    <>
      <SectionBar section="about" tone="light" />
      <article className="ml-post">
        <DetailHero
          eyebrow={p.categories[0]?.name ?? 'News'}
          title={p.title}
          meta={
            <>
              <time dateTime={p.date}>{formatDate(p.date, 'long')}</time>
              {p.authors.length > 0 && (
                <ul className="ml-post__authors" aria-label="Authors">
                  {p.authors.map((a) => (
                    <li key={a.slug}>
                      <Link href={`/about/${a.slug}/`}>
                        <Avatar src={avatarFor(a.slug)} name={a.name} size={28} />
                        {a.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </>
          }
        />
        <div className="ml-section ml-post__body" data-nav-theme="light">
          <div className="ml-container ml-container--text">
            {/* Posts more than two years old at build time may describe outdated APIs */}
            {Date.now() - new Date(p.date).getTime() > 2 * 365 * 24 * 3600 * 1000 && (
              <p className="ml-post__stale" role="note">
                This post is from {new Date(p.date).getFullYear()}. Versions, APIs and links may have changed since then. See the
                current <Link href="/developers/documentation/">documentation</Link>.
              </p>
            )}
            <Prose html={p.html} />
          </div>
        </div>
        <footer className="ml-section ml-post__foot" data-theme="paper" data-nav-theme="light">
          <div className="ml-container ml-container--text">
            <div className="ml-post__pager">
              {older ? (
                <Link href={newsPostHref(older.slug)} className="ml-post__pager-link">
                  <span className="ml-small ml-muted ml-post__pager-dir">
                    <ArrowLeft size={14} />
                    Older
                  </span>
                  <span>{older.title}</span>
                </Link>
              ) : (
                <span />
              )}
              {newer && (
                <Link href={newsPostHref(newer.slug)} className="ml-post__pager-link ml-post__pager-link--next">
                  <span className="ml-small ml-muted ml-post__pager-dir">
                    Newer
                    <ArrowRight size={14} />
                  </span>
                  <span>{newer.title}</span>
                </Link>
              )}
            </div>
            {related.length > 0 && (
              <>
                <h2 className="ml-h3" style={{ margin: '56px 0 16px' }}>
                  Related
                </h2>
                <ul className="ml-list-rows">
                  {related.map((r) => (
                    <li key={r.slug}>
                      <Link href={newsPostHref(r.slug)} className="ml-list-row">
                        <span className="ml-muted ml-small">{formatDate(r.date)}</span>
                        <span className="ml-list-row__title">{r.title}</span>
                        <span className="ml-list-row__meta">
                          <ArrowRight size={14} />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </footer>
      </article>
    </>
  );
}
