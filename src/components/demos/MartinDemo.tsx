'use client';

import { useEffect, useRef, useState } from 'react';
import type { StyleSpecification } from 'maplibre-gl';
import type { MLMap } from '@/lib/maplibre';
import { STYLE } from '@/lib/mapStyles';
import { LiveMap } from '@/components/maps/LiveMap';
import { SmartLink } from '@/components/ui';
import {
  MARTIN_DEMO_URL,
  TRIPS_DEFAULT,
  TRIPS_LAYERS,
  TRIPS_MEASURES,
  TRIPS_SOURCE,
  tripsTileJSON,
  type TripsMeasure,
} from './martinTrips';

/**
 * Martin's live demo, playable on the page: pick what to show (trips, price, travel time), a 2017
 * date range and an hour. Each change sends new parameters to the database function behind
 * martin.maplibre.org, and Martin serves freshly built tiles for them.
 */
export function MartinDemo() {
  const [measure, setMeasure] = useState<TripsMeasure>('trips');
  const [from, setFrom] = useState(TRIPS_DEFAULT.from);
  const [to, setTo] = useState(TRIPS_DEFAULT.to);
  const [hour, setHour] = useState(TRIPS_DEFAULT.hour);
  const map = useRef<MLMap | null>(null);
  const [ready, setReady] = useState(false);

  // Only the chosen measure is drawn
  useEffect(() => {
    const m = map.current;
    if (!m || !ready) return;
    for (const [id, layer] of Object.entries(TRIPS_LAYERS))
      if (m.getLayer(layer.id)) m.setLayoutProperty(layer.id, 'visibility', id === measure ? 'visible' : 'none');
  }, [measure, ready]);

  // New filters: point the source at the function with the new parameters (debounced while dragging)
  useEffect(() => {
    const m = map.current;
    if (!m || !ready) return;
    const t = window.setTimeout(() => {
      const src = m.getSource(TRIPS_SOURCE) as { setUrl?: (u: string) => void } | undefined;
      src?.setUrl?.(tripsTileJSON({ from, to: to < from ? from : to, hour }));
    }, 300);
    return () => window.clearTimeout(t);
  }, [from, to, hour, ready]);

  const current = TRIPS_MEASURES.find((x) => x.id === measure)!;
  const addTrips = (s: StyleSpecification): StyleSpecification => {
    const at = s.layers.findIndex((l) => l.type === 'symbol');
    const layers = [...s.layers];
    const ours = TRIPS_MEASURES.map(
      ({ id }) =>
        ({ ...TRIPS_LAYERS[id], layout: { visibility: id === 'trips' ? 'visible' : 'none' } }) as (typeof layers)[number],
    );
    layers.splice(at < 0 ? layers.length : at, 0, ...ours);
    return { ...s, sources: { ...s.sources, [TRIPS_SOURCE]: { type: 'vector', url: tripsTileJSON(TRIPS_DEFAULT) } }, layers };
  };

  return (
    <div className="ml-mdemo">
      <form className="ml-mdemo__panel" onSubmit={(e) => e.preventDefault()} aria-label="Demo filters">
        <fieldset className="ml-mdemo__measures">
          <legend className="ml-mdemo__label">Show</legend>
          {TRIPS_MEASURES.map((x) => (
            <label key={x.id} className="ml-mdemo__measure" data-on={x.id === measure || undefined}>
              <input
                type="radio"
                name="martin-measure"
                value={x.id}
                checked={x.id === measure}
                onChange={() => setMeasure(x.id)}
              />
              <span className="ml-mdemo__mtitle">{x.title}</span>
              <span className="ml-mdemo__mdesc">{x.description}</span>
              {x.id === measure && (
                <span
                  className="ml-mdemo__ramp"
                  style={{ background: `linear-gradient(90deg, ${x.ramp.join(', ')})` }}
                  aria-hidden
                />
              )}
            </label>
          ))}
        </fieldset>
        <div className="ml-mdemo__dates">
          <label>
            <span className="ml-mdemo__label">From</span>
            <input
              type="date"
              min="2017-01-01"
              max="2017-12-31"
              value={from}
              onChange={(e) => e.target.value && setFrom(e.target.value)}
            />
          </label>
          <label>
            <span className="ml-mdemo__label">To</span>
            <input type="date" min={from} max="2017-12-31" value={to} onChange={(e) => e.target.value && setTo(e.target.value)} />
          </label>
        </div>
        <label className="ml-mdemo__hour">
          <span className="ml-mdemo__label">Hour of day</span>
          <input type="range" min={0} max={23} step={1} value={hour} onChange={(e) => setHour(Number(e.target.value))} />
          <output>{String(hour).padStart(2, '0')}:00</output>
        </label>
        <p className="ml-mdemo__note">
          Each change sends new parameters to a PostGIS function; Martin builds the tiles for them on request.{' '}
          <SmartLink href={MARTIN_DEMO_URL}>Full demo ↗</SmartLink>
        </p>
      </form>
      <LiveMap
        className="ml-mdemo__map"
        label={`Live map of New York City taxi trips in 2017: ${current.title.toLowerCase()} by area, ${from} to ${to}, ${hour}:00`}
        camera={{ center: [-73.96, 40.73], zoom: 10.4, pitch: 50, bearing: -15 }}
        style={STYLE.positron}
        interactive
        transform={addTrips}
        onReady={(m) => {
          map.current = m;
          setReady(true);
          return () => {
            map.current = null;
            setReady(false);
          };
        }}
      />
    </div>
  );
}
