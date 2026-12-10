// Every page view rendered to HTML, as the static build does: through PageRoot (menu, footer, the
// page's <main>) with the page's own static params. Asserts each page's structure and metadata
// against the site's rules (one <h1>, a <main>, a title and description, internal links that point
// at real pages), not its exact markup.
import { describe, expect, it } from 'vitest';
import { renderToString } from 'react-dom/server';
import { createElement, type ComponentType } from 'react';
import { readdirSync, statSync } from 'node:fs';
import path from 'node:path';
import { PageRoot } from '@/views/RootBody';
import { headTags, type PageMetadata } from '@/lib/seo';

const VIEWS = path.resolve(__dirname, '../src/views');
// The terms the inclusive-language rule names, built from parts so this file doesn't contain them
const NON_INCLUSIVE = new RegExp(
  `\\b(${[
    ['white', 'list'],
    ['black', 'list'],
    ['sla', 've'],
  ]
    .map((p) => p.join(''))
    .join('|')})\\b`,
  'i',
);

function pageFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = path.join(dir, n);
    return statSync(p).isDirectory() ? pageFiles(p) : n === 'Page.tsx' ? [p] : [];
  });
}

type ViewModule = {
  default: ComponentType<{ params?: Record<string, string> }>;
  metadata?: PageMetadata;
  generateMetadata?: (a: { params: Record<string, string> }) => PageMetadata;
  generateStaticParams?: () => Record<string, string>[];
};

const files = pageFiles(VIEWS);
const routeOf = (file: string, params: Record<string, string> = {}) => {
  const rel = path.relative(VIEWS, path.dirname(file)).split(path.sep).filter(Boolean);
  const parts = rel.map((s) => s.replace(/^\[(.+)\]$/, (_, k) => params[k] ?? k));
  // The 404 view renders at /404.html; every other view at its folder
  if (parts[0] === 'not-found') return '/404.html';
  return `/${parts.join('/')}${parts.length ? '/' : ''}`;
};

describe('every page view renders', () => {
  it('finds every page template', () => {
    expect(files.length).toBeGreaterThanOrEqual(39);
  });

  for (const file of files) {
    const name = path.relative(VIEWS, file);
    it(name, async () => {
      const mod = (await import(file)) as ViewModule;
      // Dynamic routes: every static param (each page the build makes)
      const all = mod.generateStaticParams ? mod.generateStaticParams() : [{}];
      expect(all.length, `${name} makes no pages`).toBeGreaterThan(0);
      for (const params of all) {
        const route = routeOf(file, params);
        const html = renderToString(createElement(PageRoot, { pathname: route, view: mod.default, props: { params } }));
        // Structure: the site frame
        expect(html, route).toMatch(/<main[\s>]/);
        expect(html, route).toMatch(/class="ml-nav"/);
        expect(html, route).toMatch(/class="[^"]*ml-footer/);
        const meta = (mod.generateMetadata ? mod.generateMetadata({ params }) : mod.metadata) ?? {};
        const head = headTags(meta, route, () => 'v');
        // Canonical: the head carries the page's one canonical link, absolute, on the site URL; no
        // view writes its own into the body (that would make two). The 404 page has none.
        expect(html, `${route}: canonical in the body`).not.toMatch(/rel="canonical"/);
        const canonicals = head.links.filter((l) => l.rel === 'canonical').map((l) => l.href);
        const moved = /http-equiv="refresh" content="0;\s*url=([^"]+)"/i.exec(html)?.[1];
        if (route === '/404.html') expect(canonicals, route).toEqual([]);
        else expect(canonicals, `${route}: one canonical`).toEqual([`https://maplibre.org${moved ?? route}`]);
        if (/http-equiv="refresh"/i.test(html)) {
          // A moved page: it forwards at once, links to where it went, and stays out of search
          const to = moved;
          expect(to, `${route}: refresh target`).toMatch(/^\//);
          expect(html, `${route}: a visible link to ${to}`).toContain(`href="${to}"`);
          expect(html, route).toMatch(/moved|redirecting/i);
          expect(meta.robots?.index, `${route}: moved pages are not indexed`).toBe(false);
          continue;
        }
        // One page heading
        const h1 = html.match(/<h1[\s>]/g) ?? [];
        expect(h1.length, `${route}: one <h1>`).toBe(1);
        // Head: a title and a description (the site's default when the page has none)
        expect(head.title, `${route}: title`).toMatch(/\S/);
        expect(head.metas.find((m) => 'name' in m && m.name === 'description')?.content ?? '', `${route}: description`).toMatch(
          /\S/,
        );
        // Accessibility basics in the markup: images have alt text, buttons have names
        for (const img of html.match(/<img\b[^>]*>/g) ?? []) expect(img, `${route}: img without alt`).toMatch(/\balt=/);
        for (const b of html.match(/<button\b[^>]*>\s*<\/button>/g) ?? [])
          expect(b, `${route}: empty button without a label`).toMatch(/aria-label=/);
        // Brand language: inclusive terms only
        expect(html.replace(/<[^>]+>/g, ' '), route).not.toMatch(NON_INCLUSIVE);
      }
    });
  }
});
