import type { ComponentType } from 'react';
import { hydrateRoot } from 'react-dom/client';
import { heavy, islands } from 'virtual:ml-islands';
import { deserialize, referencedIds, type Json } from './serialize';
import { IslandProviders, type SharedValues } from './shared';

type Props = Record<string, unknown>;

/** Loads a client component by island id ("src/path/File.tsx#Export"). */
async function load(id: string): Promise<ComponentType<Props>> {
  const [file, name] = id.split('#');
  const importer = islands[file];
  if (!importer) throw new Error(`islands: ${file} is not a client module`);
  const mod = (await importer()) as Record<string, ComponentType<Props>>;
  return mod[name];
}

/** Islands React has taken over (hydrateRoot called): from then on React handles their events. */
const hydrated = new WeakSet<HTMLElement>();

/** Hydrates one island with the props and shared values the server rendered it with. */
async function hydrate(el: HTMLElement) {
  const id = el.dataset.id!;
  const payload = JSON.parse(el.dataset.props ?? '{}') as Json;
  const shared = JSON.parse(el.dataset.shared ?? '{}') as SharedValues;
  const ids = [id, ...referencedIds(payload)];
  const comps = new Map(await Promise.all(ids.map(async (i) => [i, await load(i)] as const)));
  const props = deserialize(payload, (i) => comps.get(i)!) as Props;
  const Root = comps.get(id)!;
  hydrateRoot(
    el,
    <IslandProviders values={shared}>
      <Root {...props} />
    </IslandProviders>,
    { identifierPrefix: el.dataset.prefix },
  );
  hydrated.add(el);
}

/**
 * When each island hydrates. Islands on or near the screen, and islands that render nothing (they
 * only run effects: tile cache, reveal-on-scroll, footer tone…), hydrate at once. The others hydrate
 * as they come within one screen of the viewport, like Astro's client:visible, or as soon as the
 * visitor focuses or presses inside one. This keeps work, memory and event listeners off the page
 * until they are needed, and lets the hero map start first.
 */
const started = new WeakMap<HTMLElement, Promise<void>>();
const start = (el: HTMLElement) => {
  let p = started.get(el);
  if (!p) {
    p = hydrate(el).catch((e) => console.error(e));
    started.set(el, p);
  }
  return p;
};

const MARGIN = 1; // screens around the viewport that count as near
const near = (el: HTMLElement) => {
  const vh = window.innerHeight;
  return [...el.children].some((c) => {
    const r = c.getBoundingClientRect();
    return r.bottom > -MARGIN * vh && r.top < (1 + MARGIN) * vh;
  });
};

// The wrapper has no box of its own (display: contents), so watch its children
const owner = new Map<Element, HTMLElement>();
const io = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const el = owner.get(e.target);
      if (!el) continue;
      for (const c of el.children) io.unobserve(c);
      start(el);
    }
  },
  { rootMargin: `${MARGIN * 100}% 0px` },
);

for (const el of document.querySelectorAll<HTMLElement>('ml-island')) {
  const empty = el.children.length === 0 || [...el.children].every((c) => c.getBoundingClientRect().height === 0);
  if (empty || near(el)) start(el);
  else
    for (const c of el.children) {
      owner.set(c, el);
      io.observe(c);
    }
}
// Then, once the page is idle, the light islands still waiting hydrate one by one, so most controls
// work even if the visitor jumps straight to them (a link to #section, a fast scroll and click).
// Islands that start a map or a 3D scene (their module, or a component passed to them in props) are
// left out: fetching maplibre-gl or three.js for a part of the page nobody has scrolled to costs
// every visitor hundreds of KB. They still hydrate as they come within a screen of the viewport, or
// at once when focused or pressed (below), so keyboard and pointer users reach every control.
// Safari has no requestIdleCallback: fall back to a short timeout there
const idle = (fn: () => void) =>
  typeof window.requestIdleCallback === 'function' ? window.requestIdleCallback(fn, { timeout: 2000 }) : setTimeout(fn, 200);
const heaviness = new WeakMap<HTMLElement, boolean>();
const isHeavy = (el: HTMLElement) => {
  let h = heaviness.get(el);
  if (h === undefined) {
    const ids = [el.dataset.id!, ...referencedIds(JSON.parse(el.dataset.props ?? '{}') as Json)];
    h = ids.some((i) => heavy.has(i.split('#')[0]));
    heaviness.set(el, h);
  }
  return h;
};
const rest = () => {
  const next = [...owner.values()].find((el) => !started.has(el) && !isHeavy(el));
  if (!next) return;
  for (const c of next.children) io.unobserve(c);
  start(next);
  idle(rest);
};
window.addEventListener('load', () => window.setTimeout(() => idle(rest), 3000), { once: true });
// A visitor who reaches an island some other way (keyboard, find in page, a screen reader or voice
// control activating it with a bare click) wakes it at once
const islandOf = (e: Event) => (e.target as Element | null)?.closest?.('ml-island') as HTMLElement | null;
for (const type of ['focusin', 'pointerdown', 'click'] as const)
  document.addEventListener(
    type,
    (e) => {
      const el = islandOf(e);
      if (!el) return;
      const p = start(el);
      // A press on a script-only button (Enter and Space on a button arrive as a click too) that
      // lands while its island is still static HTML would be lost: press it again once hydrated.
      // Links, summaries and submit buttons already did their native work, so they are not repeated.
      // Repeated once, and only if hydration succeeded: the repeat then reaches React (hydrated), and
      // a failed import leaves the island static, where repeating would only loop.
      if (type !== 'click' || hydrated.has(el)) return;
      const btn = (e.target as Element).closest?.('button[type="button"]') as HTMLButtonElement | null;
      if (btn && el.contains(btn))
        void p.then(() => requestAnimationFrame(() => hydrated.has(el) && btn.isConnected && !btn.disabled && btn.click()));
    },
    { capture: true, passive: true },
  );
