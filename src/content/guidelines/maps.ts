import type { GuideSection } from './types';

/** Maps: the sections of this part of the guidelines. */
export const SECTIONS: GuideSection[] = [
  {
    id: 'maps',
    title: 'Map behaviour',
    summary:
      'Every map on the site is a real MapLibre GL JS map with open data, and it must behave well inside a scrolling page.',
    rules: [
      {
        level: 'must',
        text: 'Show attribution for map data and imagery (© OpenStreetMap contributors, © OpenMapTiles, NASA, etc.) on or next to the map.',
      },
      {
        level: 'must',
        text: 'Every map says what it shows: the frame has an aria-label (“Live map of Paris roads by class”), and anything a visitor must learn from the map is also in the text next to it, so the page works without the map.',
      },
      {
        level: 'must',
        text: 'Use cooperativeGestures (or interactive: false) for maps inside the page, so scrolling never gets trapped.',
      },
      { level: 'must', text: 'Under prefers-reduced-motion, jump the camera instead of flying, and stop orbits and drifts.' },
      {
        level: 'should',
        text: 'Load maps when they come near the viewport and park them when far away (useMapLibre with park), to free WebGL contexts.',
      },
      {
        level: 'should',
        text: 'Cap demos at maxZoom 18 (building level), and prefer the OpenFreeMap styles (Liberty, Positron, Dark) already in use.',
      },
      { level: 'avoid', text: 'Screenshots of maps where a live map fits, and maps that need an API key.' },
    ],
  },
  {
    id: 'map-markers',
    title: 'Map markers',
    summary:
      'A marker says “here”. Use MapLibre’s own maplibregl.Marker, in the colour of the mode, so it stands out from both the map and the chrome around it.',
    rules: [
      {
        level: 'must',
        text: 'Use maplibregl.Marker and maplibregl.Popup. Each mode has its own default marker colour (table below), so the marker stands out from both the base map and the chrome around it. Pale markers are only for dark maps: on the light styles (Positron, Liberty) they disappear. Popups, controls and marker labels use the surface of the mode (see Surfaces).',
      },
      {
        level: 'should',
        text: 'Draw routes as a 5–6 px line in the accent with a 2 px lighter casing. Mark the start with a hollow circle, the destination with the standard marker and waypoints with numbered dots, all in the accent: shape tells them apart, not colour.',
      },
      {
        level: 'avoid',
        text: 'Custom HTML markers where a standard marker works, white or pale markers on light maps, and more than one marker colour for the same kind of place.',
      },
    ],
    table: {
      title: 'Markers per mode',
      head: ['Mode', 'Base map', 'Marker', 'Centre dot', 'Controls and popup'],
      rows: [
        ['Default light', 'Positron or Liberty', 'Primary --ml-blue-500 #285DAA', 'White', 'default-light'],
        ['Default dark', 'Dark', 'Accent --ml-blue-300 #95BEFA', 'White', 'default-dark'],
        ['Glass light', 'Liberty (glass needs detail to blur)', 'Brand dark --ml-navy-900 #111725', 'White', 'glass-light'],
        ['Glass dark', 'Dark with hillshade', 'White --ml-white #FFFFFF', 'Brand dark', 'glass-dark'],
      ],
    },
  },
  {
    id: 'map-popups',
    title: 'Map popups',
    summary:
      'A popup names or explains one place. It belongs to a marker or a clicked feature, opens above it with a tip that points at it, and holds a title and a line or two.',
    rules: [
      {
        level: 'must',
        text: 'A popup that belongs to a marker is attached to it with marker.setPopup(popup) and opened with marker.togglePopup(), never placed on its own at the same point. Leave the popup’s offset unset: GL JS then opens it above the pin with its tip on the pin’s head, and moves both together. Every popup on a marker keeps its tip, glass ones included, drawn in the popup’s own surface colour.',
      },
      {
        level: 'must',
        text: 'A popup takes the surface of its mode: default light or default dark for anything people read, glass only for short labels of one or two lines. It is 10 × 14 px padding, --ml-radius-md, up to 260 px wide, elevation 2.',
      },
      {
        level: 'must',
        text: 'Content: a Semibold title in --ml-fg, then at most two short lines in --ml-fg-muted (--ml-text-caption). Links inside are underlined. Never put a form or more than one action in a popup.',
      },
      {
        level: 'should',
        text: 'Open on click, not on hover, and close on the map, on Escape and with the close button (closeButton) when the popup holds a link; a popup that opens on load has no close button and closes when the map is clicked.',
      },
    ],
  },
  {
    id: 'map-puck',
    title: 'Location puck',
    summary:
      'The location puck is where the visitor is: GeolocateControl’s dot, its accuracy circle and, when a plugin adds it, a heading. It must read on any map and never be mistaken for a marker.',
    rules: [
      {
        level: 'must',
        text: 'Location puck (GeolocateControl’s user-location dot): a 16 px dot in --ml-blue-500 on light maps and --ml-blue-300 on dark ones, inside a 3 px white ring with a soft shadow, so it reads on any map and never looks like a marker. Its accuracy circle is the dot’s colour at 14 % with a 1 px edge at 45 %.',
      },
      {
        level: 'must',
        text: 'A stale position (the last known one, while geolocation is lost) turns the dot --ml-gray-400 and keeps the ring. The pulse runs only while tracking and stops under reduced motion. Heading is optional (GL JS draws none): when a plugin or custom puck shows it, it is a 64° beam of light in the dot’s colour at 70 %, fading out from the dot, plus a small arrow on the white ring pointing the same way (the way the device faces), so the direction reads even where the beam is faint.',
      },
    ],
  },
  {
    id: 'map-controls',
    title: 'Map controls',
    summary:
      'Controls change the view: zoom, compass, geolocate, fullscreen, projection, terrain, layers, drawing and attribution. They use the site’s icons on the mode’s surface, and every state reads in greyscale.',
    rules: [
      {
        level: 'must',
        text: 'Map controls use the MapLibre control icons in public/icons/map, named ml-*.svg, one per state (zoom in and out; compass; geolocate in seven outlines (off, waiting, tracking, paused, error while tracking, error while paused, unavailable); fullscreen enter and exit; globe and Mercator; terrain off and on (outline and filled); layers; attribution): 24 px grid, 1.75 px stroke, round caps and joins, drawn in the control’s text colour at 18 px inside 32 px buttons for a mouse, 44 px on touch screens (pointer: coarse). 32 px is above the WCAG 2.2 minimum of 24 px and keeps controls small on desktop maps.',
      },
      {
        level: 'must',
        text: 'Control groups and the attribution button take a surface: default light or default dark by default (following the section), glass over imagery, its tone following the map style (glassFor); controls over a map whose style the visitor changes use glass-overlay; set it with data-map-surface on the map’s container. A control that is on (globe, terrain, tracking location) shows it by its icon (see the greyscale rule below).',
      },
      {
        level: 'must',
        text: 'Like fullscreen, an icon shows what a press does (globe to switch to the globe, Mercator to switch back). Terrain shows its state: an outline mountain when flat, a filled one when on. Control states are greyscale and need no fill or colour: the outline alone tells them apart. Geolocate has seven: the ring says whether the map follows you (outline: no, solid: yes), the centre what is known (empty, a dot for your position, ! for an error); waiting breaks the ring and unavailable is slashed. Unavailable and at-a-limit controls are at 35 % opacity; waiting pulses, except under reduced motion. The only fill is the active drawing tool, a mode you are in',
      },
      {
        level: 'must',
        text: 'Because states never use colour or a fill, they work unchanged on every surface and in every mode.',
      },
      {
        level: 'should',
        text: 'Drawing plugins (@mapbox/mapbox-gl-draw and MapLibre forks) use the same icons and states: ml-draw-line, ml-draw-polygon, ml-draw-point, ml-trash, ml-combine and ml-uncombine in public/icons/map; the active tool takes the on state.',
      },
      {
        level: 'must',
        text: 'Keep the attribution control visible (compact on small maps) and place navigation controls top right, with nothing else in that corner.',
      },
      {
        level: 'avoid',
        text: 'Controls on decorative maps, controls that do nothing on the current map (globe on a city map), and fills or colours to show a control’s state.',
      },
    ],
  },
  {
    id: 'data-viz',
    title: 'Data on maps',
    summary:
      'MapLibre shows data where it happens, so data visualisation on this site is drawn on the map: circles, heatmaps, filled areas and lines styled by data-driven expressions. Charts are a last resort. Pick the technique by the question the map answers (Techniques), then the colour theme by the kind of data (Colour themes).',
    rules: [
      {
        level: 'must',
        text: 'Show data as map layers styled with expressions (circle, heatmap, fill, fill-extrusion, line), on a quiet base map: Positron on light pages, Dark on dark pages.',
      },
      {
        level: 'must',
        text: 'Never show a technique with made-up data: when the data a technique needs is not available, choose another technique.',
      },
      {
        level: 'must',
        text: 'Pick the colour theme by what the data is, all from the palette: Monochrome (one hue from a pale tint to a deep shade: blue by default, or green, violet, amber, pink, grey) or Hue (multi-hue, amber → pink → violet → navy, steadily darker) for amounts; High contrast (greys to the brand dark) when the map must work in greyscale or print; Diverging (navy → grey → brown) for values above and below a midpoint; Categories for kinds. Never a rainbow (RGB spectrum): it has no readable order and fails colour-blind readers.',
      },
      {
        level: 'must',
        text: 'For magnitude use the blue ramp (blue-100 → blue-700) on light maps and the reverse on dark maps, so larger values always stand out from the base. Size circles by area, not radius.',
      },
      {
        level: 'must',
        text: 'For categories use, in this order: --ml-blue-500, --ml-green-500, --ml-amber-500, --ml-violet-500, --ml-pink-500; never more than five, and keep the same colour for the same category everywhere.',
      },
      {
        level: 'must',
        text: 'Every data map has a legend on a surface in the map’s tone (bottom left), with units, and a text summary of what it shows for screen readers.',
      },
      {
        level: 'should',
        text: 'Use a diverging blue → amber ramp only around a meaningful midpoint (zero, an average), and keep the midpoint neutral grey.',
      },
      {
        level: 'should',
        text: 'Fade data layers in over --ml-duration-slow when they load, and switch to heatmaps or clusters when points overlap.',
      },
      {
        level: 'avoid',
        text: 'Rainbow ramps, red–green pairs, more than one data layer competing for attention, and 3D extrusions that hide what is behind them.',
      },
    ],
    tables: [
      {
        title: 'Colour themes',
        head: ['Theme', 'For', 'Steps (low → high)', 'On dark maps'],
        rows: [
          [
            'Monochrome: Blue (default)',
            'Amounts',
            'blue tint → blue-500 → blue-500 with navy',
            'Reversed, so high values are light',
          ],
          [
            'Monochrome: Green, Violet, Amber, Pink, Grey',
            'Amounts, when blue is already used for something else',
            'The hue’s tint → its 500 → its deep shade',
            'Reversed',
          ],
          [
            'Hue (multi-hue)',
            'Amounts that need more steps to tell apart',
            'amber-300 → amber-500 → pink-500 → violet-500 → violet-700 → blue-500 → blue-700',
            'Reversed',
          ],
          [
            'High contrast',
            'Greyscale, print, or the strongest steps',
            'gray-200 → gray-400 → gray-500 → gray-600 → navy-700 → navy-900 → navy-950',
            'Reversed',
          ],
          [
            'Diverging',
            'Above and below a midpoint (zero, an average)',
            'blue-700 → blue-500 → blue-300 → gray-300 → amber-300 → amber-500 → amber-700',
            'Same order; the midpoint stays grey',
          ],
          [
            'Categories',
            'Kinds, not amounts',
            'blue-500, green-500, amber-500, violet-500, pink-500, gray-500, gray-400',
            'Same order',
          ],
          [
            'RGB spectrum (rainbow)',
            'Nothing: shown on the live map only as what not to use',
            'Red → orange → yellow → green → blue → violet',
            'Not used',
          ],
        ],
      },
      {
        title: 'Layer types',
        head: ['Data', 'Layer', 'Style'],
        rows: [
          ['Points with a value', 'circle', 'Radius by sqrt(value), blue ramp by value, 1 px white or navy outline'],
          [
            'Points to count',
            'circle + symbol (cluster: true)',
            'Clusters in three steps (< 50, 50–199, 200+): 14, 19 and 25 px, the ramp by step, a 2 px ring in the map’s background colour, the count in Noto Sans Bold 12 px; single points 4 px',
          ],
          ['Many overlapping points', 'heatmap → circle', 'Heatmap to zoom 9, then circles; blue ramp, transparent at 0'],
          ['Values per area', 'fill', 'Blue ramp in five classes, 1 px boundary at 40% opacity'],
          ['Height-like values', 'fill-extrusion', 'Height by value, the same ramp; pitch 45–60°'],
          [
            'Boundaries',
            'line by admin_level',
            'Countries 2.2 px solid in a dark ramp step, regions 1 px dashed in a mid step; never fill the whole area to show a border',
          ],
          ['Routes and flows', 'line', 'Width by volume (2–8 px), the accent or the category colour'],
        ],
      },
      {
        title: 'Techniques',
        head: ['Technique', 'Use it for', 'On the live map'],
        rows: [
          ['Pin / dot map', 'Few places where every one matters', 'Earthquakes, one dot each'],
          ['Proportional symbols', 'Comparing totals at places (size by area)', 'Earthquakes sized by magnitude'],
          ['Clusters', 'Thousands of points that must stay readable', 'Earthquakes grouped by count'],
          ['Routes and paths', 'Roads, rivers, transit, GPS tracks', 'The roads of Paris by class'],
          ['Choropleth', 'Rates and shares per area (normalised, never raw totals)', 'Buildings of Paris filled by height'],
          ['Boundary lines', 'Outlines over imagery or other data', 'Countries and regions of Europe'],
          ['Heatmap', 'Hotspots of dense points', 'Earthquake density'],
          ['Hexbins', 'Counts on an even grid, free of boundary bias', 'Earthquakes per hexagon, computed live'],
          ['3D extrusion', 'Two values at once: height and colour', 'Buildings of Paris by height'],
          ['Animated time series', 'Change over time, with a slider', 'The month day by day; still under reduced motion'],
        ],
      },
    ],
  },
  {
    id: 'map-loading',
    title: 'Map loading and errors',
    summary:
      'While a map loads, the MapLibre pin drops onto its base and sends out a ripple (MapLoader). If the map cannot load, the frame says why and offers a way on.',
    rules: [
      {
        level: 'must',
        text: 'Show MapLoader on the map frame (MapFrame does it) from the first paint until the style has loaded, then fade it out over --ml-duration-medium. Its label says what is happening (“Loading map”, “Loading style”, “Building 3D layers”).',
      },
      {
        level: 'must',
        text: 'Sizes: lg for a full map or hero, md for a map in a section, sm for work on a map that is already showing (a style switch, tiles). Tone follows the frame: dark on dark frames, light on light ones.',
      },
      {
        level: 'must',
        text: 'When the map fails, the frame shows “Interactive map unavailable” with the reason (WebGL 2 not available, or the map could not load) and a link to the GL JS examples, never a blank box.',
      },
      {
        level: 'should',
        text: 'Add progress (0–1) only when the share is known, such as layers built out of a known total. Under reduced motion the pin stands still and only the label shows the state.',
      },
      {
        level: 'avoid',
        text: 'Spinners or skeletons in place of the pin loader, loaders on maps that are already showing, and silent failures.',
      },
    ],
  },
];
