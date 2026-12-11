// The site's rule: footnotes have one font colour and one font size. Every part of every footnote in
// the page footnotes strip (text, numbers, links, bold) takes the strip's one colour and one size, set in one place.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const DIR = 'src/styles';
const rules = readdirSync(DIR)
  .filter((f) => f.endsWith('.css'))
  .flatMap((f) =>
    [
      ...readFileSync(join(DIR, f), 'utf8')
        .replace(/\/\*[^]*?\*\//g, '')
        .matchAll(/([^{}]+)\{([^{}]*)\}/g),
    ].map((m) => ({
      file: f,
      selector: m[1].trim().replace(/\s+/g, ' '),
      body: m[2],
    })),
  );
const decl = (body: string, prop: string) => new RegExp(`(^|;)\\s*${prop}\\s*:\\s*([^;]+)`).exec(body)?.[2].trim();

describe('footnotes: one colour and one size', () => {
  it('the strip sets them once', () => {
    const strip = rules.find((r) => r.selector === '.ml-footnotes')!;
    expect(decl(strip.body, 'color')).toBe('var(--ml-fg-muted)');
    expect(decl(strip.body, 'font-size')).toBe('var(--ml-text-micro)');
  });

  it('everything inside a note inherits them: text, numbers, links (at rest and on hover), bold', () => {
    const inherit = rules.filter((r) => /^\.ml-footnotes__list :is\(/.test(r.selector) && decl(r.body, 'color') === 'inherit');
    expect(inherit).toHaveLength(1);
    expect(decl(inherit[0].body, 'font-size')).toBe('inherit');
    for (const el of ['li', 'p', 'a', 'span', 'strong', 'b', 'em', 'i', 'small', 'abbr', 'code', 'sup'])
      expect(inherit[0].selector).toContain(el);
  });

  it('no other rule anywhere gives a footnote part its own colour or size', () => {
    const others = rules
      .filter((r) => r.selector.includes('ml-footnotes') && r.selector !== '.ml-footnotes')
      .filter((r) => !/^\.ml-footnotes__list :is\(/.test(r.selector))
      .filter((r) => decl(r.body, 'color') || decl(r.body, 'font-size'))
      .map((r) => `${r.file}: ${r.selector}`);
    expect(others).toEqual([]);
  });
});
