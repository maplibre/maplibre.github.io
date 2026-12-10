import { describe, expect, it } from 'vitest';
import { kind, reverseUrl, searchUrl, subtitle, title, toCarmen, type PhotonFeature } from '@/components/demos/gallery/photon';

const louvre: PhotonFeature = {
  type: 'Feature',
  geometry: { type: 'Point', coordinates: [2.3376, 48.8606] },
  properties: {
    name: 'Musée du Louvre',
    street: 'Rue de Rivoli',
    city: 'Paris',
    state: 'Île-de-France',
    country: 'France',
    osm_key: 'tourism',
    osm_value: 'museum',
    extent: [2.33, 48.865, 2.34, 48.857],
  },
};
const address: PhotonFeature = {
  type: 'Feature',
  geometry: { type: 'Point', coordinates: [-123.07, 49.26] },
  properties: {
    housenumber: '1368',
    street: 'East 8th Avenue',
    city: 'Vancouver',
    state: 'British Columbia',
    country: 'Canada',
    osm_key: 'place',
    osm_value: 'house',
  },
};

describe('photon', () => {
  it('builds search URLs biased to the map', () => {
    const u = new URL(searchUrl('louvre', { near: [2.35, 48.85], limit: 5 }));
    expect(u.pathname).toBe('/api/');
    expect(u.searchParams.get('q')).toBe('louvre');
    expect(u.searchParams.get('lon')).toBe('2.3500');
    expect(u.searchParams.get('limit')).toBe('5');
    expect(reverseUrl([2.35, 48.85])).toContain('/reverse?lon=2.35000&lat=48.85000');
  });
  it('reads places and addresses well', () => {
    expect(title(louvre.properties)).toBe('Musée du Louvre');
    expect(subtitle(louvre.properties)).toBe('Rue de Rivoli, Paris, Île-de-France, France');
    expect(kind(louvre.properties)).toBe('Museum');
    expect(title(address.properties)).toBe('1368 East 8th Avenue');
    expect(subtitle(address.properties)).toBe('Vancouver, British Columbia, Canada');
    expect(kind(address.properties)).toBe('Address');
  });
  it('converts to the plugin format with a south-west/north-east bbox', () => {
    const c = toCarmen(louvre);
    expect(c.text).toBe('Musée du Louvre');
    expect(c.place_name).toBe('Musée du Louvre, Rue de Rivoli, Paris, Île-de-France, France');
    expect(c.center).toEqual([2.3376, 48.8606]);
    expect(c.bbox).toEqual([2.33, 48.857, 2.34, 48.865]);
    expect(toCarmen(address).bbox).toBeUndefined();
  });
});
