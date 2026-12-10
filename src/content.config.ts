import { defineCollection, z } from 'astro:content';
import { file } from 'astro/loaders';
import { readFileSync } from 'node:fs';

/**
 * The content imported from maplibre.org (scripts/import-content.py) and makewithmaplibre.com
 * (scripts/import-makewith.py), as typed collections. Astro checks every entry against these
 * schemas on each build, so a bad import fails the build instead of a page. The pages read the
 * same JSON through src/content/site.ts, synchronously, because they are React server components
 * that need their data synchronously and Astro's getCollection is async.
 */
const ref = z.object({ slug: z.string(), name: z.string() });
const link = z.object({ label: z.string(), href: z.string() });
const json = (path: string) => JSON.parse(readFileSync(path, 'utf8'));

/** A loader for one JSON file whose entries come from `pick`, each keyed by its id. */
const entries = (path: string, pick: (data: never) => Record<string, unknown>[]) =>
  file(path, { parser: () => pick(json(path) as never) });

const news = defineCollection({
  loader: entries('src/content/generated/news.json', (posts: { slug: string }[]) => posts.map((p) => ({ id: p.slug, ...p }))),
  schema: z.object({
    slug: z.string(),
    title: z.string(),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    categories: z.array(ref),
    authors: z.array(ref),
    summary: z.string(),
    image: z.string(),
    html: z.string(),
  }),
});

const people = defineCollection({
  loader: entries('src/content/generated/people.json', (d: { profiles: Record<string, object> }) =>
    Object.entries(d.profiles).map(([id, p]) => ({ id, ...p })),
  ),
  schema: z.object({ name: z.string(), avatar: z.string(), position: z.string(), links: z.array(link), html: z.string() }),
});

const roadmapItem = z.object({ slug: z.string(), title: z.string(), image: z.string() });
const roadmap = defineCollection({
  loader: entries('src/content/generated/roadmap.json', (d: { projects: { slug: string }[] }) =>
    d.projects.map((p) => ({ id: p.slug, ...p })),
  ),
  schema: z.object({
    slug: z.string(),
    name: z.string(),
    title: z.string(),
    summary: z.string(),
    intro: z.string(),
    counts: z.record(z.number()),
    sections: z.array(z.object({ status: z.string(), items: z.array(roadmapItem) })),
  }),
});

const roadmapItems = defineCollection({
  loader: entries('src/content/generated/roadmap.json', (d: { items: Record<string, object> }) =>
    Object.entries(d.items).map(([id, it]) => ({ id, ...it })),
  ),
  schema: z.object({
    status: z.string(),
    project: z.string(),
    slug: z.string(),
    title: z.string(),
    image: z.string(),
    released: z.string(),
    html: z.string(),
  }),
});

const pages = defineCollection({
  loader: entries('src/content/generated/pages.json', (d: Record<string, unknown>) =>
    ['jobs', 'reports', 'brand', 'privacy', 'sponsorsPage', 'communityPage'].map((id) => ({ id, ...(d[id] as object) })),
  ),
  schema: z.object({ title: z.string(), html: z.string() }),
});

export const collections = { news, people, roadmap, roadmapItems, pages };
