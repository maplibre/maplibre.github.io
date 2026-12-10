import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

/**
 * Guards against invisible content: an element that starts hidden (`opacity: 0`) and is revealed by
 * a keyframe animation only shows if that animation ends visible. A keyframes block with just a
 * `from` frame animates back to the element's own `opacity: 0` and leaves it blank — which once
 * blanked every terminal and code card on the product pages.
 */
const dir = path.resolve(__dirname, '../src/styles');
const css = readdirSync(dir)
  .filter((f) => f.endsWith('.css'))
  .map((f) => ({ file: f, text: readFileSync(path.join(dir, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '') }));

/** @keyframes name → the opacity it ends at (null when the end frame doesn't set it). */
function keyframeEnds() {
  const ends = new Map<string, number | null>();
  for (const { text } of css) {
    const re = /@keyframes\s+([\w-]+)\s*\{/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text))) {
      // The block runs to the matching brace.
      let depth = 1;
      let i = re.lastIndex;
      for (; depth && i < text.length; i++) depth += text[i] === '{' ? 1 : text[i] === '}' ? -1 : 0;
      const body = text.slice(re.lastIndex, i - 1);
      const end = /(?:^|[\s,}])(?:to|100%)\s*\{([^}]*)\}/.exec(body);
      const op = end && /opacity\s*:\s*([\d.]+)/.exec(end[1]);
      ends.set(m[1], op ? Number(op[1]) : null);
    }
  }
  return ends;
}

/** Rules that hide an element and reveal it with an animation that holds its end state. */
function hiddenAnimatedRules() {
  const out: { file: string; selector: string; names: string[] }[] = [];
  for (const { file, text } of css) {
    const re = /([^{}@]+)\{([^{}]*)\}/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(text))) {
      const [selector, body] = [m[1].trim(), m[2]];
      if (!/(^|;|\s)opacity\s*:\s*0\s*(;|$)/m.test(body)) continue;
      const anim = /(?:^|;|\s)animation(?:-name)?\s*:\s*([^;]+)/.exec(body);
      if (!anim || !/\b(forwards|both)\b/.test(body)) continue;
      const names = anim[1].split(',').map((a) => a.trim().split(/\s+/)[0]);
      out.push({ file, selector, names });
    }
  }
  return out;
}

describe('CSS reveal animations', () => {
  const ends = keyframeEnds();
  const rules = hiddenAnimatedRules();

  it('finds the hidden-then-revealed rules (sanity)', () => {
    expect(rules.length).toBeGreaterThan(0);
  });

  it('every animation that reveals a hidden element ends visible', () => {
    const blank = rules.flatMap((r) =>
      r.names
        .filter((n) => ends.has(n) && !((ends.get(n) ?? 0) > 0))
        .map((n) => `${r.file}: "${r.selector}" uses @keyframes ${n}, which never ends visible`),
    );
    expect(blank).toEqual([]);
  });
});
