'use client';

/*
 * "How it fits together" on the Products page: the projects, platforms and data sources as one
 * stack diagram with a panel that explains the hovered or focused block. The file reads top down:
 * the items and how they relate (REL), the connectors (EDGES), the panel copy, the layout maths that
 * place the connectors, then ProductStack() itself. REL and EDGES are exported for
 * tests/product-stack.test.tsx.
 */

import Link from '@/components/ui/Link';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { projectBySlug, type ProjectSlug } from '@/content/projects';
import { example } from '@/content/links';
import { ArrowLink } from '@/components/ui';
import { ArrowRight } from '@/components/site/Icons';

type Platform = 'web' | 'ios' | 'android' | 'desktop' | 'embedded';
type Data = 'postgis' | 'pmtiles' | 'mbtiles';
type Item = ProjectSlug | Platform | Data;

const PLATFORMS: { id: Platform; label: string }[] = [
  { id: 'web', label: 'Web browsers' },
  { id: 'ios', label: 'iOS' },
  { id: 'android', label: 'Android' },
  { id: 'desktop', label: 'Desktop' },
  { id: 'embedded', label: 'Embedded' },
];
const NATIVE_PLATFORMS: Platform[] = ['ios', 'android', 'desktop', 'embedded'];
/** PMTiles last: it is the one GL JS can also read without Martin, so its line to the style runs round the right edge. */
const DATA: { id: Data; label: string }[] = [
  { id: 'postgis', label: 'PostGIS' },
  { id: 'mbtiles', label: 'MBTiles' },
  { id: 'pmtiles', label: 'PMTiles' },
];

/**
 * What each item works with. `need` = always part of the picture (a renderer always draws a Style
 * Specification style on its platforms); `opt` = optional (any tile source works; Martin and MLT are
 * one choice among several). Every project is independent, with its own releases and maintainers.
 * Facts behind the entries, from the product pages (content/projects.ts): Native "Renders the same
 * MapLibre Style Specification as GL JS", so a platform works with what its renderer works with; MLT
 * is "Supported in MapLibre GL JS, MapLibre Native and Martin". A style sets "what data to draw" through
 * its "Sources: vector, raster, ...", and MLT ("vector tile format") and Martin ("creates vector tiles")
 * are such sources, as is a PMTiles archive GL JS reads "straight from storage" (NOTE.pmtiles below).
 * PostGIS and MBTiles reach a style only through Martin.
 */
type Rel = { need: Item[]; opt: Item[] };
const GL_REL: Rel = { need: ['web', 'style-spec'], opt: ['tile-spec', 'martin', 'pmtiles'] };
const NATIVE_REL: Rel = { need: [...NATIVE_PLATFORMS, 'style-spec'], opt: ['tile-spec', 'martin'] };
/** A platform: its renderer and the style it always draws are needed; the renderer's options are optional. */
const onPlatform = (renderer: ProjectSlug, rel: Rel): Rel => ({ need: [renderer, 'style-spec'], opt: rel.opt });
const REL: Record<Item, Rel> = {
  'gl-js': GL_REL,
  native: NATIVE_REL,
  'style-spec': { need: ['gl-js', 'native'], opt: [] },
  'tile-spec': { need: [], opt: ['gl-js', 'native', 'martin', 'style-spec'] },
  martin: { need: [], opt: ['postgis', 'pmtiles', 'mbtiles', 'tile-spec', 'gl-js', 'native', 'style-spec'] },
  web: onPlatform('gl-js', GL_REL),
  ios: onPlatform('native', NATIVE_REL),
  android: onPlatform('native', NATIVE_REL),
  desktop: onPlatform('native', NATIVE_REL),
  embedded: onPlatform('native', NATIVE_REL),
  postgis: { need: [], opt: ['martin'] },
  pmtiles: { need: [], opt: ['martin', 'gl-js', 'style-spec'] },
  mbtiles: { need: [], opt: ['martin'] },
};
const ITEMS = Object.keys(REL) as Item[];
export { REL, EDGES };

/**
 * What an item works with, both ways: its own entries, plus (as optional) every item that lists it,
 * so hovering the Style Spec lights the platforms that draw it, as hovering a platform lights the Style Spec.
 * The panel lists only the item's own entries, so it stays short.
 */
