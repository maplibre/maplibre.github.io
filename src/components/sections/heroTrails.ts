import type { LngLat } from '@/lib/trail';

/**
 * Camera trails for the tour stops: a line drawn as the camera follows it (draped on the terrain,
 * occluded by 3D buildings), then a closing move. Lines are approximate, for illustration.
 */
export interface Trail {
  path: LngLat[];
  color: string;
  /**
   * Where the flight lands, if different from the follow camera: e.g. a normal oblique view that
   * eases into a bird's-eye follow over the first part of the trail.
   */
  enter?: { zoom: number; pitch: number };
  /** Follow camera: zoom, pitch, and the angle off the direction of travel (so depth reads in 3D). */
  zoom: number;
  pitch: number;
  offset: number;
  /**
   * The camera rides a smoothed copy of the path (a moving average over this many metres), so a
   * jagged line — a ridge, a coastline — doesn't make the view sway. The drawn line stays exact.
   */
  smooth?: number;
  /**
   * A still camera: frame the whole trail from here and let the line draw itself (no follow). The
   * finale then orbits the end point.
   */
  view?: { center: LngLat; zoom: number; pitch: number; bearing: number };
  /**
   * Ground height (m, from the elevation tiles) where the trail starts. On terrain the flight glides
   * the camera's focus up to it, so landing doesn't snap from sea level onto the mountainside.
   */
  ground?: number;
  ms: number;
  /**
   * After the follow, one continuous move: settle on `center` (default: the trail's end) while
   * circling it by `degrees` and easing zoom and pitch — speeds up, then slows to a stop.
   */
  finale: { center?: LngLat; zoom: number; pitch: number; degrees: number; ms: number };
  /** Optionally pull back to a wide view at the very end. */
  end?: { center: LngLat; zoom: number; pitch: number; turn: number };
}
export const TRAILS: Record<string, Trail> = {
  // The Lion ridge, along the Swiss–Italian border — the black boundary line on the map — from
  // below Pic Tyndall to the Matterhorn summit. Geometry taken from the same OpenFreeMap tiles
  // (OpenStreetMap boundary, admin level 2), simplified to ~6 m, so the red line sits on the black one.
  alps: {
    path: [
      [7.6333, 45.97048],
      [7.63614, 45.97024],
      [7.63723, 45.97003],
      [7.63837, 45.97016],
      [7.63839, 45.97023],
      [7.63954, 45.97011],
      [7.63976, 45.97024],
      [7.64018, 45.97029],
      [7.64045, 45.97048],
      [7.64184, 45.97081],
      [7.64206, 45.97079],
      [7.64337, 45.97119],
      [7.64369, 45.9713],
      [7.64378, 45.97152],
      [7.64411, 45.97167],
      [7.64486, 45.97167],
      [7.64574, 45.97243],
      [7.64614, 45.97264],
      [7.64798, 45.97313],
      [7.64849, 45.97362],
      [7.64865, 45.97356],
      [7.64894, 45.9738],
      [7.64916, 45.97382],
      [7.64954, 45.97403],
      [7.65076, 45.97424],
      [7.65124, 45.97419],
      [7.6516, 45.97427],
      [7.65211, 45.97412],
      [7.65267, 45.97412],
      [7.6537, 45.97428],
      [7.65425, 45.97468],
      [7.65469, 45.97533],
      [7.65491, 45.97544],
      [7.65501, 45.97582],
      [7.65572, 45.97611],
      [7.65588, 45.97607],
      [7.65609, 45.97623],
      [7.65654, 45.97629],
      // The top as the terrain renders it (the DEM's highest point, 4354 m, on the border line).
      [7.657, 45.9766],
    ],
    color: '#e5484d',
    zoom: 13.7,
    pitch: 66,
    offset: 0,
    // Still camera looking up the ridge (facing the screen) while the line climbs to the top.
    view: { center: [7.6478, 45.9731], zoom: 13.4, pitch: 63, bearing: 66 },
    ground: 3731, // under the view’s centre
    ms: 7000, // a brisk climb to the top
    // Flag up, then one slow full circle around the summit.
    finale: { zoom: 14.3, pitch: 62, degrees: 360, ms: 16000 },
  },
  // Drone run up West Street, from Battery Place to One World Trade Center, on the actual road
  // (an OSRM driving route over OpenStreetMap, computed once and stored here — no request at runtime).
  nyc: {
    path: [
      [-74.01641, 40.70488],
      [-74.01641, 40.70492],
      [-74.01641, 40.70495],
      [-74.01643, 40.705],
      [-74.01646, 40.70507],
      [-74.01646, 40.70511],
      [-74.01643, 40.70522],
      [-74.01615, 40.70595],
      [-74.01609, 40.70612],
      [-74.01604, 40.70629],
      [-74.01598, 40.7065],
      [-74.01594, 40.70667],
      [-74.01587, 40.70684],
      [-74.0158, 40.70699],
      [-74.01573, 40.70719],
      [-74.01569, 40.70731],
      [-74.01561, 40.70747],
      [-74.01555, 40.70761],
      [-74.01548, 40.70778],
      [-74.01544, 40.70786],
      [-74.01536, 40.70806],
      [-74.0152, 40.70849],
      [-74.01507, 40.70883],
      [-74.01498, 40.70909],
      [-74.01495, 40.70924],
      [-74.01488, 40.70944],
      [-74.01483, 40.70961],
      [-74.01478, 40.70973],
      [-74.0147, 40.70992],
      [-74.01463, 40.71015],
      [-74.01456, 40.71042],
      [-74.01447, 40.71077],
      [-74.0144, 40.71101],
      [-74.01433, 40.71129],
      [-74.01429, 40.71151],
      [-74.01423, 40.71185],
      [-74.01416, 40.71218],
      [-74.01405, 40.71265],
      [-74.01399, 40.71289],
    ],
    color: '#38bdf8',
    // Lands on a normal oblique view, eases into a bird's-eye follow up the street while the
    // route draws…
    enter: { zoom: 15.8, pitch: 62 },
    zoom: 16.2,
    pitch: 0,
    offset: 0,
    ms: 14000,
    // …then tilts back up to a side profile of the 3D city, circling One World Trade Center.
    finale: { center: [-74.0134, 40.7127], zoom: 16, pitch: 70, degrees: 150, ms: 10000 },
  },
};
