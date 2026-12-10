import { type Position, type StudioConfig } from './types';
import { bnds, citiesJSON, compassOn, dq, gest, indent, lat, lng, popup, ptext, ptitle, r, zoom } from './shared';
import { hexToRgb } from '@/lib/colour';

/* ---------- iOS (MapLibre Native, UIKit) ---------- */

const iosPos = (p: Position) => `.${p.replace(/-(\w)/, (_, ch: string) => ch.toUpperCase())}`;

export function ios(c: StudioConfig) {
  const L: string[] = [];
  L.push('// Create the map view and point it at a style');
  L.push(`let mapView = MLNMapView(frame: view.bounds, styleURL: URL(string: ${dq(c.style)}))`);
  L.push('mapView.autoresizingMask = [.flexibleWidth, .flexibleHeight]');
  L.push('', '// Start position');
  L.push(
    `mapView.setCenter(CLLocationCoordinate2D(latitude: ${lat(c)}, longitude: ${lng(c)}), zoomLevel: ${zoom(c)}, direction: ${c.camera.bearing < 0 ? c.camera.bearing + 360 : c.camera.bearing}, animated: false)`,
  );
  if (c.camera.pitch) {
    L.push('', 'let camera = mapView.camera', `camera.pitch = ${c.camera.pitch}`, 'mapView.setCamera(camera, animated: false)');
  }
  if (c.minZoom > 0) L.push(`mapView.minimumZoomLevel = ${c.minZoom}`);
  if (c.maxZoom < 22) L.push(`mapView.maximumZoomLevel = ${c.maxZoom}`);
  L.push('', '// Ornaments');
  L.push(`mapView.showsCompassView = ${compassOn(c)}`);
  if (compassOn(c)) L.push(`mapView.compassViewPosition = ${iosPos(c.controls.navigation.position)}`);
  if (c.controls.scale.on) {
    L.push('mapView.showsScale = true', `mapView.scaleBarPosition = ${iosPos(c.controls.scale.position)}`);
    L.push(`mapView.scaleBarUsesMetricSystem = ${c.scale.unit !== 'imperial'} // otherwise it follows the device locale`);
  }
  L.push(`mapView.showsLogoView = ${c.controls.logo.on}`);
  if (c.controls.logo.on) L.push(`mapView.logoViewPosition = ${iosPos(c.controls.logo.position)}`);
  L.push(`mapView.showsAttributionButton = ${c.controls.attribution.on}`);
  if (c.controls.attribution.on) L.push(`mapView.attributionButtonPosition = ${iosPos(c.controls.attribution.position)}`);
  const g = gest(c);
  const gl: string[] = [];
  if (!g.pan) gl.push('mapView.isScrollEnabled = false');
  if (!g.zoom) gl.push('mapView.isZoomEnabled = false');
  if (!g.rotate) gl.push('mapView.isRotateEnabled = false');
  if (!g.pitch) gl.push('mapView.isPitchEnabled = false');
  if (gl.length) L.push('', c.interactive ? '// Gestures' : '// A static map: no gestures', ...gl);
  const ib = bnds(c);
  if (ib)
    L.push(
      '',
      '// Keep the camera inside this area',
      `mapView.maximumScreenBounds = MLNCoordinateBoundsMake(CLLocationCoordinate2D(latitude: ${ib.s}, longitude: ${ib.w}), CLLocationCoordinate2D(latitude: ${ib.n}, longitude: ${ib.e}))`,
    );
  if (c.controls.geolocate.on)
    L.push(
      '',
      '// Needs NSLocationWhenInUseUsageDescription in Info.plist',
      'mapView.showsUserLocation = true',
      ...(c.geolocate.trackUserLocation ? ['mapView.userTrackingMode = .follow // keep the camera on the user'] : []),
    );
  if (c.marker.on) {
    L.push(
      '',
      '// A marker (point annotation)',
      'let marker = MLNPointAnnotation()',
      `marker.coordinate = CLLocationCoordinate2D(latitude: ${r(c.marker.at[1], 4)}, longitude: ${r(c.marker.at[0], 4)})`,
    );
    if (popup(c)) L.push(`marker.title = ${dq(ptitle(c) || ptext(c))}`);
    if (ptitle(c) && ptext(c)) L.push(`marker.subtitle = ${dq(ptext(c))}`);
    L.push('mapView.addAnnotation(marker)');
  }
  L.push(
    '',
    '// Receive map events (callouts, style loaded) and show the map',
    'mapView.delegate = self',
    'view.addSubview(mapView)',
  );
  const hexRGB = (h: string) => hexToRgb(h).map((v) => r(v / 255, 3));
  const onLoaded: string[] = [];
  if (c.data.on) {
    const d = c.data;
    const lyr: string[] = [];
    if (d.kind === 'heatmap') {
      lyr.push('let layer = MLNHeatmapStyleLayer(identifier: "cities", source: source)');
      lyr.push(
        `layer.heatmapWeight = NSExpression(mglJSONObject: ["interpolate", ["linear"], ["get", "pop"], 0, 0, 37, 1] as [Any])`,
      );
      lyr.push(`layer.heatmapRadius = NSExpression(forConstantValue: ${d.radius * 4})`);
    } else {
      const [cr, cg, cb] = hexRGB(d.color);
      lyr.push('let layer = MLNCircleStyleLayer(identifier: "cities", source: source)');
      lyr.push(`layer.circleColor = NSExpression(forConstantValue: UIColor(red: ${cr}, green: ${cg}, blue: ${cb}, alpha: 1))`);
      lyr.push(
        d.sizeBy
          ? `layer.circleRadius = NSExpression(mglJSONObject: ["interpolate", ["linear"], ["get", "pop"], 5, ${r(d.radius * 0.6, 1)}, 37, ${r(d.radius * 2, 1)}] as [Any])`
          : `layer.circleRadius = NSExpression(forConstantValue: ${d.radius})`,
      );
      lyr.push(
        'layer.circleStrokeColor = NSExpression(forConstantValue: UIColor.white)',
        'layer.circleStrokeWidth = NSExpression(forConstantValue: 1.5)',
      );
    }
    onLoaded.push(
      '// Sample data: large cities, population in millions',
      `let geojson = \"\"\"\n${citiesJSON('')}\n\"\"\"`,
      'if let shape = try? MLNShape(data: Data(geojson.utf8), encoding: String.Encoding.utf8.rawValue) {',
      '    let source = MLNShapeSource(identifier: "cities", shape: shape, options: nil)',
      '    style.addSource(source)',
      ...lyr.map((l) => `    ${l}`),
      '    style.addLayer(layer)',
      '}',
    );
  }
  if (c.marker.on && popup(c) && c.popup.openOnLoad)
    onLoaded.push(
      '// Open the marker callout',
      'if let marker = mapView.annotations?.first {',
      '    mapView.selectAnnotation(marker, animated: false, completionHandler: nil)',
      '}',
    );
  const callout =
    (c.marker.on && popup(c)
      ? `

    // Show the marker's title in a callout when tapped
    func mapView(_ mapView: MLNMapView, annotationCanShowCallout annotation: MLNAnnotation) -> Bool {
        true
    }`
      : '') +
    (onLoaded.length
      ? `

    func mapView(_ mapView: MLNMapView, didFinishLoading style: MLNStyle) {
${indent(onLoaded.join('\n'), 8)}
    }`
      : '');
  return `import UIKit
import MapLibre

class ViewController: UIViewController, MLNMapViewDelegate {
    override func viewDidLoad() {
        super.viewDidLoad()

${indent(L.join('\n'), 8)}
    }${callout}
}
`;
}