export const relOf = (a: Item): Rel => {
  const own = [...REL[a].need, ...REL[a].opt];
  const back = ITEMS.filter((i) => i !== a && !own.includes(i) && (REL[i].need.includes(a) || REL[i].opt.includes(a)));
  return { need: REL[a].need, opt: [...REL[a].opt, ...back] };
};

/**
 * The connectors, upper end first: platforms to their renderer, renderers to the style, the style to
 * the tiles its sources name, and Martin to the data it serves. Tile Spec and Martin sit side by side
 * and are joined across the gap between them (`side`); the style's line to PMTiles runs down the right
 * edge, outside Martin (`outer`); it stands for reading PMTiles without Martin, so it stays quiet while
 * Martin itself is the active block (`bypass`).
 */
const EDGES: { a: Item; b: Item; side?: true; outer?: true; bypass?: Item }[] = [
  { a: 'web', b: 'gl-js' },
  ...NATIVE_PLATFORMS.map((p) => ({ a: p as Item, b: 'native' as Item })),
  { a: 'gl-js', b: 'style-spec' },
  { a: 'native', b: 'style-spec' },
  { a: 'style-spec', b: 'tile-spec' },
  { a: 'style-spec', b: 'martin' },
  { a: 'style-spec', b: 'pmtiles', outer: true, bypass: 'martin' },
  { a: 'tile-spec', b: 'martin', side: true },
  { a: 'martin', b: 'postgis' },
  { a: 'martin', b: 'pmtiles' },
  { a: 'martin', b: 'mbtiles' },
];

const LABEL = {
  'gl-js': 'MapLibre GL JS',
  native: 'MapLibre Native',
  'style-spec': 'Style Specification',
  'tile-spec': 'Tile Specification',
  martin: 'Martin',
  ...Object.fromEntries(PLATFORMS.map((p) => [p.id, p.label])),
  ...Object.fromEntries(DATA.map((d) => [d.id, d.label])),
} as Record<Item, string>;

/** Panel copy for the platform and data blocks (projects use their own description). */
const NOTE: Partial<Record<Item, { kicker: string; body: string; link?: { label: string; href: string } }>> = {
  web: { kicker: 'Platform', body: 'In every modern web browser, MapLibre GL JS draws the map with WebGL.' },
  ios: { kicker: 'Platform', body: 'On iOS, MapLibre Native draws the map with Metal.' },
  android: { kicker: 'Platform', body: 'On Android, MapLibre Native draws the map with OpenGL ES or Vulkan.' },
  desktop: { kicker: 'Platform', body: 'On desktop, MapLibre Native runs through its Qt bindings and in Node.js.' },
  embedded: { kicker: 'Platform', body: 'On embedded devices, MapLibre Native draws the same styles as everywhere else.' },
  postgis: { kicker: 'Your data', body: 'Martin serves PostGIS tables and functions as vector tiles, on the fly.' },
  pmtiles: {
    kicker: 'Your data',
    body: 'A single-file tile archive. Martin can serve it, or GL JS can read it straight from storage with the PMTiles protocol.',
    link: { label: 'PMTiles in GL JS', href: example('pmtiles-source-and-protocol') },
  },
  mbtiles: { kicker: 'Your data', body: 'An SQLite tile archive that Martin can serve.' },
};

const PROJECTS: ProjectSlug[] = ['gl-js', 'native', 'style-spec', 'tile-spec', 'martin'];
const isProject = (i: Item): i is ProjectSlug => (PROJECTS as Item[]).includes(i);

type State = 'self' | 'need' | 'opt' | 'off' | undefined;

/** One project block: links to its page; hover or focus makes it the active item. */
function Product({
  slug,
  className,
  children,
  state,
  onActive,
}: {
  slug: ProjectSlug;
  className?: string;
  children?: ReactNode;
  state: State;
  onActive: (i: Item) => void;
}) {
  const p = projectBySlug(slug)!;
  return (
    <Link
      href={`/products/${slug}/`}
      className={`ml-pfit__node ${className ?? ''}`}
      data-item={slug}
      data-state={state}
      style={{ ['--a' as string]: p.accent } as CSSProperties}
      onMouseEnter={() => onActive(slug)}
      onFocus={() => onActive(slug)}
    >
      <span className="ml-pfit__dot" aria-hidden />
      <span className="ml-pfit__name">{p.short}</span>
      <span className="ml-pfit__role">{p.role}</span>
      {children}
      <span className="ml-pfit__go" aria-hidden>
        <ArrowRight size={14} />
      </span>
    </Link>
  );
}

