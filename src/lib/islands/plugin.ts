import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import type { AstroUserConfig } from 'astro';

/** Astro's own Vite plugin type (Vitest brings another Vite version). */
type Plugin = Extract<NonNullable<NonNullable<AstroUserConfig['vite']>['plugins']>[number], { name: string }>;

/**
 * The server/client boundary, as in Next.js: a module that starts with 'use client' is client code.
 *
 * Server build: each component the module exports (a PascalCase function, or forwardRef/memo/arrow
 * const) is renamed and re-exported wrapped by islandWrap, so server code that renders it gets an
 * <ml-island>. Browser build: the module is untouched, and `virtual:ml-islands` maps each client
 * module to a lazy import for the hydrator.
 *
 * Two contracts the rest of the code (and the built HTML) relies on:
 *  1. An island id is `<source path>#<Export>`, e.g. `src/components/site/Nav.tsx#Nav`. It is written
 *     into every page as `data-id` (and inside `data-props` for nested islands), so moving or renaming
 *     a client module, or renaming a component it exports, changes the built pages.
 *  2. Only the export forms FN and CONST match below are wrapped: `export function Name(` (or `<`),
 *     and `export const Name` (optionally typed) `= forwardRef | memo | ( | function | async`. A
 *     client component exported any other way (`export default`, an `export { Name }` list, a const
 *     set to another identifier or call) gets no island of its own: rendered from server code, it
 *     stays static HTML (inside another island it still hydrates with that island).
 * A plain module split out of a client component (e.g. components/studio/config.ts) does not start
 * with 'use client': its PascalCase exports would become islands of their own (new `data-id`s in
 * the HTML), and it would be a separate hydration entry in `virtual:ml-islands`, scanned for
 * heaviness on its own. (The shared src/lib/hooks.ts and src/lib/maplibre.ts are
 * themselves client modules; the heaviness walk does not enter them, see LOADERS below.)
 */
