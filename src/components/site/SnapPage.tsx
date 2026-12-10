'use client';

import { useEffect } from 'react';
import { SectionSnap } from './SectionSnap';

/**
 * Turns a page into full-screen sections: every section is one browser window tall (base.css, the
 * `[data-snap]` rule) and the page moves a section per scroll step (SectionSnap). Scroll scenes that
 * are taller on purpose carry `data-scene`; an overview hero fills the first screen. A page hero
 * keeps its own height and the section after it (`.ml-snap-join`) fills the rest of the first screen:
 * `--ml-hero-end`, set here, is where the hero ends.
 */
export function SnapPage({ selector = 'main > section' }: { selector?: string }) {
  useEffect(() => {
    const hero = document.querySelector<HTMLElement>('main .ml-page-hero');
    const main = hero?.closest('main');
    if (!hero || !main) return;
    const set = () =>
      main.style.setProperty('--ml-hero-end', `${Math.round(hero.getBoundingClientRect().bottom + window.scrollY)}px`);
    const ro = new ResizeObserver(set);
    ro.observe(hero);
    set();
    return () => {
      ro.disconnect();
      main.style.removeProperty('--ml-hero-end');
    };
  }, []);
  return (
    <>
      <span data-snap hidden />
      <SectionSnap selector={selector} />
    </>
  );
}
