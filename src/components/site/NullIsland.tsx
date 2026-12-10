'use client';

import { useEffect, useRef, useState } from 'react';
import { useMapLibre, useReducedMotion } from '@/lib/hooks';
import { STYLE } from '@/lib/mapStyles';
import { MapFrame } from '@/components/maps/MapFrame';
import '@/styles/not-found.css';

/** 0° N, 0° E: where features with missing coordinates end up, and apparently this page too. */
const NULL_ISLAND: [number, number] = [0, 0];

/** Real places to escape to, each with a camera that shows it off. */
const ESCAPES: { name: string; center: [number, number]; zoom: number; pitch: number; bearing: number }[] = [
  { name: 'the Matterhorn', center: [7.6586, 45.9763], zoom: 12.6, pitch: 70, bearing: -40 },
  { name: 'Lower Manhattan', center: [-74.0122, 40.7063], zoom: 15.4, pitch: 60, bearing: 25 },
  { name: 'Shinjuku', center: [139.6996, 35.6904], zoom: 15, pitch: 58, bearing: -20 },
  { name: 'Cape Town', center: [18.4241, -33.9249], zoom: 12.4, pitch: 55, bearing: 140 },
  { name: 'Reykjavík', center: [-21.9426, 64.1466], zoom: 13, pitch: 50, bearing: -15 },
  { name: 'Rio de Janeiro', center: [-43.2096, -22.9519], zoom: 12.8, pitch: 60, bearing: 160 },
];

/** The 404 map: a globe that flies to Null Island and drops a "You are here" pin. */
export function NullIsland() {
  const container = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [where, setWhere] = useState<string | null>(null);
  const next = useRef(Math.floor(Math.random() * ESCAPES.length));

  const { map, ml, status, load } = useMapLibre(container, (lib, el) => {
    return new lib.Map({
      container: el,
      style: STYLE.dark,
      center: [-30, 20],
      zoom: 1.2,
      maxZoom: 17,
      attributionControl: { compact: true },
      cooperativeGestures: true,
    });
  });

  // Arrive at Null Island and plant the pin.
  useEffect(() => {
    if (!map || !ml) return;
    map.setProjection({ type: 'globe' });
    // The standard MapLibre marker and popup, in the site's dark colours (see not-found.css).
    // No offset: attached with setPopup, GL JS opens it above the pin using the marker's height.
    const popup = new ml.Popup({
      closeButton: false,
      closeOnClick: false,
      maxWidth: '260px',
      className: 'ml-nullisland__popup',
    }).setHTML(
      '<strong>Null Island · 0° N, 0° E</strong>' +
        '<p>The point where the equator meets the prime meridian, in the Gulf of Guinea. There is no island: ' +
        'map data with missing coordinates defaults to 0, 0 and piles up here. So did this page.</p>',
    );
    const marker = new ml.Marker({ color: '#000000' }).setLngLat(NULL_ISLAND).setPopup(popup);
    const land = () => {
      marker.addTo(map);
      marker.togglePopup();
    };
    if (reduced) {
      map.jumpTo({ center: NULL_ISLAND, zoom: 5, padding: { top: 140 } });
      land();
    } else {
      const t = window.setTimeout(() => {
        // Offset down: the pin sits below centre so the popup above it fits in the frame
        map.flyTo({ center: NULL_ISLAND, zoom: 5, offset: [0, 70], duration: 5200, curve: 1.6, essential: false });
        map.once('moveend', land);
      }, 600);
      return () => {
        window.clearTimeout(t);
        marker.remove();
      };
    }
    return () => void marker.remove();
  }, [map, ml, reduced]);

  const escape = () => {
    if (!map) return;
    const place = ESCAPES[next.current % ESCAPES.length];
    next.current += 1;
    setWhere(place.name);
    const { name: _name, ...camera } = place;
    if (reduced) map.jumpTo(camera);
    else map.flyTo({ ...camera, duration: 6000, curve: 1.5, essential: false });
  };

  return (
    <div className="ml-nullisland">
      <MapFrame
        ref={container}
        status={status}
        load={load}
        label="A globe showing Null Island, at 0° N, 0° E"
        className="ml-nullisland__map"
      />
      <div className="ml-nullisland__bar">
        <button type="button" className="ml-btn ml-btn--glass ml-btn--sm" onClick={escape} disabled={!map}>
          Fly somewhere else
        </button>
        <span className="ml-small" aria-live="polite">
          {where
            ? `Now over ${where}, drawn live with MapLibre GL JS.`
            : 'Drawn live with MapLibre GL JS, using its standard marker and popup.'}
        </span>
      </div>
    </div>
  );
}
