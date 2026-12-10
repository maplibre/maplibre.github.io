/**
 * Turn-by-turn text for OSRM route steps (the format maplibre-gl-directions requests by default).
 * Kept as plain functions so they can be unit-tested.
 */
export interface OsrmStep {
  name?: string;
  ref?: string;
  distance: number;
  maneuver: { type: string; modifier?: string; location: [number, number]; exit?: number; bearing_after?: number };
}

const COMPASS = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
const compass = (deg = 0) => COMPASS[Math.round((((deg % 360) + 360) % 360) / 45) % 8];

const ordinal = (n: number) =>
  `${n}${n % 10 === 1 && n % 100 !== 11 ? 'st' : n % 10 === 2 && n % 100 !== 12 ? 'nd' : n % 10 === 3 && n % 100 !== 13 ? 'rd' : 'th'}`;

/** "450 m", "1.2 km". */
export function formatDistance(m: number) {
  return m < 1000 ? `${Math.max(10, Math.round(m / 10) * 10)} m` : `${(m / 1000).toFixed(m < 10000 ? 1 : 0)} km`;
}

/** One instruction, e.g. "Turn left onto Unter den Linden". `last` marks the final arrival. */
export function describeStep(step: OsrmStep, last = true): string {
  const { type, modifier, exit, bearing_after } = step.maneuver;
  const road = step.name || step.ref || '';
  const onto = road ? ` onto ${road}` : '';
  const dir = modifier ? modifier.replace('slight ', 'slightly ') : '';
  switch (type) {
    case 'depart':
      return `Head ${compass(bearing_after)}${road ? ` on ${road}` : ''}`;
    case 'arrive':
      return last ? 'Arrive at your destination' : 'Arrive at your stop';
    case 'roundabout':
    case 'rotary':
      return `At the roundabout, take the ${ordinal(exit ?? 1)} exit${onto}`;
    case 'merge':
      return `Merge${dir ? ` ${dir}` : ''}${onto}`;
    case 'on ramp':
      return `Take the ramp${dir ? ` on the ${dir}` : ''}${onto}`;
    case 'off ramp':
      return `Take the exit${dir ? ` on the ${dir}` : ''}${onto}`;
    case 'fork':
      return `Keep ${dir || 'straight'} at the fork${onto}`;
    case 'end of road':
      return `At the end of the road, turn ${dir || 'ahead'}${onto}`;
    case 'new name':
    case 'continue':
      return dir && dir !== 'straight' ? `Bear ${dir}${onto}` : `Continue${road ? ` on ${road}` : ''}`;
    default:
      // "turn" and anything newer the router may add
      if (dir === 'uturn') return `Make a U-turn${onto}`;
      if (!dir || dir === 'straight') return `Continue straight${onto}`;
      return `Turn ${dir}${onto}`;
  }
}

/** Arrow glyph for a step, for the list's icon column. */
export function stepArrow(step: OsrmStep) {
  const { type, modifier = '' } = step.maneuver;
  if (type === 'depart') return '●';
  if (type === 'arrive') return '⚑';
  if (type === 'roundabout' || type === 'rotary') return '↻';
  if (modifier === 'uturn') return '↶';
  if (modifier.includes('left')) return modifier.includes('slight') ? '↖' : '←';
  if (modifier.includes('right')) return modifier.includes('slight') ? '↗' : '→';
  return '↑';
}
