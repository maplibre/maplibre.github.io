import type { ReactNode } from 'react';
import { ArrowRight, ArrowUpRight, Copy, Download, Search } from '@/components/site/Icons';
import { ModeGrid, type ModeId } from './ModeGrid';
import { LiveTabs } from './LiveTabs';
import { LiveMenuMap } from './LiveMenuMap';
import { Callout } from '@/components/site/Callout';
import { NavSpecimen } from './NavSpecimen';

const LOGO = '/m/img/maplibre-logos/';
const isLight = (m: ModeId) => m === 'default-light' || m === 'glass-light';

/**
 * A compact example of each guideline section, shown in all four modes (default light, default dark,
 * glass light, glass dark). Keyed by section id in content/designGuidelines.
 */
export const MODE_SAMPLES: Record<string, ReactNode> = {
  brand: (
    <ModeGrid
      render={(m) => (
        <img
          className="ml-ms-logo"
          src={`${LOGO}${isLight(m) ? 'maplibre-logo-for-light-bg.svg' : 'maplibre-logo-for-dark-bg.svg'}`}
          alt={`MapLibre logo for ${isLight(m) ? 'light' : 'dark'} backgrounds`}
        />
      )}
    />
  ),
  colour: (
    <ModeGrid>
      <div className="ml-ms-stack">
        <strong className="ml-ms-fg">Heading</strong>
        <span className="ml-ms-secondary">Supporting text</span>
        <span className="ml-ms-muted">Caption</span>
        <span className="ml-ms-accent">Link →</span>
      </div>
    </ModeGrid>
  ),
  surfaces: (
    <ModeGrid>
      <div className="ml-ms-stack">
        <strong className="ml-ms-fg">Matterhorn</strong>
        <span className="ml-ms-muted">4,478 m · Pennine Alps</span>
      </div>
    </ModeGrid>
  ),
  typeface: (
    <ModeGrid>
      <div className="ml-ms-stack">
        <span className="ml-ms-alata">Alata</span>
        <span className="ml-ms-inter">Inter Semibold</span>
        <code className="ml-ms-mono">JetBrains Mono</code>
      </div>
    </ModeGrid>
  ),
  typography: (
    <ModeGrid>
      <div className="ml-ms-stack">
        <span className="ml-ms-label">Label</span>
        <span className="ml-ms-alata">Page title</span>
        <strong className="ml-ms-fg">Card title</strong>
        <span className="ml-ms-secondary">Body text that people read.</span>
      </div>
    </ModeGrid>
  ),
  iconography: (
    <ModeGrid>
      <div className="ml-ms-row ml-ms-fg">
        <Search size={18} />
        <Copy size={18} />
        <Download size={18} />
        <ArrowRight size={18} />
        <ArrowUpRight size={18} />
      </div>
    </ModeGrid>
  ),
  shape: (
    <ModeGrid self>
      <div className="ml-ms-row">
        <i className="ml-ms-box" style={{ borderRadius: 'var(--ml-radius-sm)' }} />
        <i className="ml-ms-box" style={{ borderRadius: 'var(--ml-radius-lg)', boxShadow: 'var(--ml-shadow-1)' }} />
        <i className="ml-ms-box ml-ms-box--pill" />
      </div>
    </ModeGrid>
  ),
  buttons: (
    <ModeGrid self>
      <div className="ml-ms-stack">
        <span className="ml-btn ml-btn--sm">Get started</span>
        <span className="ml-btn ml-btn--sm ml-btn--ghost">Read the docs</span>
      </div>
    </ModeGrid>
  ),
  links: (
    <ModeGrid>
      <p className="ml-ms-secondary ml-ms-prose">
        Read the <span className="ml-ms-link">Style Spec</span> first.
      </p>
      <span className="ml-ms-accent">Learn more →</span>
    </ModeGrid>
  ),
  forms: (
    <ModeGrid self>
      <label className="ml-ms-field">
        <span>Zoom</span>
        <input type="text" defaultValue="12" readOnly />
      </label>
    </ModeGrid>
  ),
  tags: (
    <ModeGrid self>
      <div className="ml-ms-row">
        <span className="ml-tag">Plugin</span>
        <span className="ml-tag ml-tag--official">Official</span>
        <span className="ml-tag ml-tag--org">MapLibre org</span>
        <span className="ml-tag ml-tag--third">Third party</span>
      </div>
    </ModeGrid>
  ),
  tabs: <ModeGrid self rows render={(m) => <LiveTabs id={`tabs-${m}`} />} />,
  navigation: (
    <>
      <ModeGrid
        self
        rows
        only={['default-light', 'default-dark', 'glass-light', 'glass-dark']}
        render={(m) => <NavSpecimen tone={m.endsWith('dark') ? 'dark' : 'light'} />}
      />
      {/* The dropdown panel of the top menu, open on Products */}
      <ModeGrid
        self
        rows
        only={['default-light', 'default-dark']}
        render={(m) => <NavSpecimen open tone={m.endsWith('dark') ? 'dark' : 'light'} />}
      />
    </>
  ),
  cards: (
    <ModeGrid self>
      <div className="ml-ms-card">
        <span className="ml-ms-label">Data</span>
        <strong className="ml-ms-fg">Clusters</strong>
        <span className="ml-ms-muted">Group thousands of points.</span>
      </div>
    </ModeGrid>
  ),
  tables: (
    <ModeGrid self>
      <table className="ml-ms-table">
        <tbody>
          <tr>
            <td>Zoom</td>
            <td>12</td>
          </tr>
          <tr>
            <td>Pitch</td>
            <td>60°</td>
          </tr>
        </tbody>
      </table>
    </ModeGrid>
  ),
  code: (
    <ModeGrid self>
      <p className="ml-ms-secondary ml-ms-prose">
        Run <code className="ml-dcode">npm i maplibre-gl</code>, then <kbd className="ml-kbd">⌘K</kbd>.
      </p>
    </ModeGrid>
  ),
  tooltips: (
    <ModeGrid self>
      <span className="ml-ms-tipwrap">
        <span className="ml-dtip">Copy code</span>
        <button type="button" className="ml-btn ml-btn--sm ml-btn--ghost ml-btn--icon" aria-label="Copy code">
          <Copy size={15} />
        </button>
      </span>
    </ModeGrid>
  ),
  menus: <LiveMenuMap />,
  overlays: (
    <ModeGrid self>
      <div className="ml-ms-card ml-ms-dialog">
        <strong className="ml-ms-fg">Leave Studio?</strong>
        <span className="ml-ms-muted">Your map is saved.</span>
        <span className="ml-btn ml-btn--sm">Leave</span>
      </div>
    </ModeGrid>
  ),
  feedback: (
    <ModeGrid self>
      <div className="ml-ms-stack">
        <span className="ml-ms-status" data-kind="ok">
          ✓ Copied
        </span>
        <span className="ml-ms-status" data-kind="err">
          ✕ Style failed to load
        </span>
      </div>
    </ModeGrid>
  ),
  lists: (
    <ModeGrid>
      <ul className="ml-ms-list">
        <li>Vector tiles</li>
        <li>3D terrain</li>
        <li>Globe view</li>
      </ul>
    </ModeGrid>
  ),
  quotes: (
    <ModeGrid>
      <blockquote className="ml-ms-quote">
        “Our maps finally feel like ours.”
        <cite>Name, role, organisation</cite>
      </blockquote>
    </ModeGrid>
  ),
  notes: (
    <ModeGrid self>
      <div className="ml-ms-stack ml-ms-callouts">
        <Callout kind="note">Needs WebGL 2.</Callout>
        <Callout kind="warning">Breaks v4 styles.</Callout>
        <Callout kind="error">Style failed to load.</Callout>
      </div>
    </ModeGrid>
  ),
  accessibility: (
    <ModeGrid>
      <span className="ml-btn ml-btn--sm ml-btn--ghost ml-ms-focus">Focused</span>
    </ModeGrid>
  ),
};
