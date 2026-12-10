import Link from '@/components/ui/Link';
import { ecosystem, maintainerLabel, projects, type EcosystemItem } from '@/content/projects';
import { SmartLink, ArrowLink } from '@/components/ui';
import { ArrowUpRight } from '@/components/site/Icons';

/** What each card is, at a glance. */
type Tag = 'Native SDK' | 'Web SDK' | 'Plugin' | 'Navigation' | 'Specification' | 'Tool' | 'Directory';

/** Cards in display order, grouped by type. */
const PICKS: [name: string, tag: Tag][] = [
  ['MapLibre React Native', 'Native SDK'],
  ['Flutter MapLibre GL', 'Native SDK'],
  ['MapLibre Compose', 'Native SDK'],
  ['SwiftUI DSL', 'Native SDK'],
  ['react-map-gl', 'Web SDK'],
  ['ngx-maplibre-gl', 'Web SDK'],
  ['MapLibre Native Qt', 'Native SDK'],
  ['MapLibre GL Directions', 'Plugin'],
  ['MapLibre GL Geocoder', 'Plugin'],
  ['MapLibre Navigation Android', 'Navigation'],
  ['MapLibre Navigation iOS', 'Navigation'],
  ['MapLibre Style Specification', 'Specification'],
  ['MapLibre Tile Specification', 'Specification'],
  ['Maputnik', 'Tool'],
  ['Make with MapLibre', 'Directory'],
  ['Awesome MapLibre', 'Directory'],
];

// The specifications are core projects, not ecosystem entries, so adapt them to the card shape.
const spec = (slug: 'style-spec' | 'tile-spec'): EcosystemItem => {
  const p = projects.find((x) => x.slug === slug)!;
  return { name: p.name, description: p.role + '.', href: p.repo, kind: 'official', category: 'Specification' };
};
const all: EcosystemItem[] = [...ecosystem, spec('style-spec'), spec('tile-spec')];
/** The cards shown, resolved from the picks (exported for tests). */
export const picked = PICKS.flatMap(([n, tag]) => {
  const e = all.find((x) => x.name === n);
  return e ? [{ ...e, tag }] : [];
});

/** "Also in the ecosystem": eight bindings and tools around the five core products; the rest are on Plugins & tools. */
export function EcosystemMore() {
  return (
    <section className="ml-section ml-ecomore" data-theme="paper" data-nav-theme="light" aria-labelledby="ecomore-title">
      <div className="ml-container ml-container--wide">
        <header className="ml-ecomore__head">
          <div>
            <h2 id="ecomore-title" className="ml-ecomore__title">
              Also in the ecosystem.
            </h2>
            <p className="ml-muted">Framework bindings, plugins, specifications and tools, all developed in the open.</p>
          </div>
          <ArrowLink href="/products/#relationships">How the products relate</ArrowLink>
        </header>
        <ul className="ml-ecomore__grid">
          {picked.slice(0, 8).map((e) => (
            <li key={e.name}>
              <SmartLink href={e.href} className="ml-ecomore__card">
                <span className="ml-ecomore__cat" data-tag={e.tag}>
                  {e.tag}
                </span>
                <strong className="ml-ecomore__name">
                  {e.name} <ArrowUpRight size={13} />
                </strong>
                <span className="ml-ecomore__desc">{e.description}</span>
                <span className={`ml-ecomore__who ml-ecomore__who--${e.kind}`}>{maintainerLabel[e.kind]}</span>
              </SmartLink>
            </li>
          ))}
        </ul>
        <p className="ml-ecomore__more ml-small">
          <Link href="/developers/plugins-and-tools/">See every plugin, integration and tool</Link>
        </p>
      </div>
    </section>
  );
}
