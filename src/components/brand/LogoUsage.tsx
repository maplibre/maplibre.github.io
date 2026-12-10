import type { CSSProperties } from 'react';
import '@/styles/brand-guide.css';

const LOGO = '/m/img/maplibre-logos/maplibre-logo-for-light-bg.svg';

const DONTS: { label: string; style: CSSProperties; busy?: boolean }[] = [
  { label: 'Don’t stretch or squash it', style: { transform: 'scaleX(1.45)' } },
  { label: 'Don’t recolour it', style: { filter: 'hue-rotate(150deg) saturate(2.2)' } },
  { label: 'Don’t rotate it', style: { transform: 'rotate(-14deg)' } },
  { label: 'Don’t place it on busy imagery', style: {}, busy: true },
];

/** Logo clear space, minimum size and misuse, shared by Brand assets and the design guidelines. */
export function LogoUsage() {
  return (
    <div className="ml-lusage">
      <figure className="ml-lusage__card">
        <div className="ml-lusage__space">
          <span className="ml-lusage__pad" aria-hidden>
            <img src={LOGO} alt="" />
          </span>
        </div>
        <figcaption>
          <strong>Clear space</strong>
          Keep free space on every side at least the height of the pin’s base (the dashed area).
        </figcaption>
      </figure>
      <figure className="ml-lusage__card">
        <div className="ml-lusage__sizes">
          <img src={LOGO} alt="" style={{ height: 24 }} />
          <img src="/m/img/maplibre-logos/maplibre-logo-square-for-light-bg.svg" alt="" style={{ height: 16 }} />
        </div>
        <figcaption>
          <strong>Minimum size</strong>
          Landscape logo at least 24 px tall on screen (8 mm in print); square mark at least 16 px.
        </figcaption>
      </figure>
      {DONTS.map((d) => (
        <figure key={d.label} className="ml-lusage__card ml-lusage__card--dont">
          <div className={`ml-lusage__dont ${d.busy ? 'ml-lusage__dont--busy' : ''}`}>
            <img src={LOGO} alt="" style={d.style} />
          </div>
          <figcaption>
            <strong>{d.label}</strong>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}
