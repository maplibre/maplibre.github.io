/** NASA GIBS imagery for the globe (Web Mercator, CORS-enabled): Blue Marble by day, Black Marble at night. */
export const BLUE_MARBLE =
  'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/BlueMarble_NextGeneration/default/GoogleMapsCompatible_Level8/{z}/{y}/{x}.jpeg';
export const BLACK_MARBLE =
  'https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_Black_Marble/default/2016-01-01/GoogleMapsCompatible_Level8/{z}/{y}/{x}.png';

export const gibsUrl = (tpl: string, z: number, x: number, y: number) =>
  tpl.replace('{z}', `${z}`).replace('{x}', `${x}`).replace('{y}', `${y}`);
