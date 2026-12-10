/**
 * GSAP and its ScrollTrigger plugin for the exploded-view section, loaded on demand. Plain module
 * (no 'use client'): it is bundled with the ExplodedSection island that calls it.
 */
import { useEffect, useState } from 'react';
import type GsapDefault from 'gsap';
import type { ScrollTrigger as ScrollTriggerT } from 'gsap/ScrollTrigger';

/** GSAP with ScrollTrigger registered. */
export type Gsap = { gsap: typeof GsapDefault; ScrollTrigger: typeof ScrollTriggerT };

/** GSAP is only needed once the section is near, so it stays out of the page's first load. */
let gsapReady: Promise<Gsap> | null = null;
const loadGsap = () =>
  (gsapReady ??= Promise.all([import('gsap'), import('gsap/ScrollTrigger')]).then(([g, st]) => {
    g.default.registerPlugin(st.ScrollTrigger);
    return { gsap: g.default, ScrollTrigger: st.ScrollTrigger };
  }));

/** GSAP once `near` has been true and the library has loaded; null until then. Loads it once per page. */
export function useGsap(near: boolean) {
  const [anim, setAnim] = useState<Gsap | null>(null);
  useEffect(() => {
    if (!near || anim) return;
    let live = true;
    void loadGsap().then((g) => live && setAnim(g));
    return () => {
      live = false;
    };
  }, [near, anim]);
  return anim;
}
