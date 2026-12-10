import { ModeGrid, type ModeId } from './ModeGrid';

/** The default marker colour of each mode (see "Markers per mode"). */
const MARKER: Record<ModeId, string> = {
  'default-light': '#285daa',
  'default-dark': '#95befa',
  'glass-light': '#111725',
  'glass-dark': '#ffffff',
};

/** MapLibre's default marker, drawn with the same outline GL JS uses (27 × 41 px). */
function MarkerShape({ color }: { color: string }) {
  const dot = color.toLowerCase() === '#ffffff' ? '#111725' : '#ffffff';
  return (
    <svg className="ml-mspec__marker" width="27" height="41" viewBox="0 0 27 41" aria-hidden>
      <ellipse cx="13.5" cy="35" rx="9" ry="4" fill="#000" opacity="0.18" />
      <path
        fill={color}
        d="M27,13.5 C27,19.07 20.25,27 14.75,34.5 C14.02,35.5 12.98,35.5 12.25,34.5 C6.75,27 0,19.22 0,13.5 C0,6.04 6.04,0 13.5,0 C20.96,0 27,6.04 27,13.5 Z"
      />
      <circle cx="13.5" cy="13.5" r="5.5" fill={dot} />
    </svg>
  );
}

/** Each mode's marker on map imagery. */
export function MarkerSpecimen() {
  return (
    <ModeGrid
      map
      render={(m) => (
        <div className="ml-mspec">
          <MarkerShape color={MARKER[m]} />
          <code className="ml-mspec__code" data-surface={m}>
            {MARKER[m].toUpperCase()}
          </code>
        </div>
      )}
    />
  );
}

/**
 * Each mode's popup, built from GL JS's own popup classes (anchor bottom, tip pointing at the
 * marker), so the site CSS styles it exactly as on a live map.
 */
export function PopupSpecimen() {
  return (
    <ModeGrid
      map
      render={(m) => (
        <div className="ml-mspec ml-mspec--popup" data-popup-surface={m}>
          <div className="maplibregl-popup maplibregl-popup-anchor-bottom ml-lmc__popup">
            <div className="maplibregl-popup-tip" />
            <div className="maplibregl-popup-content">
              <strong>Matterhorn</strong>
              <span>4,478 m · Pennine Alps</span>
            </div>
          </div>
          <MarkerShape color={MARKER[m]} />
        </div>
      )}
    />
  );
}