/** A platform or data block: focusable, so keyboard users can read its note in the panel too. */
function Block({ id, state, onActive }: { id: Platform | Data; state: State; onActive: (i: Item) => void }) {
  return (
    <li
      className="ml-pfit__block"
      data-item={id}
      data-state={state}
      tabIndex={0}
      onMouseEnter={() => onActive(id)}
      onFocus={() => onActive(id)}
    >
      {LABEL[id]}
    </li>
  );
}

/** The explanation beside the stack; shows the last hovered/focused item so its links stay reachable. */
function Panel({ active }: { active: Item | null }) {
  if (!active)
    return (
      <div className="ml-pfit__panel">
        <p className="ml-eyebrow">Explore the stack</p>
        <h3 className="ml-pfit__ptitle">Five products, one stack.</h3>
        <p className="ml-pfit__pbody">
          Hover over or focus any block to see what it works with. Data flows upwards: tiles are served, styled and then drawn on
          each platform. The products are independent, so you can use one or all five.
        </p>
        <ul className="ml-pfit__legend">
          <li data-kind="need">Always part of it</li>
          <li data-kind="opt">Optional, one choice among several</li>
          <li data-kind="off">Not used directly</li>
        </ul>
      </div>
    );
  const p = isProject(active) ? projectBySlug(active)! : undefined;
  const note = NOTE[active];
  const rel = REL[active];
  return (
    <div className="ml-pfit__panel" key={active} style={p ? ({ ['--a' as string]: p.accent } as CSSProperties) : undefined}>
      <p className="ml-eyebrow">{p ? p.role : note?.kicker}</p>
      <h3 className="ml-pfit__ptitle">{LABEL[active]}</h3>
      <p className="ml-pfit__pbody">{p ? p.description : note?.body}</p>
      {rel.need.length + rel.opt.length > 0 && (
        <ul className="ml-pfit__rels" aria-label="Works with">
          {rel.need.map((r) => (
            <li key={r} data-kind="need">
              {LABEL[r]} <span>Always</span>
            </li>
          ))}
          {rel.opt.map((r) => (
            <li key={r} data-kind="opt">
              {LABEL[r]} <span>Optional</span>
            </li>
          ))}
        </ul>
      )}
      <div className="ml-pfit__plinks">
        {p && <ArrowLink href={`/products/${p.slug}/`}>About {p.short}</ArrowLink>}
        {p && <ArrowLink href={p.docs[0].href}>{p.docs[0].label}</ArrowLink>}
        {note?.link && <ArrowLink href={note.link.href}>{note.link.label}</ArrowLink>}
      </div>
    </div>
  );
}

type Line = { id: string; d: string; state: 'need' | 'opt' | 'off' | undefined };

/**
 * The connectors, measured from the laid-out blocks so each line joins the two blocks it names at every
 * width. Uses offset boxes (not client rects) so a lifted, hovered block does not move its lines.
 * Lines whose block is hidden (the platforms row on narrow screens) are left out.
 */
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

