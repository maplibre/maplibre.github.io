'use client';

import Link from '@/components/ui/Link';
import { useId, useMemo, useState } from 'react';
import { ArrowRight } from '@/components/site/Icons';
import { matchesAll, SearchField, searchTerms } from '@/components/ui/SearchField';
import { ChipButton, ChipCount, Chips } from '@/components/ui/Chip';

interface PostRow {
  slug: string;
  href: string;
  title: string;
  date: string;
  /** Formatted on the server, so server and browser render the same text. */
  dateLabel: string;
  summary: string;
  category?: string;
}

/**
 * The news list: one year at a time (the newest first) with a search across every post. Every row
 * is in the HTML; rows outside the current year or search are hidden, so the page works without
 * JavaScript too (it then shows the newest year and the year links).
 */
export function PostBrowser({ posts }: { posts: PostRow[] }) {
  const years = useMemo(() => [...new Set(posts.map((p) => p.date.slice(0, 4)))], [posts]);
  const [year, setYear] = useState(years[0] ?? '');
  const [q, setQ] = useState('');
  const id = useId();
  const terms = searchTerms(q);
  const matches = (p: PostRow) => matchesAll(terms, `${p.title} ${p.summary} ${p.category ?? ''}`);
  const searching = terms.length > 0;
  const shown = posts.filter((p) => (searching ? matches(p) : p.date.startsWith(year)));

  return (
    <div className="ml-postlist">
      <div className="ml-postlist__tools">
        <SearchField id={`${id}-q`} label="Search news" placeholder="Search all news" value={q} onChange={setQ} />
        <Chips className="ml-postlist__years" role="group" label="Year">
          {years.map((y) => (
            <ChipButton key={y} pressed={!searching && y === year} disabled={searching} onClick={() => setYear(y)}>
              {y} <ChipCount>{posts.filter((p) => p.date.startsWith(y)).length}</ChipCount>
            </ChipButton>
          ))}
        </Chips>
      </div>

      <p className="ml-postlist__status" role="status">
        {searching
          ? `${shown.length} ${shown.length === 1 ? 'post' : 'posts'} match “${q.trim()}”`
          : `${shown.length} posts in ${year}`}
      </p>

      <ul className="ml-list-rows">
        {posts.map((p) => (
          <li key={p.slug} hidden={!shown.includes(p)}>
            <Link href={p.href} className="ml-postrow">
              <time dateTime={p.date} className="ml-postrow__date">
                {p.dateLabel}
              </time>
              <span className="ml-postrow__main">
                <span className="ml-postrow__title">{p.title}</span>
                {p.summary && <span className="ml-postrow__summary">{p.summary}</span>}
              </span>
              <span className="ml-postrow__meta">
                {p.category && <span className="ml-tag">{p.category}</span>}
                <ArrowRight size={14} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {shown.length === 0 && (
        <p className="ml-postlist__empty">
          No posts match. Try fewer words, or{' '}
          <button type="button" className="ml-postlist__clear" onClick={() => setQ('')}>
            clear the search
          </button>
          .
        </p>
      )}
    </div>
  );
}
