/**
 * Photon (https://photon.komoot.io) is komoot's open geocoder for OpenStreetMap data. Unlike
 * Nominatim's public server it is built for search-as-you-type, biases results to a point, and
 * reverse-geocodes. These helpers turn its GeoJSON into what maplibre-gl-geocoder expects.
 * Data © OpenStreetMap contributors.
 */
const PHOTON = 'https://photon.komoot.io';

export interface PhotonProps {
  name?: string;
  housenumber?: string;
  street?: string;
  postcode?: string;
  district?: string;
  locality?: string;
  city?: string;
  county?: string;
  state?: string;
  country?: string;
  osm_key?: string;
  osm_value?: string;
  type?: string;
  /** [minLon, maxLat, maxLon, minLat] */
  extent?: [number, number, number, number];
}
export interface PhotonFeature {
  type: 'Feature';
  geometry: { type: 'Point'; coordinates: [number, number] };
  properties: PhotonProps;
}

/** Search URL; `near` biases results towards the map's view. */
export function searchUrl(
  q: string,
  { limit = 6, near, lang = 'en' }: { limit?: number; near?: [number, number]; lang?: string } = {},
) {
  const p = new URLSearchParams({ q, limit: String(limit), lang });
  if (near) {
    p.set('lon', near[0].toFixed(4));
    p.set('lat', near[1].toFixed(4));
  }
  return `${PHOTON}/api/?${p}`;
}

/** Reverse URL: the nearest address or place to a point. */
export function reverseUrl([lon, lat]: [number, number], lang = 'en') {
  return `${PHOTON}/reverse?lon=${lon.toFixed(5)}&lat=${lat.toFixed(5)}&lang=${lang}`;
}

/** "12 Rue de Rivoli" for addresses, otherwise the place's name. */
export function title(p: PhotonProps) {
  const street = [p.housenumber, p.street].filter(Boolean).join(' ');
  return p.name || street || p.city || p.state || p.country || 'Unnamed place';
}

/** The rest of the address, from the street up, without repeating the title. */
export function subtitle(p: PhotonProps) {
  const t = title(p);
  const street = [p.housenumber, p.street].filter(Boolean).join(' ');
  const parts = [street !== t ? street : '', p.district || p.locality, p.city, p.state, p.country].filter(
    (x, i, a): x is string => !!x && x !== t && a.indexOf(x) === i,
  );
  return parts.join(', ');
}

/** What kind of place, for display: "Museum", "City", "Address"… */
export function kind(p: PhotonProps) {
  if (p.housenumber) return 'Address';
  const v = (p.osm_value || p.type || '').replace(/_/g, ' ');
  return v ? v[0].toUpperCase() + v.slice(1) : 'Place';
}

/** A Photon feature as the geocoder plugin's "Carmen" feature (name, centre, bbox for flyTo). */
export function toCarmen(f: PhotonFeature) {
  const p = f.properties;
  const e = p.extent;
  return {
    ...f,
    id: `${p.osm_key}-${f.geometry.coordinates.join(',')}`,
    text: title(p),
    place_name: [title(p), subtitle(p)].filter(Boolean).join(', '),
    place_type: [kind(p).toLowerCase()],
    center: f.geometry.coordinates,
    // Photon's extent is [west, north, east, south]; the plugin wants [west, south, east, north].
    ...(e ? { bbox: [e[0], e[3], e[2], e[1]] as [number, number, number, number] } : {}),
  };
}