function useLines(root: RefObject<HTMLDivElement | null>, active: Item | null, state: (i: Item) => State) {
  const [boxes, setBoxes] = useState<{ w: number; h: number; at: Partial<Record<Item, DOMRect>> }>({ w: 0, h: 0, at: {} });
  useIsoLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = () => {
      const at: Partial<Record<Item, DOMRect>> = {};
      el.querySelectorAll<HTMLElement>('[data-item]').forEach((n) => {
        if (!n.offsetWidth) return;
        let x = 0;
        let y = 0;
        for (let c: HTMLElement | null = n; c && c !== el; c = c.offsetParent as HTMLElement | null) {
          x += c.offsetLeft;
          y += c.offsetTop;
        }
        at[n.dataset.item as Item] = new DOMRect(x, y, n.offsetWidth, n.offsetHeight);
      });
      setBoxes({ w: el.offsetWidth, h: el.offsetHeight, at });
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [root]);

  const { at } = boxes;
  const edges = EDGES.filter((e) => at[e.a] && at[e.b]);
  // On phones the data blocks stack in Martin's column: Martin's lines then run down a spine and in from the left
  const data = DATA.map((d) => at[d.id]);
  const stacked = data.every((b, i) => b && b.x === data[0]!.x && (i === 0 || b.y > data[i - 1]!.y));
  const spine = (e: (typeof EDGES)[number]) => stacked && e.a === 'martin';
  const vertical = edges.filter((e) => !e.side && !e.outer && !spine(e));
  // Spread the ends along each block's edge, ordered by where the other end is, so lines do not stack
  const ends = new Map<string, number>();
  const mid = (i: Item) => at[i]!.x + at[i]!.width / 2;
  (Object.keys(at) as Item[]).forEach((item) => {
    (['top', 'bottom'] as const).forEach((side) => {
      const mine = vertical.filter((e) => (side === 'bottom' ? e.a : e.b) === item);
      const other = (e: (typeof EDGES)[number]) => (side === 'bottom' ? e.b : e.a);
      mine.sort((p, q) => mid(other(p)) - mid(other(q)));
      const span = Math.min(at[item]!.width * 0.5, 24 * (mine.length - 1));
      mine.forEach((e, i) => {
        const off = mine.length > 1 ? (i / (mine.length - 1) - 0.5) * span : 0;
        ends.set(`${e.a}>${e.b}:${side}`, mid(item) + off);
      });
    });
  });
  // Lines start and end a little inside their blocks (they are drawn underneath), so a lifted block keeps them
  const IN = 3;
  const path = (e: (typeof EDGES)[number], A: DOMRect, B: DOMRect, id: string) => {
    if (e.side) {
      const y = (Math.min(A.y + A.height, B.y + B.height) + Math.max(A.y, B.y)) / 2;
      return `M${A.x + A.width - IN} ${y} L${B.x + IN} ${y}`;
    }
    if (e.outer) {
      const x0 = A.x + A.width - 24;
      const y0 = A.y + A.height - IN;
      const X = Math.max(A.x + A.width, B.x + B.width) + 12;
      const y = B.y + B.height / 2;
      return `M${x0} ${y0} C${x0} ${y0 + 16} ${X} ${y0 + 4} ${X} ${y0 + 22} L${X} ${y - 10} Q${X} ${y} ${X - 10} ${y} L${B.x + B.width - IN} ${y}`;
    }
    if (spine(e)) {
      const x = A.x + 14;
      const y = B.y + B.height / 2;
      return `M${x} ${A.y + A.height - IN} L${x} ${y - 8} Q${x} ${y} ${x + 8} ${y} L${B.x + IN} ${y}`;
    }
    const x1 = ends.get(`${id}:bottom`)!;
    const y1 = A.y + A.height - IN;
    const x2 = ends.get(`${id}:top`)!;
    const y2 = B.y + IN;
    const k = (y2 - y1) / 2;
    return `M${x1} ${y1} C${x1} ${y1 + k} ${x2} ${y2 - k} ${x2} ${y2}`;
  };
  // Every connector is a declared relation (see EDGES), so one runs lit whenever both its blocks are lit
  // (unless it is a bypass of the active block): each lit block is then reached by a lit line, and no lit
  // line touches a block that is not lit
  const lit = (s: State) => s === 'self' || s === 'need' || s === 'opt';
  const lines: Line[] = edges.map((e) => {
    const id = `${e.a}>${e.b}`;
    const d = path(e, at[e.a]!, at[e.b]!, id);
    const st: Line['state'] = !active
      ? undefined
      : lit(state(e.a)) && lit(state(e.b)) && e.bypass !== active
        ? state(e.a) === 'opt' || state(e.b) === 'opt'
          ? 'opt'
          : 'need'
        : 'off';
    return { id, d, state: st };
  });
  return { w: boxes.w, h: boxes.h, lines };
}

