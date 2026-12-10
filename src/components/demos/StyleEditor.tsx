'use client';

/**
 * The style-spec product page demo: an editable MapLibre style document beside a live map that redraws as the JSON
 * changes. The starting text is shown to visitors, so it is copy, not code to tidy.
 */
import { useEffect, useState } from 'react';
import type { StyleSpecification } from 'maplibre-gl';
import type { MLMap } from '@/lib/maplibre';
import { LiveMap } from '@/components/maps/LiveMap';
import { links } from '@/content/links';
import { ArrowLink } from '@/components/ui';

const INITIAL = `{
  "version": 8,
  "glyphs": "https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf",
  "sources": {
    "demotiles": {
      "type": "vector",
      "url": "https://demotiles.maplibre.org/tiles/tiles.json"
    }
  },
  "layers": [
    { "id": "ocean", "type": "background",
      "paint": { "background-color": "#0b1d33" } },
    { "id": "countries", "type": "fill",
      "source": "demotiles", "source-layer": "countries",
      "paint": {
        "fill-color": ["interpolate", ["linear"], ["zoom"],
          1, "#285daa", 5, "#82b4fe"],
        "fill-outline-color": "#0b1d33"
      } },
    { "id": "borders", "type": "line",
      "source": "demotiles", "source-layer": "countries",
      "paint": { "line-color": "#95befa", "line-width": 0.6 } },
    { "id": "labels", "type": "symbol",
      "source": "demotiles", "source-layer": "centroids",
      "layout": { "text-field": ["get", "NAME"],
        "text-font": ["Open Sans Semibold"], "text-size": 11 },
      "paint": { "text-color": "#ffffff",
        "text-halo-color": "#0b1d33", "text-halo-width": 1 } }
  ]
}`;

/** Edit a real MapLibre style document and watch the map re-render. */
export function StyleEditor() {
  const [text, setText] = useState(INITIAL);
  const [error, setError] = useState<string | null>(null);
  const [map, setMap] = useState<MLMap | null>(null);

  useEffect(() => {
    if (!map) return;
    const onError = (e: { error?: { message?: string } }) => {
      if (e.error?.message) setError(e.error.message);
    };
    map.on('error', onError);
    return () => {
      map.off('error', onError);
    };
  }, [map]);

  useEffect(() => {
    if (!map) return;
    const t = window.setTimeout(() => {
      try {
        const json = JSON.parse(text) as StyleSpecification;
        setError(null);
        map.setStyle(json, { diff: true });
      } catch (e) {
        setError(`JSON: ${(e as Error).message}`);
      }
    }, 350);
    return () => window.clearTimeout(t);
  }, [text, map]);

  return (
    <div className="ml-editor">
      <div className="ml-editor__pane">
        <div className="ml-code__bar">
          <span>style.json (editable)</span>
          <button type="button" className="ml-code__copy" onClick={() => setText(INITIAL)}>
            Reset
          </button>
        </div>
        <textarea
          className="ml-editor__text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          spellCheck={false}
          aria-label="MapLibre style JSON"
        />
        <p className={`ml-editor__status ${error ? 'ml-editor__status--err' : ''}`} role="status">
          {error ?? 'Valid style · rendered live'}
        </p>
      </div>
      <div className="ml-editor__preview">
        <LiveMap
          className="ml-editor__map"
          label="Map rendered from the edited style"
          style={JSON.parse(INITIAL) as StyleSpecification}
          camera={{ center: [10, 30], zoom: 1.6 }}
          onReady={(m) => {
            setMap(m);
            return () => setMap(null);
          }}
        />
        <ArrowLink href={links.maputnik}>Prefer a visual editor? Open Maputnik</ArrowLink>
      </div>
    </div>
  );
}
