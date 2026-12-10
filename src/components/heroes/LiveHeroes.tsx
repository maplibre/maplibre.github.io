'use client';

/** Page-specific hero visuals that render live MapLibre maps. */
import { LiveMap } from '@/components/maps/LiveMap';
import { STYLE } from '@/lib/mapStyles';
import { LOGO_BASE, LOGO_PIN, LOGO_VIEWBOX } from '@/components/site/logoPaths';

const CODE = [
  "import { Map } from 'maplibre-gl';",
  '',
  'new Map({',
  "  container: 'map',",
  "  style: 'https://demotiles.maplibre.org/style.json',",
  '  center: [-74.5, 40],',
  '  zoom: 9,',
  '});',
];

/** Developers — the quickstart types itself out, then the map it describes appears. */
export function CodeToMap() {
  return (
    <div className="ml-c2m">
      <div className="ml-c2m__editor" aria-label="Quickstart code">
        <div className="ml-c2m__bar">
          <i />
          <i />
          <i />
          <span>map.ts</span>
        </div>
        <pre>
          {CODE.map((l, i) => (
            <code key={i} style={{ ['--i' as string]: i }}>
              {/* a line too long for a narrow editor wraps after a slash (the style URL), not mid-word */}
              {l ? l.split(/(?<=\/)/).flatMap((part, k) => (k ? [<wbr key={k} />, part] : [part])) : ' '}
            </code>
          ))}
        </pre>
      </div>
      <div className="ml-c2m__result">
        <LiveMap
          label="The map produced by the quickstart code"
          style={STYLE.demotiles}
          camera={{ center: [-74.5, 40], zoom: 3 }}
          interactive={false}
          motion="spin"
        />
      </div>
    </div>
  );
}

/**
 * Brand — the MapLibre square mark in 3D: the official pin and base, stacked into a solid with real
 * depth (CSS 3D), turning slowly and floating above its shadow. Still under reduced motion.
 */
/**
 * The logo's side, seen edge-on. One rim gradient runs down the whole pin side (0–77% of the
 * height); each strip shows its own slice of it, so the side reads as one smooth surface, not
 * bands. A soft horizontal shade on top rounds it.
 */
function sideStrips() {
  const PIN = 77;
  const rim = 'linear-gradient(#7ba4ea, #4a78c6 55%, #1f4c8f)';
  const round = 'linear-gradient(90deg, rgba(11,26,51,0.22), rgba(255,255,255,0.12) 50%, rgba(11,26,51,0.22))';
  const pin = [
    { x: 50, top: 0, height: 15, radius: '50% 50% 0 0 / 40% 40% 0 0' },
    { x: 14, top: 14, height: 33, radius: '0' },
    { x: 50, top: 46, height: 31, radius: '0 0 50% 50% / 0 0 20% 20%' },
  ].map((e) => ({
    ...e,
    background: `${round}, ${rim}`,
    size: `100% 100%, 100% ${(PIN / e.height) * 100}%`,
    // For a background taller than its box, p% offsets it by (box − bg) × p: this lands each
    // strip's slice at its own height in the shared gradient.
    pos: `0 0, 0 ${(e.top / (PIN - e.height)) * 100}%`,
  }));
  return [...pin, { x: 50, top: 82, height: 17, radius: '30%', background: `${round}, #c3cfe4`, size: '100% 100%', pos: '0 0' }];
}

export function BrandMark3D() {
  // Many thin slices, each a little smaller towards the faces (a circular profile), so the edge
  // reads as rounded in side view instead of a flat stepped wall.
  const DEPTH = 30;
  const THICK = 18; // px, front face to back face
  return (
    <div className="ml-logo3d" aria-hidden>
      <div className="ml-logo3d__float">
        <div className="ml-logo3d__spin">
          {Array.from({ length: DEPTH }, (_, i) => {
            const face = i === 0 ? 'back' : i === DEPTH - 1 ? 'front' : undefined;
            const t = (i / (DEPTH - 1)) * 2 - 1; // -1 back … 1 front
            const scale = 0.955 + 0.045 * Math.sqrt(1 - t * t);
            return (
              <svg
                key={i}
                className="ml-logo3d__layer"
                viewBox={LOGO_VIEWBOX}
                style={{ transform: `translateZ(${(t * THICK) / 2}px) scale(${scale.toFixed(4)})` }}
                data-face={face}
              >
                {/* Faces in the bright gradient; the side a shade deeper in the same blue, so the
                    mark reads as solid without the edge flashing to a different colour */}
                <path d={LOGO_PIN} fill={face ? 'url(#l3d-face)' : 'url(#l3d-rim)'} fillRule="evenodd" />
                <path d={LOGO_BASE} fill={face ? '#eef3fc' : '#c3cfe4'} />
                {face && <path className="ml-logo3d__shade" d={LOGO_PIN} fill="#0b1a33" fillRule="evenodd" opacity={0} />}
                {face === 'front' && <path className="ml-logo3d__gloss" d={LOGO_PIN} fill="url(#l3d-gloss)" fillRule="evenodd" />}
              </svg>
            );
          })}
          {/* Edge-on, every slice is a hairline: these strips, turned to face sideways, are the mark's
              side so it never vanishes for a frame mid-turn. Each sits inside solid material (beside
              the hole on the ring band), so from the front it stays hidden between the faces. */}
          {sideStrips().map((e) => (
            <span
              key={e.top}
              aria-hidden
              style={{
                position: 'absolute',
                left: `calc(${e.x}% - ${THICK / 2}px)`,
                top: `${e.top}%`,
                width: THICK,
                height: `${e.height}%`,
                borderRadius: e.radius,
                background: e.background,
                backgroundSize: e.size,
                backgroundPosition: e.pos,
                backgroundRepeat: 'no-repeat',
                transform: 'rotateY(90deg)',
              }}
            />
          ))}
        </div>
      </div>
      <span className="ml-logo3d__shadow" />
      <svg width="0" height="0" style={{ position: 'absolute' }}>
        <defs>
          <linearGradient id="l3d-face" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#95befa" />
            <stop offset="0.55" stopColor="#5f8fdc" />
            <stop offset="1" stopColor="#285daa" />
          </linearGradient>
          {/* The side: the same blues a step deeper, rounded edge lit across its middle */}
          <linearGradient id="l3d-rim" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#7ba4ea" />
            <stop offset="0.55" stopColor="#4a78c6" />
            <stop offset="1" stopColor="#1f4c8f" />
          </linearGradient>
          <radialGradient id="l3d-gloss" cx="0.32" cy="0.22" r="0.55">
            <stop offset="0" stopColor="#ffffff" stopOpacity="0.75" />
            <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
        </defs>
      </svg>
    </div>
  );
}
