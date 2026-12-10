import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : /\.(css|tsx?)$/.test(p) ? [p] : [];
  });
const tokens = readFileSync('src/styles/tokens.css', 'utf8');
const defined = new Set([...tokens.matchAll(/^\s+(--ml-[a-z0-9-]+):/gm)].map((m) => m[1]));

describe('design tokens in use', () => {
  const files = walk('src');
  it('every --ml- token the site uses is defined in tokens.css', () => {
    for (const f of files) {
      for (const m of readFileSync(f, 'utf8').matchAll(/var\((--ml-[a-z0-9-]+)/g)) {
        if (m[1].startsWith('--ml-face-')) continue; // font faces, defined in src/styles/fonts.css
        expect(defined.has(m[1]), `${f}: ${m[1]}`).toBe(true);
      }
    }
  });
  it('no file uses the retired, unprefixed global tokens', () => {
    const retired =
      /var\(--(white|paper|paper-2|ink|ink-2|muted|grey-[1-4]|charcoal(-[23])?|dark-page|stage-bg|bg|bg-elev|fg|fg-2|fg-muted|line|accent|accent-fg|focus|font-(sans|mono|display)|fs-[a-z0-9-]+|lh-[a-z]+|tracking-[a-z]+|s-\d+|section-pad|gutter|maxw(-text)?|r-(sm|md|lg|xl|pill)|ease-(out|in-out)|t-(fast|med|slow)|nav-h)\)/;
    for (const f of files) expect(readFileSync(f, 'utf8'), f).not.toMatch(retired);
  });
});
