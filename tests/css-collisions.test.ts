import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const DIR = 'src/styles';

/**
 * Classes styled as a standalone root rule (`.ml-x {`) at the top level of each stylesheet. Two
 * files defining the same root usually means two components picked the same name, as when the
 * toggle switch and the home page's "Switch" section both became .ml-switch.
 */
function roots() {
  const out = new Map<string, Set<string>>();
  for (const file of readdirSync(DIR).filter((f) => f.endsWith('.css'))) {
    const css = readFileSync(join(DIR, file), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
    let depth = 0;
    for (const m of css.matchAll(/([^{}]*)\{|\}/g)) {
      if (m[0] === '}') {
        depth--;
        continue;
      }
      if (depth === 0)
        // split the selector list on top-level commas only (not those inside :is() or :not())
        for (const part of m[1].split(/,(?![^(]*\))/)) {
          const root = part.trim().match(/^\.(ml-[a-z0-9-]+)$/)?.[1];
          if (root) (out.get(root) ?? out.set(root, new Set()).get(root)!).add(file);
        }
      depth++;
    }
  }
  return out;
}

/** Deliberate overrides: the same component restyled in a second file, with the reason. */
const OVERRIDES: Record<string, string> = {
  'ml-rm-total': 'content.css adds the roadmap page layout to the shared status bar',
  'ml-tiers': 'home.css adds the home page layout to the shared tiers block',
};

describe('CSS class names', () => {
  it('never gives two components the same root class (in different stylesheets)', () => {
    const clashes = [...roots()]
      .filter(([name, files]) => files.size > 1 && !(name in OVERRIDES))
      .map(([name, files]) => `.${name} in ${[...files].join(' and ')}`);
    expect(clashes, 'Rename one, or list a deliberate override in OVERRIDES with its reason').toEqual([]);
  });

  it('keeps the overrides list honest: every listed override still exists', () => {
    const r = roots();
    for (const name of Object.keys(OVERRIDES)) expect(r.get(name)?.size ?? 0, name).toBeGreaterThan(1);
  });

  it('keeps the toggle switch (.ml-toggle) and the home page Switch section (.ml-switch) apart', () => {
    const r = roots();
    expect([...(r.get('ml-toggle') ?? [])]).toEqual(['base.css']);
    expect([...(r.get('ml-switch') ?? [])]).toEqual(['home.css']);
  });
});
