/*
 * Quickstart Studio code generators: one config, six targets, one module per target.
 * Every generated line maps to a public API of an official MapLibre SDK (see each module's notes).
 */
import { html, react } from './web';
import { reactNative } from './react-native';
import { ios } from './ios';
import { android } from './android';
import { flutter } from './flutter';
import { popup, unsupported } from './shared';
import type { StudioConfig, Target } from './types';

export * from './types';
export { citiesGeoJSON, dataPaint } from './shared';

export function generate(target: Target, c: StudioConfig): string {
  switch (target) {
    case 'html':
      return html(c);
    case 'react':
      return react(c);
    case 'react-native':
      return reactNative(c);
    case 'ios':
      return ios(c);
    case 'android':
      return android(c);
    case 'flutter':
      return flutter(c);
  }
}

/** Options set in the Studio that the target's SDK doesn't offer — shown next to its code. */
export function omitted(target: Target, c: StudioConfig): string[] {
  if (target === 'html' || target === 'react') return [];
  const m = c.marker;
  const pp = c.popup;
  const style = m.on
    ? [
        ...(m.scale !== 1 ? ['Marker size'] : []),
        ...(m.rotation ? ['Marker rotation'] : []),
        ...(m.opacity < 1 ? ['Marker opacity'] : []),
      ]
    : [];
  const popupOpts =
    m.on && popup(c)
      ? [
          ...(!pp.closeButton ? ['Popup close button'] : []),
          ...(!pp.closeOnClick ? ['Popup close on click'] : []),
          ...(pp.maxWidth !== 240 ? ['Popup max width'] : []),
          ...(pp.anchor !== 'auto' ? ['Popup anchor'] : []),
        ]
      : [];
  const common = [...(m.on && m.alignMap ? ['Align marker with map'] : [])];
  const drag = m.on && m.draggable ? ['Draggable marker'] : [];
  const dblTap = c.interactive && c.gestures.zoom && !c.gestures.doubleClickZoom ? ['Double-tap toggle'] : [];
  const extra: Record<Exclude<Target, 'html' | 'react'>, string[]> = {
    'react-native': [
      ...popupOpts,
      ...(m.on && popup(c) ? ['Tap-to-open popup (shown as a label)'] : []),
      ...(c.controls.scale.on && c.scale.unit !== 'metric' ? ['Scale unit'] : []),
      ...drag,
    ],
    ios: [
      ...(m.on ? ['Marker colour'] : []),
      ...style,
      ...popupOpts,
      ...(c.controls.scale.on && c.scale.unit === 'nautical' ? ['Nautical scale'] : []),
      ...dblTap,
      ...drag,
    ],
    android: [
      ...(c.controls.scale.on ? ['Scale bar (plugin)'] : []),
      ...(m.on ? ['Marker colour'] : []),
      ...style,
      ...popupOpts,
      ...drag,
    ],
    flutter: [
      ...(m.on && popup(c) ? ['Marker popup'] : []),
      ...(m.on && m.rotation ? ['Marker rotation'] : []),
      ...(c.controls.scale.on ? ['Scale bar (Flutter web only)'] : []),
      ...dblTap,
    ],
  };
  return unsupported(c, [...extra[target], ...common]);
}

/** Options the Studio could express on this platform's SDK but doesn't generate code for (yet). */
export function notGenerated(target: Target, c: StudioConfig): string[] {
  if (target === 'html' || target === 'react') return [];
  return [...(c.flyIn ? ['Fly-in animation'] : []), ...(c.logClicks ? ['Click logging'] : [])];
}