const VIRTUAL = 'virtual:ml-islands';
const RESOLVED = '\0' + VIRTUAL;
const DIRECTIVE = /^\s*(?:\/\/[^\n]*\n\s*|\/\*[\s\S]*?\*\/\s*)*['"]use client['"]/;
const FN = /^export function ([A-Z][A-Za-z0-9]*)\s*[(<]/gm;
const CONST = /^export const ([A-Z][A-Za-z0-9]*)(\s*:[^=\n]+)?\s*=\s*(?=forwardRef\b|memo\b|\(|function\b|async\b)/gm;

/** Components that only provide context to server children: rendered in place, never as islands. */
const PASSTHROUGH = new Set(['src/components/footnotes/FootnoteRef.tsx#FootnoteScope']);

function clientModules(root: string): string[] {
  const out: string[] = [];
  const walk = (d: string) => {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (/\.(tsx|ts)$/.test(f) && DIRECTIVE.test(readFileSync(p, 'utf8'))) out.push(relative(root, p));
    }
  };
  walk(join(root, 'src'));
  return out.sort();
}

/** Packages that make an island heavy: a map or a 3D scene (hundreds of KB of JS, a WebGL context). */
const HEAVY = /^(?:maplibre-gl|three|three-stdlib|@react-three\/|@maplibre\/maplibre-gl-)(?:$|\/)/;
/** Starts a map: the shared loader's entry points (any mention, so aliases and references count). */
const MOUNTS = /\b(?:useMapLibre|loadMapLibre)\b/;
/**
 * Shared modules that only load a map when one of MOUNTS is called. Importing them for anything
 * else (useInView, useGitHub...) does not make an island heavy, so the walk does not enter them.
 */
const LOADERS = new Set(['src/lib/maplibre.ts', 'src/lib/hooks.ts']);
// Group 1 is set for type-only imports, which ship no code
const IMPORT = /(?:(\b(?:import|export)\s+type\b[^'";]*?\bfrom\s*)|\bfrom\s*|\bimport\s*\(?\s*)['"]([^'"\n]+)['"]/g;

/** The source file an import specifier names, or undefined for a package (or a file that does not exist). */
function resolveLocal(root: string, from: string, spec: string): string | undefined {
  let base: string;
  if (spec.startsWith('@/')) base = join(root, 'src', spec.slice(2));
  else if (spec.startsWith('/src/')) base = join(root, spec.slice(1));
  else if (spec.startsWith('.')) base = join(dirname(from), spec);
  else return undefined;
  base = base.split('?')[0];
  for (const c of [base, `${base}.tsx`, `${base}.ts`, join(base, 'index.tsx'), join(base, 'index.ts')])
    if (/\.(tsx|ts)$/.test(c) && existsSync(c) && statSync(c).isFile()) return c;
  return undefined;
}

/**
 * Client modules that start a map or a 3D scene: through their own source or any local module they
 * import (static or dynamic), they import a map or 3D package or call the map loader. The hydrator
 * leaves these to hydrate as they come near the viewport or are focused or pressed, instead of
 * fetching them when the page goes idle. Scans source text, so an import inside a code sample also
 * counts: that only defers an island, it never stops one hydrating.
 */
export function heavyModules(root: string, modules: Iterable<string>): string[] {
  const memo = new Map<string, boolean>();
  const visit = (file: string, stack: Set<string>): boolean => {
    const known = memo.get(file);
    if (known !== undefined) return known;
    if (stack.has(file)) return false;
    stack.add(file);
    const code = readFileSync(file, 'utf8');
    // Comments may name the loader without using it (URLs keep their //)
    let heavy = MOUNTS.test(code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1'));
    for (const m of heavy ? [] : code.matchAll(IMPORT)) {
      const [, typeOnly, spec] = m;
      if (typeOnly) continue;
      if (HEAVY.test(spec)) heavy = true;
      else {
        const local = resolveLocal(root, file, spec);
        if (local && !LOADERS.has(relative(root, local).split(sep).join('/')) && visit(local, stack)) heavy = true;
      }
      if (heavy) break;
    }
    stack.delete(file);
    // A module seen inside an import cycle may be marked light too early; only cache settled answers
    if (heavy || stack.size === 0) memo.set(file, heavy);
    return heavy;
  };
  return [...modules].filter((f) => visit(join(root, f), new Set())).sort();
}

export function islands(): Plugin {
  let root = process.cwd();
  let client = new Set<string>();
  return {
    name: 'ml-islands',
    enforce: 'pre',
    configResolved(c: { root: string }) {
      root = c.root;
      client = new Set(clientModules(root));
    },
    resolveId(id: string) {
      return id === VIRTUAL ? RESOLVED : undefined;
    },
    load(id: string) {
      if (id !== RESOLVED) return undefined;
      const entries = [...client].map((f) => `  ${JSON.stringify(f)}: () => import(${JSON.stringify('/' + f)}),`);
      const heavy = heavyModules(root, client);
      return `export const islands = {\n${entries.join('\n')}\n};\nexport const heavy = new Set(${JSON.stringify(heavy)});\n`;
    },
    transform(code: string, id: string, opts?: { ssr?: boolean }) {
      if (!opts?.ssr) return undefined;
      const file = relative(root, id.split('?')[0]);
      if (!client.has(file) || !DIRECTIVE.test(code)) return undefined;
      const names: string[] = [];
      let out = code.replace(FN, (_m, name: string) => {
        names.push(name);
        return _m.replace(`export function ${name}`, `function ${name}$ml`);
      });
      out = out.replace(CONST, (_m, name: string, type = '') => {
        names.push(name);
        return `const ${name}$ml${type} = `;
      });
      if (!names.length) return undefined;
      const exports = names.map((n) => {
        const key = `${file}#${n}`;
        return PASSTHROUGH.has(key)
          ? `export const ${n} = ${n}$ml;`
          : `export const ${n} = __mlIsland(${JSON.stringify(key)}, ${n}$ml as never);`;
      });
      out = `import { islandWrap as __mlIsland } from '/src/lib/islands/wrap';\n${out}\n${exports.join('\n')}\n`;
      return { code: out, map: null };
    },
  };
}