/**
 * "How it fits together" on the Products page: the five projects as a column-aligned stack, from
 * the platforms a map runs on down to the data it is made from, with a panel that explains whichever
 * block is hovered or focused. Required links light solid, optional ones dashed, the rest go quiet.
 */
export function ProductStack() {
  const [active, setActive] = useState<Item | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const state = (i: Item): State => {
    if (!active) return undefined;
    if (i === active) return 'self';
    const rel = relOf(active);
    if (rel.need.includes(i)) return 'need';
    if (rel.opt.includes(i)) return 'opt';
    return 'off';
  };
  const on = (i: Item) => ({ state: state(i), onActive: setActive });
  const { w, h, lines } = useLines(root, active, state);
  // Tabbing out of the diagram and its panel, or Escape on a block, goes back to the start. Moving the mouse away
  // keeps the last block, so the pointer can travel round the diagram to the panel's links
  const leave = (e: FocusEvent<HTMLDivElement>) => {
    // only when focus moves to something else on the page: a click on the panel's text must keep it
    if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) setActive(null);
  };

  // Escape from the panel is ignored: resetting would remove the link that has focus
  const escape = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape' && !(e.target instanceof Element && e.target.closest('.ml-pfit__aside'))) setActive(null);
  };

  return (
    <div className="ml-pfit-wrap" onBlur={leave} onKeyDown={escape}>
      <div className="ml-pfit" ref={root} data-active={active ?? undefined}>
        <svg className="ml-pfit__lines" width={w} height={h} viewBox={`0 0 ${w || 1} ${h || 1}`} aria-hidden focusable="false">
          {/* quiet lines first, so lit ones are drawn on top where they cross */}
          {[...lines]
            .sort((p, q) => Number(p.state === 'need' || p.state === 'opt') - Number(q.state === 'need' || q.state === 'opt'))
            .map((l) => (
              <path key={l.id} d={l.d} data-edge={l.id} data-state={l.state} />
            ))}
        </svg>
        <div className="ml-pfit__band ml-pfit__band--platforms">
          <span className="ml-pfit__tier">Runs on</span>
          <ul className="ml-pfit__row ml-pfit__platforms" aria-label="Platforms">
            {PLATFORMS.map((pl) => (
              <Block key={pl.id} id={pl.id} {...on(pl.id)} />
            ))}
          </ul>
        </div>
        <div className="ml-pfit__band">
          <span className="ml-pfit__tier">Renders</span>
          <div className="ml-pfit__row">
            <Product slug="gl-js" className="ml-pfit__node--gl" {...on('gl-js')}>
              <span className="ml-pfit__chips">
                <span>Web</span>
              </span>
            </Product>
            <Product slug="native" className="ml-pfit__node--native" {...on('native')}>
              <span className="ml-pfit__chips">
                <span>iOS</span>
                <span>Android</span>
                <span>Desktop</span>
                <span>Embedded</span>
              </span>
            </Product>
          </div>
        </div>
        <div className="ml-pfit__band">
          <span className="ml-pfit__tier">Styled with</span>
          <div className="ml-pfit__row">
            <Product slug="style-spec" className="ml-pfit__node--wide" {...on('style-spec')} />
          </div>
        </div>
        <div className="ml-pfit__band">
          <span className="ml-pfit__tier">Tiles</span>
          <div className="ml-pfit__row ml-pfit__row--tiles">
            <Product slug="tile-spec" className="ml-pfit__node--half" {...on('tile-spec')}>
              <span className="ml-pfit__kind">Format</span>
            </Product>
            <Product slug="martin" className="ml-pfit__node--half" {...on('martin')}>
              <span className="ml-pfit__kind">Server</span>
            </Product>
          </div>
        </div>
        <div className="ml-pfit__band ml-pfit__band--data">
          <span className="ml-pfit__tier">Your data</span>
          <ul className="ml-pfit__row ml-pfit__data" aria-label="Data sources">
            {DATA.map((d) => (
              <Block key={d.id} id={d.id} {...on(d.id)} />
            ))}
          </ul>
        </div>
      </div>
      <div className="ml-pfit__aside" aria-live="polite">
        <Panel active={active} />
      </div>
    </div>
  );
}
