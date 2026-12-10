import { example } from './links';

/**
 * "Popular tasks" on the Developers overview: the things people build first, each linking to the
 * official GL JS example that shows it. Every slug was checked against the live examples index.
 */
export const devTasks = [
  { icon: 'pin', title: 'Add a marker', body: 'Drop a pin anywhere on the map.', href: example('add-a-default-marker') },
  { icon: 'paper', title: 'Show a popup', body: 'Open details when someone clicks.', href: example('display-a-popup-on-click') },
  {
    icon: 'data',
    title: 'Cluster points',
    body: 'Group thousands of GeoJSON points.',
    href: example('create-and-style-clusters'),
  },
  {
    icon: 'expression',
    title: 'Make a heatmap',
    body: 'Show density with a heatmap layer.',
    href: example('create-a-heatmap-layer'),
  },
  { icon: 'terrain', title: 'Add 3D terrain', body: 'Hills and mountains from elevation tiles.', href: example('3d-terrain') },
  {
    icon: 'layers',
    title: 'Extrude 3D buildings',
    body: 'Buildings rise from their height data.',
    href: example('display-buildings-in-3d'),
  },
  {
    icon: 'globe',
    title: 'Show a globe',
    body: 'A globe with an atmosphere at low zoom.',
    href: example('display-a-globe-with-an-atmosphere'),
  },
  {
    icon: 'archive',
    title: 'Serve PMTiles',
    body: 'One file of tiles, no tile server needed.',
    href: example('pmtiles-source-and-protocol'),
  },
] as const;
