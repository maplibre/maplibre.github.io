import type { ReactNode } from 'react';

/** The four modes every element is shown in on /design-guidelines/: default (solid) and glass, each light and dark. */
export const MODES = [
  { id: 'default-light', label: 'Default light', theme: 'light', glass: false },
  { id: 'default-dark', label: 'Default dark', theme: 'dark', glass: false },
  { id: 'glass-light', label: 'Glass light', theme: 'light', glass: true },
  { id: 'glass-dark', label: 'Glass dark', theme: 'dark', glass: true },
] as const;

export type ModeId = (typeof MODES)[number]['id'];

/**
 * Renders the same sample once per mode. Default modes set the colour roles on a flat panel;
 * glass modes put the sample on a translucent surface over map imagery, as it would float on a map.
 * `render` gets the mode, for samples that change content by mode (a logo file, a marker colour).
 */
export function ModeGrid({
  children,
  render,
  rows,
  only,
  map,
  self,
}: {
  children?: ReactNode;
  render?: (mode: ModeId) => ReactNode;
  /** One full-width row per mode, for wide components such as navigation bars and tab sets. */
  rows?: boolean;
  /** Limit to some modes (e.g. navigation is never blue). */
  only?: ModeId[];
  /** Show each mode on map imagery (light or dark by tone), for things that sit on maps. */
  map?: boolean;
  /**
   * The sample is a component with its own surface (a callout, a button, a menu…). In glass modes
   * it becomes glass itself, straight over the map, with no panel behind it.
   */
  self?: boolean;
}) {
  return (
    <div className="ml-modes" data-rows={rows || undefined} data-map={map || undefined} data-self={self || undefined}>
      {MODES.filter((m) => !only || only.includes(m.id)).map((m) => (
        <figure key={m.id} className="ml-modes__panel" data-mode={m.id}>
          <div className="ml-modes__stage" data-theme={m.theme} data-surface={m.glass ? m.id : undefined}>
            {render ? render(m.id) : children}
          </div>
          <figcaption>{m.label}</figcaption>
        </figure>
      ))}
    </div>
  );
}
