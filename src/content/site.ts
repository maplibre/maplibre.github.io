/**
 * Typed access to content imported from maplibre.org by scripts/import-content.py.
 * Import this only from server components so the JSON is never shipped to the browser.
 */
import { summarize } from '@/lib/summarize';
import newsJson from './generated/news.json';
import peopleJson from './generated/people.json';
import roadmapJson from './generated/roadmap.json';
import pagesJson from './generated/pages.json';

/**
 * News and the roadmap live under /about/ here, but imported HTML links to maplibre.org's /news/,
 * /categories/ and /roadmap/ paths. relink rewrites those root-relative links once at load (build
 * time, server only), applying these steps in order. Each pattern runs on the JSON text, where the
 * quotes inside HTML strings are escaped: `href=\"`.
 */
const LINK_REWRITES: readonly { name: string; from: RegExp; to: string }[] = [
  // News posts: /news/<slug>/ is /about/news/<slug>/
  { name: 'news', from: /href=\\"\/news\//g, to: 'href=\\"/about/news/' },
  // News categories: /categories/<slug>/ is /about/news/categories/<slug>/
  { name: 'categories', from: /href=\\"\/categories\//g, to: 'href=\\"/about/news/categories/' },
  // Roadmap pages moved too, but roadmap images and other files linked from posts did not: a link
  // whose path ends in a file extension is left alone
  { name: 'roadmap pages', from: /href=\\"\/roadmap\/(?![^"\\]*\.[a-z0-9]{2,5}\\")/g, to: 'href=\\"/about/roadmap/' },
];
function relink<T>(data: T): T {
  const json = LINK_REWRITES.reduce((text, { from, to }) => text.replace(from, to), JSON.stringify(data));
  return JSON.parse(json) as T;
}
const newsData = relink(newsJson);
const peopleData = relink(peopleJson);
const roadmapData = relink(roadmapJson);
const pagesData = relink(pagesJson);

export interface Ref {
  slug: string;
  name: string;
}
export interface NewsPost {
  slug: string;
  title: string;
  date: string;
  categories: Ref[];
  authors: Ref[];
  summary: string;
  image: string;
  html: string;
}
interface PersonRef {
  slug: string;
  name: string;
  avatar: string;
  position: string;
}
interface Profile {
  name: string;
  avatar: string;
  position: string;
  links: { label: string; href: string }[];
  html: string;
}
export interface RoadmapItemRef {
  slug: string;
  title: string;
  image: string;
}
export interface RoadmapProject {
  slug: string;
  name: string;
  title: string;
  summary: string;
  intro: string;
  counts: Record<string, number>;
  sections: { status: string; items: RoadmapItemRef[] }[];
}
interface RoadmapItem {
  project: string;
  slug: string;
  title: string;
  image: string;
  released: string;
  status: string;
  html: string;
}
interface Sponsor {
  href: string;
  logo: string;
  name: string;
}

/** The imported categories carry slug-style names ("Maplibre-native"); show proper ones. */
const CATEGORY_NAMES: Record<string, string> = {
  'community-post': 'Community',
  'cool-stuff': 'Cool stuff',
  'maplibre-native': 'MapLibre Native',
  'maplibre-rs': 'maplibre-rs',
  'steering-committee': 'Steering Committee',
};
export const posts = (newsData as NewsPost[]).map((p) => ({
  ...p,
  summary: summarize(p.html ?? '') || p.summary,
  categories: p.categories.map((c) => ({ ...c, name: CATEGORY_NAMES[c.slug] ?? c.name })),
}));
export const people = peopleData as { board: PersonRef[]; team: PersonRef[]; profiles: Record<string, Profile> };
const roadmapRaw = roadmapData as unknown as {
  intro: string;
  projects: RoadmapProject[];
  items: Record<string, RoadmapItem>;
};
/** The imported roadmap names two products differently from the rest of the site; show the site's names. */
const ROADMAP_NAMES: Record<string, string> = {
  'maplibre-tile-format': 'MapLibre Tile Specification',
  'martin-tile-server': 'Martin',
};
export const roadmap = {
  ...roadmapRaw,
  projects: roadmapRaw.projects.map((p) =>
    ROADMAP_NAMES[p.slug] ? { ...p, name: ROADMAP_NAMES[p.slug], title: `${ROADMAP_NAMES[p.slug]} Roadmap` } : p,
  ),
};
/** One line about a roadmap item, from its own text. */
export const roadmapSummary = (project: string, slug: string) => summarize(roadmap.items[`${project}/${slug}`]?.html ?? '', 120);
export const sitePages = pagesData as {
  jobs: { title: string; html: string };
  reports: { title: string; html: string };
  brand: { title: string; html: string };
  privacy: { title: string; html: string };
  sponsorsPage: { title: string; html: string };
  communityPage: { title: string; html: string };
  sponsors: { gold: Sponsor[]; silver: Sponsor[] };
  communityMembers: { github: string; lat: number; lon: number }[];
};

export const postBySlug = (slug: string) => posts.find((p) => p.slug === slug);

export const categories: (Ref & { count: number })[] = (() => {
  const m = new Map<string, Ref & { count: number }>();
  for (const p of posts)
    for (const c of p.categories) {
      const e = m.get(c.slug) ?? { ...c, count: 0 };
      e.count++;
      m.set(c.slug, e);
    }
  return [...m.values()].sort((a, b) => b.count - a.count);
})();

export const postsInCategory = (slug: string) => posts.filter((p) => p.categories.some((c) => c.slug === slug));
export const postsByAuthor = (slug: string) => posts.filter((p) => p.authors.some((a) => a.slug === slug));

export const personSlugs = Object.keys(people.profiles);
export const avatarFor = (slug: string) =>
  people.profiles[slug]?.avatar || [...people.board, ...people.team].find((p) => p.slug === slug)?.avatar || '';

export const roadmapProject = (slug: string) => roadmap.projects.find((p) => p.slug === slug);
export const roadmapItem = (project: string, slug: string) => roadmap.items[`${project}/${slug}`];

export const STATUS_ORDER = ['In Progress', 'Partially Funded', 'Under Consideration', 'Released'];

// Lives in a data-free module so client components can import it without this file's JSON
export { formatDate } from '@/lib/dates';

/** Lightweight summaries, safe to pass to client components. */
export const latestPosts = (n: number) =>
  posts.slice(0, n).map((p) => ({ slug: p.slug, title: p.title, date: p.date, kind: p.categories[0]?.name ?? 'News' }));
