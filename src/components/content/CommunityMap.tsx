'use client';

import { useState } from 'react';
import { LiveMap } from '@/components/maps/LiveMap';
import { STYLE } from '@/lib/mapStyles';

interface Member {
  github: string;
  lat: number;
  lon: number;
}

/** Community members who chose to appear on the maplibre.org community map, as GitHub-avatar markers. */
export function CommunityMap({ members }: { members: Member[] }) {
  const [hover, setHover] = useState<string | null>(null);
  return (
    <div className="ml-cmap">
      <LiveMap
        className="ml-cmap__map"
        label={`Map of ${members.length} MapLibre community members`}
        style={STYLE.dark}
        camera={{ center: [10, 30], zoom: 1.4 }}
        globe
        sky="night"
        // black around the globe, as the section: no atmosphere haze
        transform={(st) => ({ ...st, sky: { ...st.sky, 'horizon-color': '#06070b', 'atmosphere-blend': 0 } })}
        onReady={(map, ml) => {
          const markers = members.map((mb) => {
            const a = document.createElement('a');
            a.href = `https://github.com/${encodeURIComponent(mb.github)}`;
            a.target = '_blank';
            a.rel = 'noopener';
            a.className = 'ml-cmap__marker';
            a.setAttribute('aria-label', `${mb.github} on GitHub`);
            const img = document.createElement('img');
            img.src = `https://github.com/${encodeURIComponent(mb.github)}.png?size=64`;
            img.alt = '';
            img.loading = 'lazy';
            a.appendChild(img);
            a.addEventListener('mouseenter', () => setHover(mb.github));
            a.addEventListener('mouseleave', () => setHover(null));
            // Keyboard users get the same caption as they tab through the markers.
            a.addEventListener('focus', () => setHover(mb.github));
            a.addEventListener('blur', () => setHover(null));
            return new ml.Marker({ element: a }).setLngLat([mb.lon, mb.lat]).addTo(map);
          });
          return () => markers.forEach((m) => m.remove());
        }}
      />
      <p className="ml-cmap__caption ml-small" aria-live="polite">
        {hover
          ? `@${hover}`
          : `${members.length} community members around the world · locations are self-reported on maplibre.org`}
      </p>
    </div>
  );
}
