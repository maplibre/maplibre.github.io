import { SITE_URL } from '@/lib/seo';
import { BRAND_TYPEFACE } from './brand';

/**
 * The maplibre.org design guidelines, written once and used twice: rendered on /design-guidelines/
 * and exported as /design-guidelines.md for people and AI tools building for the site. Values match
 * src/styles/tokens.css, which is built from the brand foundations in content/brand.ts; tests/design-guidelines.test.ts keeps all three in step.
 */

import type { GuideSection, GuideTable, RuleLevel } from './guidelines/types';
import { SECTIONS as FOUNDATIONS } from './guidelines/foundations';
import { SECTIONS as COMPONENTS } from './guidelines/components';
import { SECTIONS as MAPS } from './guidelines/maps';
import { SECTIONS as CONTENT } from './guidelines/content';
import { SECTIONS as PROCESS } from './guidelines/process';

/** Every table of a section, in order. */
export const tablesOf = (s: GuideSection): GuideTable[] => [...(s.table ? [s.table] : []), ...(s.tables ?? [])];

/** All sections; the order is set below from GROUPS. Each part's sections live in src/content/guidelines/. */
export const GUIDE: GuideSection[] = [...FOUNDATIONS, ...COMPONENTS, ...MAPS, ...CONTENT, ...PROCESS];

/** The parts of the guide; `key` marks the sections shown first (starred) in the contents (Foundations only). */
export const GROUPS: { title: string; slug: string; ids: string[]; key: string[] }[] = [
  {
    title: 'Foundations',
    slug: '',
    key: ['essentials', 'principles', 'brand', 'tile-grid'],
    ids: [
      'essentials',
      'principles',
      'brand',
      'tokens',
      'colour',
      'surfaces',
      'typeface',
      'typography',
      'iconography',
      'layout',
      'tile-grid',
      'shape',
      'motion',
    ],
  },
  {
    title: 'Components',
    slug: 'components',
    key: [],
    ids: [
      'heroes',
      'headers',
      'buttons',
      'links',
      'link-rows',
      'forms',
      'switches',
      'tags',
      'tabs',
      'accordion',
      'navigation',
      'breadcrumbs',
      'footer',
      'cards',
      'people',
      'logo-walls',
      'tables',
      'stats',
      'code',
      'tooltips',
      'menus',
      'overlays',
      'feedback',
      'progress',
      'lists',
      'timeline',
      'quotes',
      'carousels',
      'notes',
      'footnotes',
    ],
  },
  {
    title: 'Maps',
    slug: 'maps',
    key: [],
    ids: ['maps', 'map-loading', 'map-markers', 'map-popups', 'map-puck', 'map-controls', 'data-viz'],
  },
  { title: 'Content', slug: 'content', key: [], ids: ['writing', 'mechanics', 'imagery', 'accessibility'] },
  { title: 'Channels and process', slug: 'process', key: [], ids: ['performance', 'channels', 'contributors', 'checklist'] },
];
// Within each part, sections run in alphabetical order, the starred (key) ones first; the page
// follows the same order as its contents.
const titleOf = (id: string) => GUIDE.find((x) => x.id === id)!.title;
for (const g of GROUPS) {
  const rest = g.ids.filter((id) => !g.key.includes(id)).sort((a, b) => titleOf(a).localeCompare(titleOf(b), 'en'));
  g.ids = [...g.key, ...rest];
}
for (const g of GROUPS) for (const id of g.ids) GUIDE.find((x) => x.id === id)!.group = g.title;
// The page and the Markdown follow the contents order: sort the sections by their place in GROUPS
const ORDER = GROUPS.flatMap((g) => g.ids);
GUIDE.sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));

/** Each part of the guidelines is its own page; Foundations is /design-guidelines/ itself. */
export const partHref = (slug: string) => `/design-guidelines/${slug ? `${slug}/` : ''}`;
const partOf = (id: string) => GROUPS.find((g) => g.ids.includes(id)) ?? GROUPS[0];
/** Where a section lives: its part's page and its anchor. */
export const sectionHref = (id: string) => `${partHref(partOf(id).slug)}#${id}`;

const LEVEL_LABEL: Record<RuleLevel, string> = { must: 'Must', should: 'Should', avoid: 'Avoid' };
export const levelLabel = (l: RuleLevel) => LEVEL_LABEL[l];

/** The guidelines as one Markdown document (served at /design-guidelines.md). */
export function guidelinesMarkdown(siteUrl = SITE_URL): string {
  const out: string[] = [
    '# maplibre.org design guidelines',
    '',
    `How maplibre.org looks and reads. Brand assets (logos, colours, the ${BRAND_TYPEFACE.name} typeface, slide templates): ${siteUrl}/brand-assets/. This page online: ${siteUrl}/design-guidelines/.`,
    '',
    'Rules use three levels: **Must** (required), **Should** (expected unless there is a reason), **Avoid** (do not, unless there is a strong reason).',
    '',
  ];
  let group = '';
  for (const s of GUIDE) {
    if (s.group && s.group !== group) {
      group = s.group;
      out.push(`## ${group}`, '');
    }
    out.push(`### ${s.title}`, '', s.summary, '');
    for (const r of s.rules) out.push(`- **${LEVEL_LABEL[r.level]}:** ${r.text}`);
    for (const t of tablesOf(s)) {
      if (t.title) out.push('', `#### ${t.title}`);
      out.push('', `| ${t.head.join(' | ')} |`, `| ${t.head.map(() => '---').join(' | ')} |`);
      for (const row of t.rows) out.push(`| ${row.join(' | ')} |`);
    }
    out.push('');
  }
  return out.join('\n');
}
