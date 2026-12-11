'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowRight } from '@/components/site/Icons';

export interface WritingRow {
  slug: string;
  href: string;
  date: string;
  title: string;
}

const PER_PAGE = 5;
/** The page is kept in the URL hash, so Back from a post and a reload return to it. */
const HASH = /^#writing-page-(\d+)$/;

/** Page 1 is the bare URL; any other page is #writing-page-N (replacing any other fragment). */
function writeHash(n: number) {
  const { pathname, search, hash } = window.location;
  const want = n === 1 ? '' : `#writing-page-${n}`;
  if (hash !== want) window.history.replaceState(window.history.state, '', pathname + search + want);
}

/**
 * A person's posts, PER_PAGE at a time. The server HTML lists every post (so all of them are
 * reachable without JavaScript); once hydrated, rows outside the current page are hidden and a
 * pager (previous, page numbers, next) appears when there is more than one page.
 */
export function WritingList({ rows, label }: { rows: WritingRow[]; label: string }) {
  const [enhanced, setEnhanced] = useState(false);
  const [page, setPage] = useState(1);
  // Set by a visitor's page change: only then is the change announced and the list scrolled to
  const [moved, setMoved] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const pages = Math.max(1, Math.ceil(rows.length / PER_PAGE));

  useEffect(() => {
    // The page in the URL (Back from a post, a reload, an edited or followed #writing-page-N)
    const fromHash = (initial: boolean) => {
      const m = HASH.exec(window.location.hash);
      // Another fragment (a footnote, say) leaves the page as it is; no fragment is page 1
      if (!m && !initial && window.location.hash) return;
      const n = Math.min(pages, Math.max(1, Number(m?.[1] ?? 1)));
      setPage(n);
      if (m) {
        writeHash(n);
        // Back to a post's list: the browser restored the scroll of the full list, which just got
        // shorter. Only when that left the list wholly above the viewport, never when the reader
        // is above it (in the bio, say)
        requestAnimationFrame(() => {
          const list = listRef.current;
          if (list && list.getBoundingClientRect().bottom < 0) list.scrollIntoView?.({ block: 'start' });
        });
      }
    };
    fromHash(true);
    setEnhanced(true);
    const onHash = () => fromHash(false);
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [pages]);

  useEffect(() => {
    // A shorter page can leave the list above the viewport: bring its top back into view, then
    // keep the pager (and the button that has focus) on screen
    const list = listRef.current;
    if (!moved || !list || list.getBoundingClientRect().top >= 0) return;
    list.scrollIntoView?.({ block: 'start' });
    navRef.current?.scrollIntoView?.({ block: 'nearest' });
  }, [moved, page]);

  const paged = enhanced && pages > 1;
  const go = (n: number) => {
    const next = Math.min(pages, Math.max(1, n));
    if (next === page) return;
    setPage(next);
    setMoved(true);
    writeHash(next);
  };

  return (
    <>
      <ul className="ml-list-rows ml-writing-list" ref={listRef}>
        {rows.map((r, i) => (
          <li key={r.slug} hidden={paged && Math.floor(i / PER_PAGE) + 1 !== page}>
            <a href={r.href} className="ml-list-row">
              <span className="ml-muted ml-small">{r.date}</span>
              <span className="ml-list-row__title">{r.title}</span>
              <span className="ml-list-row__meta">
                <ArrowRight size={14} />
              </span>
            </a>
          </li>
        ))}
      </ul>
      {paged && (
        <nav className="ml-pager" ref={navRef} aria-label={`Pages of ${label.charAt(0).toLowerCase()}${label.slice(1)}`}>
          {/* aria-disabled, not disabled: focus stays on the button at the first or last page */}
          <button type="button" data-dir="prev" aria-disabled={page === 1} onClick={() => go(page - 1)}>
            <span aria-hidden>←</span> Previous
          </button>
          <ol>
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <li key={n}>
                <button
                  type="button"
                  data-page={n}
                  aria-current={n === page ? 'page' : undefined}
                  aria-label={`Page ${n}`}
                  onClick={() => go(n)}
                >
                  {n}
                </button>
              </li>
            ))}
          </ol>
          <button type="button" data-dir="next" aria-disabled={page === pages} onClick={() => go(page + 1)}>
            Next <span aria-hidden>→</span>
          </button>
          <p className="ml-sr-only" role="status">
            {moved ? `Page ${page} of ${pages}` : ''}
          </p>
        </nav>
      )}
    </>
  );
}
