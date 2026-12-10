import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

// The breakpoint scale (tokens.css): max-width 480 (tight micro-layouts only), 560 phones, 760 small
// tablets, 960 tablets, 1100 laptops; a min-width query is max + 1, so the two never overlap.
const MAX = [480, 560, 760, 960, 1100];
const MIN = MAX.map((v) => v + 1);

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : /\.(css|tsx?|astro|m?js)$/.test(p) ? [p] : [];
  });
const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));

/** Every width condition in a media query, in any form; the only accepted one is (max|min)-width: Npx on the scale. */
export function offScale(query: string): string[] {
  const off: string[] = [];
  for (const m of query.matchAll(/\(([^()]*\bwidth\b[^()]*)\)/g)) {
    const ok = /^\s*(max|min)-width:\s*(\d+)px\s*$/.exec(m[1]);
    if (!ok || !(ok[1] === 'max' ? MAX : MIN).includes(Number(ok[2]))) off.push(m[1].trim());
  }
  return off;
}

describe('breakpoints', () => {
  it('the check rejects off-scale and unusual forms', () => {
    expect(offScale('(max-width: 960px)')).toEqual([]);
    expect(offScale('(min-width: 961px) and (max-height: 1100px)')).toEqual([]);
    expect(offScale('(max-width: 900px)')).toEqual(['max-width: 900px']);
    expect(offScale('(min-width: 960px)')).toEqual(['min-width: 960px']);
    expect(offScale('(max-width: 60rem)')).toEqual(['max-width: 60rem']);
    expect(offScale('(width <= 900px)')).toEqual(['width <= 900px']);
    expect(offScale('(max-width: 960.98px)')).toEqual(['max-width: 960.98px']);
  });

  it('every viewport width query is on the scale (container queries aside)', () => {
    const off: string[] = [];
    for (const f of walk('src')) {
      const text = strip(readFileSync(f, 'utf8'));
      const line = (i: number) => text.slice(0, i).split('\n').length;
      // CSS (and <style> blocks): the whole @media prelude, over several lines if need be
      for (const m of text.matchAll(/@media([^{;]*)[{;]/g))
        for (const o of offScale(m[1])) off.push(`${f}:${line(m.index ?? 0)} ${o}`);
      // scripts: query strings handed to matchMedia / useMediaQuery
      for (const m of text.matchAll(/(?:matchMedia|useMediaQuery)\(\s*(['"`])([^'"`]*)\1/g))
        for (const o of offScale(m[2])) off.push(`${f}:${line(m.index ?? 0)} ${o}`);
    }
    expect(off).toEqual([]);
  });
});
