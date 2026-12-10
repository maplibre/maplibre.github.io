import Link from '@/components/ui/Link';
import type { ReactNode } from 'react';
import '@/styles/brand-guide.css';
import { BRAND_COLORS } from '@/content/brand';
import { LogoUsage } from './LogoUsage';
import { LiveMapControls } from './LiveMapControls';
import { TileGrid } from './TileGrid';
import { LiveDataMap } from './LiveDataMap';
import { MarkerSpecimen, PopupSpecimen } from './MapSpecimens';
import { CodeBlock } from '@/components/site/CodeBlock';
import { Copy, Search } from '@/components/site/Icons';
import { Callout } from '@/components/site/Callout';
import { HEXES, labelOn, MAP_ICONS, PRINCIPLES, PUCKS, RADII, RAMPS, ROLE_SPECIMEN, SPACE, TYPE } from './designGuideData';

/**
 * The website design guidelines (/design-guidelines/). Every sample is drawn with the site's own tokens
 * (src/styles/tokens.css), so the page shows what the site actually uses.
 */

/**
 * Visual samples, keyed by guideline section id (content/designGuidelines). Each one renders inside
 * its section, next to the rules it illustrates.
 */
export const GUIDE_VISUALS: Record<string, ReactNode> = {
  'tile-grid': <TileGrid />,
  'data-viz': <LiveDataMap />,
  'map-markers': <MarkerSpecimen />,
  'map-popups': <PopupSpecimen />,
  'map-puck': (
    <div className="ml-dmapicons">
      {/* The puck is drawn by GeolocateControl, not a button icon: shown with its own classes */}
      <section className="ml-dmapicons__control" data-size="full" aria-label="Location puck">
        <h4>Location puck</h4>
        <ul>
          {PUCKS.map(([label, cls, code]) => (
            <li key={label}>
              <span className="ml-dmapicons__puck" aria-hidden>
                {cls.includes('accuracy') && (
                  <span className="maplibregl-user-location-accuracy-circle" style={{ width: 52, height: 52 }} />
                )}
                {cls.includes('heading') && <span className="ml-puck__heading" style={{ ['--heading' as string]: '35deg' }} />}
                <span
                  className={`maplibregl-user-location-dot ${cls.includes('stale') ? 'maplibregl-user-location-dot-stale' : ''}`}
                />
              </span>
              <span>{label}</span>
              <code>{code}</code>
            </li>
          ))}
        </ul>
      </section>
    </div>
  ),
  'map-controls': (
    <div className="ml-dguide">
      <div className="ml-dmapicons">
        {MAP_ICONS.map((c) => (
          <section
            key={c.control}
            className="ml-dmapicons__control"
            data-size={c.states.length > 3 ? 'full' : c.states.length === 3 ? 'wide' : undefined}
            aria-label={`${c.control} control`}
          >
            <h4>{c.control}</h4>
            <ul>
              {c.states.map(([file, label, state]) => (
                <li key={label} data-state={state}>
                  <span className="ml-dmapicons__btn" aria-hidden>
                    <i
                      style={{ maskImage: `url(/icons/map/ml-${file}.svg)`, WebkitMaskImage: `url(/icons/map/ml-${file}.svg)` }}
                    />
                  </span>
                  <span>{label}</span>
                  <code>ml-{file}.svg</code>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <LiveMapControls />
    </div>
  ),
  tokens: (
    // A colour specimen: each label sits on its own swatch (labelOn picks white or navy), so some
    // mid tones can't reach 4.5:1 either way; the contrast check skips it
    <div className="ml-dguide__ramps" data-contrast-skip>
      {RAMPS.map((r) => (
        <div key={r.name} className="ml-dguide__ramp">
          {r.steps.map(([step, brand]) => (
            <span
              key={step}
              style={{ background: `var(--ml-${r.name}-${step})`, color: labelOn(HEXES[`${r.name}-${step}`]) }}
              data-brand={brand ? '' : undefined}
            >
              <code>
                {r.name}-{step}
              </code>
              <small>{HEXES[`${r.name}-${step}`]}</small>
              {brand && <b>{brand}</b>}
            </span>
          ))}
        </div>
      ))}
    </div>
  ),
  principles: (
    <div className="ml-dguide__principles">
      {PRINCIPLES.map(([t, b]) => (
        <div key={t} className="ml-dguide__card">
          <h3>{t}</h3>
          <p>{b}</p>
        </div>
      ))}
    </div>
  ),
  brand: <LogoUsage />,
  colour: (
    <div className="ml-dcol">
      <div className="ml-dcol__brand">
        {BRAND_COLORS.map((c) => (
          <a key={c.hex} className="ml-dcol__swatch" href="/brand-assets/#colours" style={{ ['--c' as string]: c.hex }}>
            <span className="ml-dcol__chip" />
            <strong>{c.name}</strong>
            <code>{c.hex}</code>
            <small>{c.use}</small>
          </a>
        ))}
      </div>
      <div className="ml-dcol__themes">
        {(['light', 'dark'] as const).map((theme) => (
          <div key={theme} className="ml-dcol__theme" data-theme={theme === 'dark' ? 'dark' : 'light'}>
            <p className="ml-dcol__tname">{theme === 'dark' ? 'Dark sections' : 'Light pages'}</p>
            {ROLE_SPECIMEN[theme].map((r) => (
              <div key={r.token} className="ml-dcol__role">
                <span className="ml-dcol__sample" style={r.style}>
                  {r.sample}
                </span>
                <code>{r.token}</code>
                <span className="ml-dcol__ratio">{r.ratio}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  ),
  typeface: (
    <ul className="ml-dtype__faces">
      <li>
        <span style={{ fontFamily: 'var(--ml-font-display)' }}>Alata</span>
        <small>Headings 28 px and up: hero, page titles, section headings. Regular only.</small>
      </li>
      <li>
        <span style={{ fontFamily: 'var(--ml-font-text)', fontWeight: 'var(--ml-weight-semibold)' }}>Inter</span>
        <small>Everything read or clicked: body, leads, card titles, buttons, navigation.</small>
      </li>
      <li>
        <span style={{ fontFamily: 'var(--ml-font-mono)' }}>JetBrains Mono</span>
        <small>Code, token names, file names and commands.</small>
      </li>
    </ul>
  ),
  typography: (
    <ul className="ml-dguide__type">
      {TYPE.map((t) => (
        <li key={t.name}>
          <span className="ml-dguide__meta">
            <strong>{t.name}</strong>
            <code>{t.token}</code>
          </span>
          <span style={t.style}>{t.sample}</span>
        </li>
      ))}
    </ul>
  ),
  layout: (
    <div className="ml-dguide__space">
      {SPACE.map((x) => (
        <span key={x} className="ml-dguide__bar">
          <i style={{ width: `var(${x})`, height: `var(${x})` }} />
          <code>{x}</code>
        </span>
      ))}
    </div>
  ),
  shape: (
    <div className="ml-dguide__radii">
      {RADII.map(([r, use]) => (
        <span key={r} className="ml-dguide__radius">
          <i style={{ borderRadius: `var(${r})` }} />
          <code>{r}</code>
          <small>{use}</small>
        </span>
      ))}
    </div>
  ),
  buttons: (
    <div className="ml-dsample">
      <div className="ml-dguide__buttons">
        <span className="ml-btn">Get started</span>
        <span className="ml-btn ml-btn--accent">Download PNG</span>
        <span className="ml-btn ml-btn--ghost">Read the docs</span>
        <span className="ml-btn ml-btn--sm">Small</span>
        <span className="ml-btn ml-btn--ghost ml-btn--icon" aria-label="Search">
          <Search size={18} />
        </span>
      </div>
      <div className="ml-dguide__buttons" data-states>
        <span className="ml-btn">Rest</span>
        <span className="ml-btn" data-state="hover">
          Hover
        </span>
        <span className="ml-btn" data-state="focus">
          Focus
        </span>
        <span className="ml-btn" data-state="pressed">
          Pressed
        </span>
        <span className="ml-btn" data-state="disabled">
          Disabled
        </span>
      </div>
    </div>
  ),
  links: (
    <p className="ml-dsample ml-dsample__prose">
      MapLibre GL JS reads the <Link href="/products/style-spec/">MapLibre Style Spec</Link>, so one style works on the web and in
      native apps. <span className="ml-link-arrow">Read the Style Spec →</span>
    </p>
  ),
  forms: (
    <div className="ml-dsample ml-dsample__forms">
      <label className="ml-dfield">
        <span>Style URL</span>
        <input type="text" placeholder="https://tiles.openfreemap.org/styles/liberty" readOnly />
      </label>
      <label className="ml-dfield" data-error>
        <span>Zoom</span>
        <input type="text" defaultValue="42" readOnly aria-invalid />
        <small>Zoom must be between 0 and 24.</small>
      </label>
      <div className="ml-segmented" role="group" aria-label="Projection">
        <button type="button" aria-pressed="true">
          Globe
        </button>
        <button type="button" aria-pressed="false">
          Mercator
        </button>
      </div>
    </div>
  ),
  tags: (
    <div className="ml-dsample ml-dguide__buttons">
      <span className="ml-tag">Plugin</span>
      <span className="ml-tag ml-tag--official">Official</span>
      <span className="ml-tag ml-tag--org">MapLibre org</span>
      <span className="ml-tag ml-tag--third">Third party</span>
      <span className="ml-dchip">React Native</span>
      <span className="ml-dchip">Flutter</span>
    </div>
  ),
  tooltips: (
    <div className="ml-dsample ml-dsample__tips">
      <span className="ml-dtip-demo">
        <button type="button" className="ml-btn ml-btn--ghost ml-btn--icon" aria-label="Copy code">
          <Copy size={18} />
        </button>
        <span className="ml-dtip" role="tooltip">
          Copy code
        </span>
      </span>
      <span className="ml-dpop">
        <strong>Null Island · 0° N, 0° E</strong>
        Where map data with missing coordinates ends up.
      </span>
    </div>
  ),
  code: (
    <div className="ml-dsample">
      <p className="ml-dsample__prose">
        Install with <code className="ml-dcode">npm i maplibre-gl</code>, then open the palette with{' '}
        <kbd className="ml-kbd">⌘K</kbd>.
      </p>
      <CodeBlock
        title="map.js"
        lang="ts"
        code={
          "import maplibregl from 'maplibre-gl';\n\nconst map = new maplibregl.Map({\n  container: 'map',\n  style: 'https://tiles.openfreemap.org/styles/liberty',\n});"
        }
      />
    </div>
  ),
  notes: (
    <div className="ml-dcallouts">
      <Callout kind="note">MapLibre GL JS needs a browser with WebGL 2.</Callout>
      <Callout kind="tip">
        Press <kbd className="ml-kbd">⌘K</kbd> to search the site and the docs.
      </Callout>
      <Callout kind="important" title="Requires PostGIS 3">
        Martin serves vector tiles from tables only with PostGIS 3.0 or later.
      </Callout>
      <Callout kind="warning">Version 5 removes the legacy style properties. Update your styles before you upgrade.</Callout>
      <Callout kind="error">Style failed to load. Check the URL, then retry.</Callout>
      <Callout kind="success">Map style copied to the clipboard.</Callout>
    </div>
  ),
  motion: (
    <div className="ml-dguide__motion">
      {[
        ['--ml-duration-fast', '160 ms', 'Hover, press, colour'],
        ['--ml-duration-medium', '320 ms', 'Panels, menus'],
        ['--ml-duration-slow', '700 ms', 'Entrances, reveals'],
      ].map(([t, ms, use]) => (
        <span key={t} className="ml-dguide__tempo" style={{ ['--dur' as string]: `var(${t})` }}>
          <i />
          <code>
            {t} · {ms}
          </code>
          <small>{use}</small>
        </span>
      ))}
    </div>
  ),
};

/** Hero visual for the guidelines page: the display face, the accents and the shapes, at a glance. */
export function DesignSpecimen() {
  return (
    <div className="ml-dspec" aria-hidden>
      <span className="ml-dspec__aa">Aa</span>
      <span className="ml-dspec__dots">
        <i style={{ background: 'var(--ml-blue-500)' }} />
        <i style={{ background: 'var(--ml-blue-300)' }} />
        <i style={{ background: 'var(--ml-dark)' }} />
        <i style={{ background: 'var(--ml-gray-50)' }} />
      </span>
      <span className="ml-dspec__shapes">
        <i style={{ borderRadius: 'var(--ml-radius-sm)' }} />
        <i style={{ borderRadius: 'var(--ml-radius-lg)' }} />
        <i style={{ borderRadius: 'var(--ml-radius-pill)' }} />
      </span>
    </div>
  );
}
