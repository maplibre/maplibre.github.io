import type { ReactNode } from 'react';
import { SmartLink } from '@/components/ui/SmartLink';
import { links } from './links';
import { makewith } from './makewith';

/**
 * Site-wide footnotes: content carries a small superscript number, the note itself
 * sits in small type at the bottom of the page, just above the footer. A page lists the keys it
 * uses (in order) on <FootnoteScope> and <Footnotes>; numbering follows that order.
 */
export const FOOTNOTES = {
  'hero-map': (
    <>
      The homepage globe and camera tour are a live MapLibre GL JS map, not a video. Map data ©{' '}
      <SmartLink href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</SmartLink> (ODbL), ©{' '}
      <SmartLink href="https://www.openmaptiles.org/">OpenMapTiles</SmartLink>; vector tiles by{' '}
      <SmartLink href="https://openfreemap.org">OpenFreeMap</SmartLink>; terrain from{' '}
      <SmartLink href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">Mapzen Terrain Tiles</SmartLink> on AWS
      Open Data; city lights derived from Natural Earth populated places. On the globe, the Sun is placed where it is at the
      moment you open the page. Globe imagery:{' '}
      <SmartLink href="https://earthobservatory.nasa.gov/features/BlueMarble">NASA Blue Marble</SmartLink> by day and{' '}
      <SmartLink href="https://earthobservatory.nasa.gov/features/NightLights">NASA Black Marble</SmartLink> city lights (2016) by
      night, via NASA GIBS. The day-and-night globe is inspired by and adapted from{' '}
      <SmartLink href="https://makewithmaplibre.com/globe/">“A realistic globe”</SmartLink> by Birk Skyum, Make with MapLibre (CC
      BY 4.0). Vehicles shown on the data-driven styling stop are simulated and do not represent live traffic.
    </>
  ),
  'github-live': (
    <>
      GitHub figures (stars, latest releases and contributors) are fetched live from the GitHub API in your browser. Until they
      arrive, or if the API is unavailable, the figures recorded when the site was built are shown.
    </>
  ),
  trusted: (
    <>
      Products listed in the <SmartLink href={`${links.makeWith}products/`}>Make with MapLibre directory</SmartLink> (
      {makewith.counts.products} listed), used under {makewith.license}. Logos are trademarks of their respective owners; showing
      them does not imply endorsement.
    </>
  ),
  'eco-demo': (
    <>
      The ecosystem walkthrough is a single live GL JS map. Its vector tiles come from OpenFreeMap rather than a Martin server,
      the tile grid is drawn for illustration, and the browser and phone frames are illustrations. The phone preview is still GL
      JS running in your browser.
    </>
  ),
  exploded: (
    <>
      “Inside a map” is a conceptual view of how a map is composed, not a diagram of MapLibre’s internal render pipeline. Layer
      textures are rendered live by MapLibre GL JS; buildings and terrain use real footprints and elevation.
    </>
  ),
  'gallery-imagery': (
    <>
      Demos run live in your browser. Terrain: <SmartLink href="https://mapterhorn.com/attribution">© Mapterhorn</SmartLink>.
      Satellite imagery: EOxCloudless <SmartLink href="https://cloudless.eox.at">cloudless.eox.at</SmartLink> by EOX IT Services
      GmbH (contains modified Copernicus Sentinel data 2016), licensed{' '}
      <SmartLink href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</SmartLink>. Earthquake data: USGS live feed.
    </>
  ),
  'platform-preview': (
    <>
      Device previews are rendered live in your browser with MapLibre GL JS. On devices, the MapLibre Native SDKs render the same
      MapLibre Style Specification.
    </>
  ),
  'studio-preview': (
    <>
      The Quickstart preview is MapLibre GL JS running in your browser, inside an illustrative device frame. Native SDKs place
      their own compass, logo and attribution, so ornaments look slightly different on a device. Generated code targets MapLibre
      GL JS 6, MapLibre Native for iOS and Android, @maplibre/maplibre-react-native 11 and maplibre_gl 0.28 for Flutter. Demo
      tiles and terrain from <SmartLink href="https://demotiles.maplibre.org">demotiles.maplibre.org</SmartLink> are for testing
      only; demo terrain is AW3D30 © JAXA. The Liberty, Positron, Bright and Dark styles are by{' '}
      <SmartLink href="https://openfreemap.org">OpenFreeMap</SmartLink> with data ©{' '}
      <SmartLink href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</SmartLink> and{' '}
      <SmartLink href="https://www.openmaptiles.org/">OpenMapTiles</SmartLink>.
    </>
  ),
  directory: (
    <>
      Directory data: {makewith.attribution}, licensed <SmartLink href={makewith.licenseUrl}>{makewith.license}</SmartLink>.
    </>
  ),
  'sponsor-tiers': (
    <>
      Minimum two-year commitment. All tiers include logo placement on the MapLibre website and GitHub README, and recognition in
      presentations. Employee counts include all employees of the company and its parent, sister and subsidiary companies,
      excluding third-party contractors.
    </>
  ),
  'sponsor-logos': <>Sponsor logos are trademarks of their respective owners.</>,
  'map-data': (
    <>
      Maps on this page are live MapLibre GL JS maps. Map data ©{' '}
      <SmartLink href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</SmartLink> (ODbL) and ©{' '}
      <SmartLink href="https://www.openmaptiles.org/">OpenMapTiles</SmartLink>; vector tiles and styles by{' '}
      <SmartLink href="https://openfreemap.org">OpenFreeMap</SmartLink>. Where shown, terrain is from{' '}
      <SmartLink href="https://github.com/tilezen/joerd/blob/master/docs/attribution.md">Mapzen Terrain Tiles</SmartLink> on AWS
      Open Data or <SmartLink href="https://mapterhorn.com/attribution">© Mapterhorn</SmartLink> (high-resolution relief); the
      Monaco lap follows the Circuit de Monaco as mapped in OpenStreetMap; satellite imagery is EOxCloudless{' '}
      <SmartLink href="https://cloudless.eox.at">cloudless.eox.at</SmartLink> by EOX IT Services GmbH (contains modified
      Copernicus Sentinel data 2016, <SmartLink href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</SmartLink>), and
      city lights are derived from Natural Earth populated places.
    </>
  ),
  'fiscal-host': (
    <>
      MapLibre’s funds are hosted by <SmartLink href="https://oscollective.org">Open Source Collective</SmartLink>, a 501(c)(6)
      nonprofit fiscal host. Income and expenses are public on <SmartLink href={links.openCollective}>Open Collective</SmartLink>.
    </>
  ),
} satisfies Record<string, ReactNode>;

export type FootnoteKey = keyof typeof FOOTNOTES;
