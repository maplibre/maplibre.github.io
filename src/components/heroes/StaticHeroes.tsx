/**
 * Page-specific hero visuals that need no JavaScript: CSS-animated, server-rendered and identical
 * on server and client. Data comes from src/content so they stay accurate.
 */
import Link from '@/components/ui/Link';
import type { CSSProperties } from 'react';
import { STATUS_ORDER, formatDate, type NewsPost, type RoadmapProject } from '@/content/site';
import { newsPostHref } from '@/content/links';

const css = (v: Record<string, string | number>) => v as CSSProperties;

/** News — the three latest posts fanned out like a stack of papers. */
export function NewsStack({ posts }: { posts: NewsPost[] }) {
  return (
    <div className="ml-nstack">
      {posts.slice(0, 3).map((p, i) => (
        <Link key={p.slug} href={newsPostHref(p.slug)} className="ml-nstack__card" style={css({ '--i': i })}>
          <span className="ml-nstack__kind">{p.categories[0]?.name ?? 'News'}</span>
          <span className="ml-nstack__title">{p.title}</span>
          <span className="ml-nstack__date">{formatDate(p.date)}</span>
        </Link>
      ))}
    </div>
  );
}

/** Roadmap — every project's items by status, as animated stacked bars. */
export function RoadmapBars({ projects: list }: { projects: RoadmapProject[] }) {
  return (
    <div className="ml-rbars">
      {list.map((p, i) => {
        const total = STATUS_ORDER.reduce((n, s) => n + (p.counts[s] ?? 0), 0) || 1;
        return (
          <Link key={p.slug} href={`/about/roadmap/${p.slug}/`} className="ml-rbars__row" style={css({ '--i': i })}>
            <span className="ml-rbars__name">{p.name}</span>
            <span className="ml-rbars__bar">
              {STATUS_ORDER.map((s) => (
                <span
                  key={s}
                  className={`ml-rbars__seg ml-status--${s.toLowerCase().replace(/\s+/g, '-')}`}
                  style={{ flexGrow: p.counts[s] ?? 0 }}
                  title={`${s}: ${p.counts[s] ?? 0}`}
                />
              ))}
            </span>
            <span className="ml-rbars__n" style={css({ '--to': total })} data-n={total}>
              <span className="ml-rbars__nv">{total}</span>
            </span>
          </Link>
        );
      })}
    </div>
  );
}
