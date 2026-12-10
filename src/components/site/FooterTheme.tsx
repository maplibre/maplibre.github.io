'use client';

import { useEffect } from 'react';
import { usePathname } from '@/lib/navigation';
import { lastChildThroughIslands } from '@/lib/islands/dom';

/** The element before `el` in <main>, looking inside island wrappers (their last child). */
function previousThroughIslands(el: Element): HTMLElement | null {
  let prev =
    el.previousElementSibling ?? (el.parentElement?.tagName === 'ML-ISLAND' ? el.parentElement.previousElementSibling : null);
  while (prev?.tagName === 'ML-ISLAND') prev = prev.lastElementChild;
  return prev as HTMLElement | null;
}

/** dark, paper or light: the tone a section is painted in. */
function toneOf(el: HTMLElement): 'dark' | 'paper' | 'light' {
  const theme = el.dataset.theme ?? el.querySelector<HTMLElement>(':scope > [data-theme]')?.dataset.theme;
  if (theme === 'dark' || theme === 'paper' || theme === 'light') return theme;
  const nav = el.dataset.navTheme ?? el.querySelector('[data-nav-theme]')?.getAttribute('data-nav-theme');
  return nav === 'dark' ? 'dark' : 'light';
}

/**
 * The footer continues the last section of the page: navy after a dark section, light grey after a
 * grey (paper) one, white after a white one. The footnotes strip between them is skipped when finding
 * that section and takes the same tone, so footnotes and footer read as one block. It sets data-theme
 * for the colours and data-nav-theme so the top menu reads them correctly when it scrolls under them.
 */
export function FooterTheme() {
  const pathname = usePathname();
  useEffect(() => {
    const footer = document.querySelector<HTMLElement>('.ml-footer');
    const visible = (el: HTMLElement | null) => {
      while (el && el.getBoundingClientRect().height === 0) el = previousThroughIslands(el);
      return el;
    };
    // the last thing on the page that is painted (helpers that render nothing come after it)
    // (an empty island at the end, such as the section snapper, counts as nothing)
    const main = document.querySelector('main');
    let end = (main?.lastElementChild as HTMLElement | null) ?? null;
    while (end && end.tagName === 'ML-ISLAND' && !end.lastElementChild) end = end.previousElementSibling as HTMLElement | null;
    while (end?.tagName === 'ML-ISLAND') end = end.lastElementChild as HTMLElement | null;
    let last = visible(end);
    if (!footer || !last) return;
    const notes = last.classList.contains('ml-footnotes') ? last : null;
    if (notes) last = visible(previousThroughIslands(notes));
    // a wrapper (a product page's <div>) is not the section itself: use its last painted child
    while (last && !last.dataset.theme && /^(DIV|ML-ISLAND)$/.test(last.tagName) && last.lastElementChild) {
      const inner = visible(lastChildThroughIslands(last));
      if (!inner) break;
      last = inner;
    }
    if (!last) return;
    const tone = toneOf(last);
    for (const el of [footer, notes]) {
      if (!el) continue;
      el.dataset.theme = tone;
      el.dataset.navTheme = tone === 'dark' ? 'dark' : 'light';
    }
  }, [pathname]);
  return null;
}
