'use client';

import { useEffect, useRef, useState } from 'react';
import { useMapLibre } from '@/lib/hooks';
import { STYLE } from '@/lib/mapStyles';
import { MapFrame } from '@/components/maps/MapFrame';
import { MODES, type ModeId } from './ModeGrid';
import { LiveMenu, type MenuOption } from './LiveMenu';

const STYLE_OF: Record<MenuOption, string> = { Liberty: STYLE.liberty, Positron: STYLE.positron, Dark: STYLE.dark };

/**
 * The dropdown menu, live: a base-map menu floating on a real map. Choosing a style restyles the
 * map; the mode picker shows the menu on each surface.
 */
export function LiveMenuMap() {
  const container = useRef<HTMLDivElement>(null);
  const [mode, setMode] = useState<ModeId>('default-light');
  const [style, setStyle] = useState<MenuOption>('Positron');
  const tone = mode.endsWith('dark') ? 'dark' : 'light';

  const { map, status, load } = useMapLibre(
    container,
    (lib, el) =>
      new lib.Map({
        container: el,
        style: STYLE.positron,
        center: [-0.1276, 51.5072],
        zoom: 13,
        cooperativeGestures: true,
        attributionControl: { compact: true },
      }),
    true,
    { park: true },
  );

  useEffect(() => {
    map?.setStyle(STYLE_OF[style]);
  }, [map, style]);

  // A dark mode suggests the dark map, a light one a light map; the visitor can still pick any style
  useEffect(() => {
    setStyle((s) => (tone === 'dark' ? 'Dark' : s === 'Dark' ? 'Positron' : s));
  }, [tone]);

  return (
    <div className="ml-lmm">
      <div className="ml-segmented" role="group" aria-label="Surface">
        {MODES.map((m) => (
          <button key={m.id} type="button" aria-pressed={mode === m.id} onClick={() => setMode(m.id)}>
            {m.label}
          </button>
        ))}
      </div>
      <div className="ml-lmm__frame" data-theme={tone === 'dark' ? 'dark' : 'light'}>
        <MapFrame ref={container} status={status} load={load} label={`Live map, ${style} style`} className="ml-lmm__map" />
        <div className="ml-lmm__menu" data-surface={mode}>
          <LiveMenu mode={mode} value={style} onChange={(v) => setStyle(v as MenuOption)} defaultOpen={false} />
        </div>
      </div>
      <p className="ml-lmm__note">
        A live dropdown on a live map: open it with a click, Enter, Space or Arrow Down, choose a base map, close it with Escape.
      </p>
    </div>
  );
}
