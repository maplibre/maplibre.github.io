import type { AtRule, Plugin, Root, Rule } from 'postcss';

/**
 * Sibling selectors across island wrappers. An island's content sits inside an <ml-island> element
 * (display: contents), so `A + B` no longer matches when A ends one island or B starts one. For each
 * `A + B` (and `A ~ B`) in the site's own CSS this adds the forms that look through one wrapper:
 *   ml-island:has(> A:last-child) + B,   A + ml-island > B:first-child,   and both together.
 * Child selectors get the same treatment: `A > B` also matches `A > ml-island > B` (B is the
 * island's outer element), and `:has(> B)` also accepts `> ml-island > B`.
 * The original selector stays first, so nothing that matched before stops matching.
 */
function splitTop(s: string, seps: (ch: string, i: number) => boolean): string[] {
  const out: string[] = [];
  let depth = 0,
    quote = '',
    start = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quote) {
      if (ch === quote && s[i - 1] !== '\\') quote = '';
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '(' || ch === '[') depth++;
    else if (ch === ')' || ch === ']') depth--;
    else if (depth === 0 && seps(ch, i)) {
      out.push(s.slice(start, i));
      start = i + 1;
    }
  }
  out.push(s.slice(start));
  return out;
}

/** Tokens of a complex selector at top level: compounds and the combinators between them. */
function tokens(sel: string): string[] {
  const out: string[] = [];
  let cur = '',
    depth = 0,
    quote = '';
  const flush = () => {
    if (cur.trim()) out.push(cur.trim());
    cur = '';
  };
  for (let i = 0; i < sel.length; i++) {
    const ch = sel[i];
    if (quote) {
      cur += ch;
      if (ch === quote) quote = '';
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      cur += ch;
      continue;
    }
    if (ch === '(' || ch === '[') depth++;
    if (ch === ')' || ch === ']') depth--;
    if (depth === 0 && (ch === '+' || ch === '~' || ch === '>')) {
      flush();
      out.push(ch);
      continue;
    }
    if (depth === 0 && /\s/.test(ch)) {
      flush();
      if (out.length && !['+', '~', '>', ' '].includes(out[out.length - 1])) out.push(' ');
      continue;
    }
    cur += ch;
  }
  flush();
  // a space next to an explicit combinator is not a descendant combinator
  return out.filter((t, i, a) => !(t === ' ' && (['+', '~', '>'].includes(a[i - 1]) || ['+', '~', '>'].includes(a[i + 1]))));
}

/** Adds a pseudo-class to a compound, before any pseudo-element. */
const withPseudo = (compound: string, pseudo: string) => {
  const at = compound.indexOf('::');
  return at < 0 ? compound + pseudo : compound.slice(0, at) + pseudo + compound.slice(at);
};

/** `A > B` → also `A > ml-island > B`, for the last child combinator (the one nearest the subject). */
function expandChild(sel: string): string[] {
  const t = tokens(sel);
  const at = t.lastIndexOf('>');
  if (at < 1 || /^ml-island/.test(t[at + 1] ?? '') || /^ml-island/.test(t[at - 1])) return [sel];
  const v = [...t.slice(0, at + 1), 'ml-island', '>', ...t.slice(at + 1)];
  return [sel, v.join(' ').replace(/\s+/g, ' ')];
}

/**
 * Child combinators inside :has(): `:has(> B)` → `:has(> B, > ml-island > B)`, and
 * `:has(A > B)` → `:has(A > B, A > ml-island > B)`.
 */
const expandHas = (sel: string) =>
  sel.replace(/:has\(([^()]*>[^()]*)\)/g, (_m, inner: string) => {
    const rel = inner.trim().startsWith('>');
    const body = rel ? inner.trim().slice(1).trim() : inner.trim();
    const variants = rel ? [body, `ml-island > ${body}`] : expandChild(body);
    return `:has(${variants.map((v) => (rel ? `> ${v}` : v)).join(', ')})`;
  });

export function expandSelector(sel: string): string[] {
  return expandSiblings(expandHas(sel)).flatMap(expandChild);
}

function expandSiblings(sel: string): string[] {
  const t = tokens(sel);
  const at = t.findIndex((x) => x === '+' || x === '~');
  if (at < 1 || at > t.length - 2) return [sel];
  const left = t[at - 1],
    right = t[at + 1],
    comb = t[at];
  if (left.includes('::') || /^ml-island/.test(left) || /^ml-island/.test(right)) return [sel];
  const before = t
    .slice(0, at - 1)
    .join(' ')
    .replace(/ ([>~+]) /g, ' $1 ');
  const after = t.slice(at + 2).join(' ');
  const L = `ml-island:has(> ${withPseudo(left, ':last-child')})`;
  const R = `ml-island > ${withPseudo(right, ':first-child')}`;
  const join = (l: string, r: string) => [before, l, comb, r, after].filter(Boolean).join(' ').replace(/\s+/g, ' ');
  return [sel, join(L, right), join(left, R), join(L, R)];
}

export const islandSiblings = (): Plugin => ({
  postcssPlugin: 'ml-island-siblings',
  Once(root: Root) {
    const file = root.source?.input.file ?? '';
    if (!/\/src\/styles\//.test(file)) return;
    root.walkRules((rule: Rule) => {
      const parent = rule.parent as AtRule | undefined;
      if (parent?.type === 'atrule' && /keyframes/.test(parent.name)) return;
      if (!/[+~>]/.test(rule.selector)) return;
      const list = splitTop(rule.selector, (ch) => ch === ',').map((s) => s.trim());
      const expanded = list.flatMap(expandSelector);
      const next = expanded.join(',\n');
      if (next !== list.join(',\n')) rule.selector = next;
    });
  },
});
