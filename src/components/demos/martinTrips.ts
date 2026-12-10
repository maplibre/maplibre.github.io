import type { LayerSpecification } from 'maplibre-gl';

/**
 * Martin's own live demo data (martin.maplibre.org): 2017 New York City taxi trips, about 114
 * million records in a 13 GB database. A PostGIS function filters them by date range and hour and
 * sums or averages them by area; Martin turns its output into vector tiles on request, with the
 * filters passed as URL parameters. Layer paints are the demo's own.
 */
export const MARTIN_DEMO_URL = 'https://martin.maplibre.org/';
export const TRIPS_SOURCE = 'martin-trips';

/** The 2017 date range and hour the demo opens with. */
export const TRIPS_DEFAULT = { from: '2017-01-01', to: '2017-05-04', hour: 9 };

/** TileJSON for the trips function with these filters (dates as month.day.2017, as the demo sends them). */
export function tripsTileJSON({ from, to, hour }: { from: string; to: string; hour: number }) {
  const md = (iso: string) => {
    const [, m, d] = iso.split('-').map(Number);
    return `${m}.${d}.2017`;
  };
  return `https://martin.maplibre.org/tiles/get_trips?${encodeURI(`date_from=${md(from)}&date_to=${md(to)}&hour=${hour}`)}`;
}

export type TripsMeasure = 'trips' | 'trips_price' | 'trips_duration';

export const TRIPS_MEASURES: { id: TripsMeasure; title: string; description: string; ramp: string[] }[] = [
  {
    id: 'trips',
    title: 'Number of trips',
    description: 'Conducted from an area',
    ramp: ['#fdd8ec', '#fb8feb', '#db44fb', '#7c02f2', '#3a00c2'],
  },
  {
    id: 'trips_price',
    title: 'Price',
    description: 'Average prices of the trips from an area',
    ramp: ['#d6ffe9', '#07e2e3', '#00a4ff', '#0062ff', '#5314ff'],
  },
  {
    id: 'trips_duration',
    title: 'Travel time',
    description: 'Average travel times from an area',
    ramp: ['#29d4ff', '#4b8dfb', '#6d46f8', '#7e23f6', '#8f00f5'],
  },
];

const base = { type: 'fill-extrusion', source: TRIPS_SOURCE, 'source-layer': 'trips' } as const;

export const TRIPS_LAYERS: Record<TripsMeasure, LayerSpecification> = {
  trips: {
    ...base,
    id: 'martin-trips',
    paint: {
      'fill-extrusion-height': [
        'interpolate',
        ['linear'],
        ['get', 'trips'],
        3,
        50,
        6,
        90,
        15,
        150,
        45,
        250,
        100,
        300,
        200,
        500,
        375,
        600,
        500,
        700,
        1200,
        800,
        2500,
        900,
        4000,
        1100,
        8000,
        1400,
        12000,
        1700,
        20000,
        2200,
        50000,
        2700,
        250000,
        4000,
        500000,
        5500,
        1000000,
        7000,
        2000000,
        8500,
        3000000,
        10000,
      ],
      'fill-extrusion-color': [
        'interpolate',
        ['linear'],
        ['get', 'trips'],
        3,
        '#fdd8ec',
        15,
        '#fcc0e7',
        80,
        '#fba8e7',
        200,
        '#fb8feb',
        500,
        '#fb76f6',
        2500,
        '#f05dfb',
        8000,
        '#db44fb',
        12000,
        '#c12bfb',
        20000,
        '#a211fc',
        50000,
        '#7c02f2',
        500000,
        '#5901da',
        1000000,
        '#3a00c2',
      ],
      'fill-extrusion-opacity': 0.8,
    },
  },
  trips_price: {
    ...base,
    id: 'martin-trips-price',
    paint: {
      'fill-extrusion-height': [
        'interpolate',
        ['linear'],
        ['get', 'trips_price'],
        7,
        20,
        12,
        300,
        15,
        600,
        20,
        900,
        28,
        1300,
        35,
        1800,
        37,
        2300,
        45,
        2800,
        60,
        3300,
        80,
        4000,
      ],
      'fill-extrusion-color': [
        'interpolate',
        ['linear'],
        ['get', 'trips_price'],
        10,
        '#d6ffe9',
        12,
        '#95f1de',
        19,
        '#07e2e3',
        28,
        '#00d0f5',
        35,
        '#00bcff',
        37,
        '#00a4ff',
        45,
        '#0088ff',
        60,
        '#0062ff',
        80,
        '#5314ff',
      ],
      'fill-extrusion-opacity': 0.8,
    },
  },
  trips_duration: {
    ...base,
    id: 'martin-trips-duration',
    paint: {
      'fill-extrusion-height': [
        'interpolate',
        ['linear'],
        ['get', 'trips_duration'],
        5,
        20,
        8,
        150,
        11,
        300,
        14,
        500,
        17,
        800,
        23,
        1200,
        42,
        1500,
      ],
      'fill-extrusion-color': [
        'interpolate',
        ['linear'],
        ['get', 'trips_duration'],
        5,
        '#29d4ff',
        8,
        '#3ab0fd',
        11,
        '#4b8dfb',
        14,
        '#5c6afa',
        17,
        '#6d46f8',
        23,
        '#7e23f6',
        42,
        '#8f00f5',
      ],
      'fill-extrusion-opacity': 0.8,
    },
  },
} as Record<TripsMeasure, LayerSpecification>;
