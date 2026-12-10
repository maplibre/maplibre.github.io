import { type Position, type StudioConfig } from './types';
import { bnds, citiesJSON, compassOn, gest, indent, lat, lng, q, r, zoom } from './shared';

/* ---------- Flutter (maplibre_gl) ---------- */

const dartPos = (p: Position) => p.replace(/-(\w)/, (_, ch: string) => ch.toUpperCase());

export function flutter(c: StudioConfig) {
  const P: string[] = [];
  P.push('// The style to render', `styleString: ${q(c.style)},`);
  const cam = [`target: LatLng(${lat(c)}, ${lng(c)})`, `zoom: ${zoom(c)}`];
  if (c.camera.pitch) cam.push(`tilt: ${c.camera.pitch}`);
  if (c.camera.bearing) cam.push(`bearing: ${c.camera.bearing < 0 ? c.camera.bearing + 360 : c.camera.bearing}`);
  P.push('// Start position');
  P.push(`initialCameraPosition: const CameraPosition(${cam.join(', ')}),`);
  if (c.minZoom > 0 || c.maxZoom < 22)
    P.push(
      `minMaxZoomPreference: const MinMaxZoomPreference(${c.minZoom > 0 ? `${c.minZoom}.0` : 'null'}, ${c.maxZoom < 22 ? `${c.maxZoom}.0` : 'null'}),`,
    );
  P.push(
    c.controls.scale.on
      ? '// Compass, logo and attribution (the scale bar shows on Flutter web only)'
      : '// Compass, logo and attribution',
  );
  P.push(`compassEnabled: ${compassOn(c)},`);
  if (compassOn(c)) P.push(`compassViewPosition: CompassViewPosition.${dartPos(c.controls.navigation.position)},`);
  P.push(`logoEnabled: ${c.controls.logo.on},`);
  if (c.controls.logo.on) P.push(`logoViewPosition: LogoViewPosition.${dartPos(c.controls.logo.position)},`);
  P.push(`attributionEnabled: ${c.controls.attribution.on},`);
  if (c.controls.attribution.on)
    P.push(`attributionButtonPosition: AttributionButtonPosition.${dartPos(c.controls.attribution.position)},`);
  if (c.controls.scale.on) {
    P.push('scaleControlEnabled: true,', `scaleControlPosition: ScaleControlPosition.${dartPos(c.controls.scale.position)},`);
    if (c.scale.unit !== 'metric') P.push(`scaleControlUnit: ScaleControlUnit.${c.scale.unit},`);
  }
  const g = gest(c);
  const fb = bnds(c);
  if (fb)
    P.push(
      `cameraTargetBounds: CameraTargetBounds(LatLngBounds(southwest: LatLng(${fb.s}, ${fb.w}), northeast: LatLng(${fb.n}, ${fb.e}))),`,
    );
  if (!g.pan) P.push('scrollGesturesEnabled: false,');
  if (!g.zoom) P.push('zoomGesturesEnabled: false,');
  if (!g.rotate) P.push('rotateGesturesEnabled: false,');
  if (!g.pitch) P.push('tiltGesturesEnabled: false,');
  if (!g.doubleClickZoom || !g.zoom) P.push('doubleClickZoomEnabled: false,');
  if (c.controls.geolocate.on) {
    P.push('myLocationEnabled: true, // request location permission first');
    if (c.geolocate.trackUserLocation) P.push('myLocationTrackingMode: MyLocationTrackingMode.tracking,');
  }
  const needCtl = c.marker.on || c.data.on;
  if (needCtl) P.push('onMapCreated: (controller) => _controller = controller,', 'onStyleLoadedCallback: _onStyleLoaded,');
  const d = c.data;
  const dartList = (v: unknown) => JSON.stringify(v).replace(/"/g, "'").replace(/,/g, ', ');
  const dataCode = d.on
    ? d.kind === 'heatmap'
      ? `
    // Sample data: large cities, population in millions
    await _controller?.addGeoJsonSource('cities', _cities);
    await _controller?.addHeatmapLayer('cities', 'cities', const HeatmapLayerProperties(
      heatmapWeight: ${dartList(['interpolate', ['linear'], ['get', 'pop'], 0, 0, 37, 1])},
      heatmapRadius: ${d.radius * 4},
    ));`
      : `
    // Sample data: large cities, population in millions
    await _controller?.addGeoJsonSource('cities', _cities);
    await _controller?.addCircleLayer('cities', 'cities', const CircleLayerProperties(
      circleColor: '${d.color}',
      circleRadius: ${d.sizeBy ? dartList(['interpolate', ['linear'], ['get', 'pop'], 5, r(d.radius * 0.6, 1), 37, r(d.radius * 2, 1)]) : d.radius},
      circleStrokeColor: '#ffffff',
      circleStrokeWidth: 1.5,
    ));`
    : '';
  const markerAdd = c.marker.on
    ? `
    // A circle marker (symbols need an icon image registered first)
    await _controller?.addCircle(const CircleOptions(
      geometry: LatLng(${r(c.marker.at[1], 4)}, ${r(c.marker.at[0], 4)}),
      circleRadius: ${r(8 * c.marker.scale, 1)},
      circleColor: '${c.marker.color}',${c.marker.opacity < 1 ? `\n      circleOpacity: ${c.marker.opacity},` : ''}
      circleStrokeWidth: 3,
      circleStrokeColor: '#ffffff',${c.marker.draggable ? '\n      draggable: true,' : ''}
    ));`
    : '';
  const markerCode = needCtl
    ? `

  Future<void> _onStyleLoaded() async {${dataCode}${markerAdd}
  }`
    : '';
  return `import 'package:flutter/material.dart';
import 'package:maplibre_gl/maplibre_gl.dart';

void main() => runApp(const MaterialApp(home: MapPage()));

class MapPage extends StatefulWidget {
  const MapPage({super.key});

  @override
  State<MapPage> createState() => _MapPageState();
}

class _MapPageState extends State<MapPage> {
  ${needCtl ? 'MapLibreMapController? _controller;' : '// Keep a MapLibreMapController from onMapCreated to change the map later.'}

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: MapLibreMap(
${indent(P.join('\n'), 8)}
      ),
    );
  }${markerCode}
}
${d.on ? `\n// Sample data: large cities, population in millions\nconst Map<String, dynamic> _cities = ${citiesJSON('')};\n` : ''}`;
}
