import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import type { ReactNode } from 'react';
import { SectionHeader, StatStrip, LinkRows, Tag } from '@/components/ui';
import { QuoteCarousel } from '@/components/ui/QuoteCarousel';
import { QUOTES } from '@/components/sections/Switch';
import { Avatar } from '@/components/content/Avatar';
import { SponsorWall } from '@/components/content/SponsorWall';
import { FootnoteScope, FootnoteRef, Footnotes } from '@/components/footnotes';
import { MapLoader } from '@/components/maps/MapLoader';
import { MapFrame } from '@/components/maps/MapFrame';
import { projects } from '@/content/projects';
import { avatarFor, people, sitePages } from '@/content/site';
import { LiveAccordion } from './LiveAccordion';
import { LiveSwitch } from './LiveSwitch';

const NOTES = ['hero-map', 'github-live'] as const;

/**
 * Visuals for the components the site uses beyond the basics, each built from the real component
 * (or its exact markup), keyed by guideline section id.
 */
export const MORE_VISUALS: Record<string, ReactNode> = {
  heroes: (
    <ul className="ml-dheroes" aria-label="The five hero layouts (diagrams)">
      {[
        { k: 'home', name: 'Home', use: 'Home page' },
        { k: 'overview', name: 'Overview', use: 'Products, Developers, Community, About' },
        { k: 'product', name: 'Product', use: 'Each product page' },
        { k: 'page', name: 'Page', use: 'Every other page' },
        { k: 'notfound', name: 'Not found', use: '404' },
      ].map((h) => (
        <li key={h.k}>
          <span className="ml-dheroes__frame" data-kind={h.k} aria-hidden>
            <i className="ml-dheroes__menu" />
            <i className="ml-dheroes__visual" />
            <span className="ml-dheroes__copy">
              <i className="ml-dheroes__eyebrow" />
              <i className="ml-dheroes__title" />
              <i className="ml-dheroes__lead" />
              <span className="ml-dheroes__btns">
                <i />
                <i />
              </span>
            </span>
          </span>
          <strong>{h.name}</strong>
          <small>{h.use}</small>
        </li>
      ))}
    </ul>
  ),
  surfaces: (
    <div className="ml-doverlay">
      {(['light', 'dark'] as const).map((tone) => (
        <figure key={tone} data-tone={tone}>
          <div className="ml-doverlay__map">
            {/* Overlay glass: the same switcher on every map style, as on the home page's Live examples */}
            <div
              className="ml-segmented ml-doverlay__pill"
              data-surface="glass-overlay"
              role="group"
              aria-label={`Overlay glass on a ${tone} map (example)`}
            >
              {['Liberty', 'Positron', 'Bright', 'Dark'].map((n, i) => (
                <button key={n} type="button" aria-pressed={i === (tone === 'light' ? 0 : 3)} tabIndex={-1}>
                  {n}
                </button>
              ))}
            </div>
          </div>
          <figcaption>Overlay glass on a {tone} map: the same pill, the same white text</figcaption>
        </figure>
      ))}
    </div>
  ),
  headers: (
    // A specimen, not part of this page's outline: hidden from assistive tech so its H2 is not a heading here
    <div className="ml-dsample ml-dmore" aria-hidden>
      <SectionHeader eyebrow="In this section" title="Who we are and how we work." />
    </div>
  ),
  accordion: (
    <div className="ml-dmore">
      <LiveAccordion />
    </div>
  ),
  breadcrumbs: (
    <div className="ml-dsample ml-dmore">
      <Breadcrumbs
        trail={[{ href: '/about/', label: 'About' }, { href: '/about/roadmap/', label: 'Roadmap' }, { label: 'MapLibre GL JS' }]}
      />
    </div>
  ),
  switches: (
    <div className="ml-dsample ml-dmore ml-dmore__row">
      <LiveSwitch label="3D buildings" initial />
      <LiveSwitch label="Labels" />
      <LiveSwitch label="Terrain" disabled />
    </div>
  ),
  'link-rows': (
    <div className="ml-dmore">
      <LinkRows
        items={[
          { href: '/products/gl-js/', title: 'MapLibre GL JS', body: 'Vector maps in the browser with WebGL.' },
          { href: '/products/native/', title: 'MapLibre Native', body: 'iOS, Android, desktop and servers.' },
          { href: '/products/martin/', title: 'Martin', body: 'A tile server for PostGIS, PMTiles and MBTiles.' },
        ]}
      />
    </div>
  ),
  stats: (
    <div className="ml-dmore">
      <StatStrip
        theme="light"
        label="MapLibre at a glance (example)"
        items={[
          { k: '2020', l: 'Founded as a community fork' },
          { k: String(projects.length), l: 'Official open-source products' },
          { k: String(people.board.length), l: 'Elected Governing Board members' },
          { k: String(sitePages.sponsors.gold.length + sitePages.sponsors.silver.length), l: 'Sponsorship Program members' },
        ]}
      />
    </div>
  ),
  people: (
    <div className="ml-dsample ml-dmore ml-dmore__row">
      {people.board.slice(0, 4).map((p) => (
        <span key={p.slug} className="ml-dperson">
          <Avatar src={avatarFor(p.slug)} name={p.name} size={48} />
          <span>{p.name}</span>
        </span>
      ))}
      <span className="ml-dperson">
        <Avatar name={people.board[0].name} size={48} />
        <span>Without a photo: initials</span>
      </span>
    </div>
  ),
  'logo-walls': (
    <div className="ml-dmore">
      <SponsorWall gold={sitePages.sponsors.gold} silver={sitePages.sponsors.silver.slice(0, 5)} />
    </div>
  ),
  timeline: (
    <div className="ml-dsample ml-dmore">
      <ol className="ml-timeline">
        <li>
          <time className="ml-timeline__date">Dec 2020</time>
          <div>
            <h3 className="ml-timeline__t">MapLibre is founded</h3>
            <p className="ml-muted">A community fork of Mapbox GL JS v1, before its licence changed.</p>
          </div>
        </li>
        <li>
          <time className="ml-timeline__date">Jan 2024</time>
          <div>
            <h3 className="ml-timeline__t">Metal on iOS</h3>
            <p className="ml-muted">MapLibre Native for iOS 6.0.0 ships with a Metal renderer.</p>
          </div>
        </li>
      </ol>
    </div>
  ),
  progress: (
    <div className="ml-dsample ml-dmore">
      <div className="ml-rm-total" aria-label="Roadmap items by status (example)">
        <div className="ml-rm-bar">
          <span className="ml-rm-bar__seg ml-status--released" style={{ flexGrow: 6 }} title="Released: 6" />
          <span className="ml-rm-bar__seg ml-status--in-progress" style={{ flexGrow: 4 }} title="In progress: 4" />
          <span className="ml-rm-bar__seg ml-status--partially-funded" style={{ flexGrow: 2 }} title="Partially funded: 2" />
          <span
            className="ml-rm-bar__seg ml-status--under-consideration"
            style={{ flexGrow: 3 }}
            title="Under consideration: 3"
          />
        </div>
        <ul className="ml-rm-legend">
          <li>
            <span className="ml-rm-dot ml-status--released" /> 6 Released
          </li>
          <li>
            <span className="ml-rm-dot ml-status--in-progress" /> 4 In progress
          </li>
          <li>
            <span className="ml-rm-dot ml-status--partially-funded" /> 2 Partially funded
          </li>
          <li>
            <span className="ml-rm-dot ml-status--under-consideration" /> 3 Under consideration
          </li>
        </ul>
      </div>
      <ol className="ml-dsteps">
        <li data-done>Install the package</li>
        <li data-current>Add a map to the page</li>
        <li>Choose a style</li>
      </ol>
    </div>
  ),
  carousels: (
    <div className="ml-dmore">
      <QuoteCarousel quotes={QUOTES} label="Quotes (example)" />
    </div>
  ),
  footnotes: (
    <div className="ml-dmore">
      <FootnoteScope keys={NOTES}>
        <p className="ml-dsample ml-dmore__para">
          The homepage globe is a live MapLibre GL JS map
          <FootnoteRef k="hero-map" />, and its numbers come live from GitHub
          <FootnoteRef k="github-live" />.
        </p>
        <Footnotes keys={NOTES} />
      </FootnoteScope>
    </div>
  ),
  footer: (
    <div className="ml-dsample ml-dmore">
      <p className="ml-muted">
        The site footer closes every page: see it at the bottom of this one. <Tag>Global</Tag>
      </p>
    </div>
  ),
  'map-loading': (
    <div className="ml-dmore">
      <div className="ml-dloading">
        <figure>
          <span className="ml-dloading__stage" data-theme="dark">
            <MapLoader size="lg" />
          </span>
          <figcaption>Loading a map (lg, dark)</figcaption>
        </figure>
        <figure>
          <span className="ml-dloading__stage">
            <MapLoader size="md" tone="light" label="Loading style" />
          </span>
          <figcaption>Switching style (md, light)</figcaption>
        </figure>
        <figure>
          <span className="ml-dloading__stage" data-theme="dark">
            <MapLoader size="md" label="Building 3D layers" progress={0.6} />
          </span>
          <figcaption>With progress (60%)</figcaption>
        </figure>
        <figure>
          <span className="ml-dloading__stage" data-theme="dark">
            <MapLoader size="sm" label="Loading tiles" />
          </span>
          <figcaption>Busy on a ready map (sm)</figcaption>
        </figure>
      </div>
      <div className="ml-dloading ml-dloading--fail">
        <MapFrame status="error" label="A map that failed to load (example)" className="ml-dloading__frame" />
        <MapFrame status="unsupported" label="A map without WebGL 2 (example)" className="ml-dloading__frame" />
      </div>
    </div>
  ),
};
