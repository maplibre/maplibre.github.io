'use client';

import Link from '@/components/ui/Link';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from '@/lib/navigation';

import { SECTIONS, type SectionKey, type SectionPage } from '@/content/sections';

/**
 * Local sub-navigation for a multi-page section (Developers, About…), like Apple's per-technology
 * bar. Sits under the fixed site header; a spacer of the same tone makes the header match it.
 */
function SectionNav({
  title,
  home,
  pages,
  tone = 'dark',
}: {
  title: string;
  home: string;
  pages: readonly SectionPage[];
  tone?: 'light' | 'dark';
}) {
  const path = usePathname();
  const bar = useRef<HTMLElement>(null);
  // Like the site header, the bar takes the colour of whatever section is scrolling beneath it.
  const [live, setLive] = useState<'light' | 'dark'>(tone);
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      const el = bar.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const under = document
        .elementsFromPoint(window.innerWidth / 2, r.top + r.height / 2)
        .map((n) => n.closest<HTMLElement>('[data-nav-theme]'))
        .find((n) => n && !el.contains(n) && !n.closest('header'));
      setLive((under?.dataset.navTheme as 'light' | 'dark' | undefined) ?? tone);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(raf);
    };
  }, [path, tone]);
  // In a bar that scrolls sideways (narrow screens), bring the current page into view, and mark the
  // edges that have more links past them so they fade (data-more="start end").
  const links = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = links.current;
    if (!el) return;
    const mark = () => {
      const start = el.scrollLeft > 1;
      const end = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
      el.dataset.more = [start && 'start', end && 'end'].filter(Boolean).join(' ');
    };
    const current = el.querySelector<HTMLElement>('[aria-current="page"]');
    if (current && el.scrollWidth > el.clientWidth) {
      el.scrollLeft = current.offsetLeft - (el.clientWidth - current.offsetWidth) / 2;
    }
    mark();
    el.addEventListener('scroll', mark, { passive: true });
    window.addEventListener('resize', mark);
    return () => {
      el.removeEventListener('scroll', mark);
      window.removeEventListener('resize', mark);
    };
  }, [path]);
  const here = path.endsWith('/') ? path : `${path}/`;
  // Section pages own their sub-paths (a news post keeps "News" current); the home matches exactly.
  const isCurrent = (href: string) => here === href || (href !== home && here.startsWith(href));
  return (
    <>
      <div className="ml-devnav-spacer" data-tone={tone} data-nav-theme={tone} aria-hidden />
      <nav ref={bar} className="ml-pbar ml-devnav" data-tone={live} data-nav-theme={live} aria-label={title}>
        <div className="ml-container ml-container--wide ml-pbar__inner">
          <Link href={home} className="ml-pbar__name">
            {title}
          </Link>
          <div className="ml-pbar__links" ref={links}>
            {pages.map((p) => (
              <Link key={p.href} href={p.href} aria-current={isCurrent(p.href) ? 'page' : undefined}>
                {p.label}
              </Link>
            ))}
          </div>
        </div>
      </nav>
    </>
  );
}

/**
 * The bar of one of the site's sections (content/sections.ts). `tone` is the colour it starts in,
 * the tone of the page's hero; once the page runs it follows the section beneath it.
 */
export function SectionBar({ section, tone = 'light' }: { section: SectionKey; tone?: 'light' | 'dark' }) {
  const { title, home, pages } = SECTIONS[section];
  return <SectionNav title={title} home={home} pages={pages} tone={tone} />;
}
