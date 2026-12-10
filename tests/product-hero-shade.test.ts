import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import * as hero from '../src/components/product/ProductHero';

/**
 * The pinned product hero keeps its copy on screen while the visual grows up under it, with a dark
 * shade (.ml-phero__sticky::before) between them. The visual's top sits at (1 - p) * start, where
 * start is the copy's bottom edge plus GAP (ProductHero measures it), so the visual first reaches
 * the buttons at p = GAP / start: about 0.05 of the scroll. The shade used to ramp in over the first
 * third of the scroll (opacity p * 3), so there it was under a fifth dark and the buttons and tagline
 * sat over a bright map. The shade must be fully dark by then, still clear at the page top once the
 * copy is measured, and fully dark before it is measured. The pixel check is
 * scripts/check-phero-contrast.mjs; tests/product-hero-measure.test.tsx checks ProductHero writes
 * the variables.
 */
const raw = readFileSync(path.resolve(__dirname, '../src/styles/product.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const tokens = readFileSync(path.resolve(__dirname, '../src/styles/tokens.css'), 'utf8');
/** The first (motion, non-media) rule for a selector. */
const rule = (sel: string) => new RegExp(`(?:^|\\})\\s*${sel.replace(/[.:()]/g, '\\$&')}\\s*\\{([^}]*)\\}`).exec(raw)?.[1] ?? '';
const decl = (body: string, prop: string) => new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+);`).exec(body)?.[1].trim() ?? '';
const shade = rule('.ml-phero__sticky::before');
const opacityExpr = decl(shade, 'opacity');

/**
 * Evaluates the CSS opacity expression for a scroll progress p and the custom properties ProductHero
 * sets. Only numbers, + - * /, parentheses, commas, calc() min() max() are accepted; anything else throws.
 */
function shadeOpacity(p: number, vars: Record<string, number>) {
  const e = opacityExpr.replace(/var\(\s*(--[\w-]+)\s*(?:,\s*([^()]+))?\)/g, (_, name: string, fallback?: string) => {
    if (name === '--p') return String(p);
    if (name in vars) return String(vars[name]);
    if (fallback !== undefined) return fallback.trim();
    throw new Error(`unset ${name}`);
  });
  // a small recursive-descent evaluator: no dynamic code
  const toks = e.match(/calc|min|max|[\d.]+(?:e-?\d+)?|[-+*/(),]/g) ?? [];
  if (toks.join('') !== e.replace(/\s+/g, '')) throw new Error(`cannot evaluate: ${opacityExpr}`);
  let i = 0;
  const peek = () => toks[i];
  const take = (t?: string) => {
    const v = toks[i++];
    if (t !== undefined && v !== t) throw new Error(`expected ${t}, got ${v} in ${opacityExpr}`);
    return v;
  };
  const atom = (): number => {
    const t = take();
    if (t === '(') {
      const v = sum();
      take(')');
      return v;
    }
    if (t === '-') return -atom();
    if (t === 'calc' || t === 'min' || t === 'max') {
      take('(');
      const args = [sum()];
      while (peek() === ',') {
        take();
        args.push(sum());
      }
      take(')');
      return t === 'calc' ? args[0] : t === 'min' ? Math.min(...args) : Math.max(...args);
    }
    if (t !== undefined && /^[\d.]/.test(t)) return Number(t);
    throw new Error(`unexpected ${t} in ${opacityExpr}`);
  };
  const prod = (): number => {
    let v = atom();
    while (peek() === '*' || peek() === '/') v = take() === '*' ? v * atom() : v / atom();
    return v;
  };
  function sum(): number {
    let v = prod();
    while (peek() === '+' || peek() === '-') v = take() === '+' ? v + prod() : v - prod();
    return v;
  }
  const v = sum();
  if (i !== toks.length) throw new Error(`trailing input in ${opacityExpr}`);
  return Math.min(1, Math.max(0, v));
}

describe('product hero shade: fully dark before the visual reaches the copy', () => {
  it('ProductHero exports the measured variables and the gap it starts the visual at', () => {
    expect(typeof hero.shadeVars).toBe('function');
    expect(hero.GAP).toBeGreaterThan(0);
    expect(opacityExpr).toMatch(/var\(--p\)/);
  });
  it("the visual's top is at (1 - p) * --start, at every width (the meet point below depends on it)", () => {
    const visuals = [...raw.matchAll(/\.ml-phero__visual\s*\{([^}]*)\}/g)].map((m) => decl(m[1], 'transform')).filter(Boolean);
    expect(visuals.length).toBeGreaterThan(1);
    for (const t of visuals)
      if (t !== 'none') expect(t).toMatch(/^translateY\(calc\(\(1 - var\(--p\)\) \* var\(--start, [^)]+\)\)\) scale\(/);
    expect(decl(rule('.ml-phero__visual'), 'transform-origin')).toBe('50% 0');
  });
  // start (copy bottom + GAP) seen at 320 to 1440 px wide, with room either side
  for (const start of [260, 360, 460, 560, 660, 760, 900, 1100]) {
    it(`start ${start}px: clear at the page top, fully dark by the time the visual reaches the buttons`, () => {
      const vars = hero.shadeVars(start);
      expect(shadeOpacity(0, vars)).toBe(0);
      const meet = hero.GAP / start; // the visual's top meets the copy's bottom edge
      // every scroll position from there on, the shade is fully dark
      for (let p = meet; p <= 1; p += 0.005) expect(shadeOpacity(p, vars), `p=${p.toFixed(3)}`).toBeGreaterThanOrEqual(0.999);
      expect(shadeOpacity(1, vars)).toBe(1);
    });
  }
  it('before ProductHero has measured the copy, the shade is fully dark at every progress and covers all the copy', () => {
    for (const p of [0, 0.01, 0.05, 0.5, 1]) expect(shadeOpacity(p, {})).toBe(1);
    // unmeasured, --start falls back to the sticky's height plus GAP, so the darkest stop (at --start - GAP)
    // lands on the sticky's bottom edge and all the copy, wherever it ends, is under full darkness
    expect(decl(shade, 'height')).toBe(`calc(var(--start, calc(100% + ${hero.GAP}px)) + var(--phero-fade))`);
  });

  /** The gradient's stops: alpha (0..1) and distance from the shade's bottom edge in px, for a fade length F. */
  const stopsFor = (F: number) => {
    const bg = decl(shade, 'background');
    const body = /^linear-gradient\(\s*180deg\s*,([\s\S]*)\)$/.exec(bg)?.[1];
    if (!body) throw new Error(`not a 180deg linear-gradient: ${bg}`);
    const parts: string[] = [];
    let depth = 0;
    let cur = '';
    for (const ch of body) {
      if (ch === ',' && depth === 0) {
        parts.push(cur.trim());
        cur = '';
        continue;
      }
      if (ch === '(') depth++;
      if (ch === ')') depth--;
      cur += ch;
    }
    parts.push(cur.trim());
    return parts.map((part, i) => {
      if (part === 'transparent') return { alpha: 0, fromBottom: 0, last: i === parts.length - 1 };
      const m = /^color-mix\(in srgb, var\(--ml-dark\) ([\d.]+)%, transparent\)\s+(.+)$/.exec(part);
      if (!m) throw new Error(`unexpected stop: ${part}`);
      const pos = m[2];
      let fromBottom: number;
      if (pos === '0%')
        fromBottom = Infinity; // the top
      else if (/^calc\(100% - var\(--phero-fade\) - (\d+)px\)$/.exec(pos)) fromBottom = F + Number(/(\d+)px\)$/.exec(pos)![1]);
      else if (/^calc\(100% - var\(--phero-fade\) \* ([\d.]+)\)$/.exec(pos))
        fromBottom = F * Number(/\* ([\d.]+)\)$/.exec(pos)![1]);
      else throw new Error(`unexpected stop position: ${pos}`);
      return { alpha: Number(m[1]) / 100, fromBottom, last: false };
    });
  };
  const fadeAt = (vh: number) => {
    const m = /^min\((\d+)px, (\d+)vh\)$/.exec(decl(shade, '--phero-fade'));
    if (!m) throw new Error(`--phero-fade: ${decl(shade, '--phero-fade')}`);
    return Math.min(Number(m[1]), (Number(m[2]) * vh) / 100);
  };

  for (const vh of [640, 844, 900]) {
    it(`${vh}px tall: darkest exactly down to the copy bottom, then a slow eased fade with no band`, () => {
      // height = --start + F, so the copy bottom (--start - GAP) is F + GAP above the shade's bottom
      const F = fadeAt(vh);
      const stops = stopsFor(F);
      const copyBottom = F + hero.GAP;
      expect(stops.some((s) => s.fromBottom === copyBottom)).toBe(true);
      // a 76px fade read as a dark band across the visual: the fade below the copy is long (at least
      // 240px on a 900px window, 30% of a shorter one), through three or more falling stops, to transparent
      expect(copyBottom).toBeGreaterThanOrEqual(Math.min(240, vh * 0.28));
      const below = stops.filter((s) => s.fromBottom < copyBottom);
      expect(below.length).toBeGreaterThanOrEqual(4);
      for (let i = 1; i < stops.length; i++) {
        expect(stops[i].fromBottom).toBeLessThan(stops[i - 1].fromBottom);
        expect(stops[i].alpha).toBeLessThan(stops[i - 1].alpha);
      }
      expect(stops.at(-1)).toEqual({ alpha: 0, fromBottom: 0, last: true });
    });
    it(`${vh}px tall: over pure white, every stop over the copy keeps the tagline at 4.5:1`, () => {
      const hex = (name: string) => {
        const m = new RegExp(`${name}:\\s*#([0-9a-f]{6})`, 'i').exec(tokens)![1];
        return [0, 2, 4].map((i) => parseInt(m.slice(i, i + 2), 16));
      };
      const lin = (c: number) => ((c /= 255) <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
      const L = ([r, g, b]: number[]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
      const F = fadeAt(vh);
      // every stop at or above the copy's bottom edge (the gradient between two of them is between their contrasts)
      const over = stopsFor(F).filter((s) => s.fromBottom >= F + hero.GAP);
      expect(over.length).toBeGreaterThanOrEqual(2);
      const dark = hex('--ml-dark');
      const fg = L(hex('--ml-gray-400'));
      for (const { alpha: a } of over) {
        const bg = L(dark.map((c) => c * a + 255 * (1 - a)));
        expect((Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05), `stop ${a}`).toBeGreaterThanOrEqual(4.5);
      }
    });
  }
});
