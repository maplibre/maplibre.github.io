import { type Position, type StudioConfig } from './types';
import { bnds, citiesJSON, compassOn, dq, indent, lat, lng, popup, ptext, ptitle, r, zoom } from './shared';

/* ---------- Android (MapLibre Native, Kotlin) ---------- */

const gravity = (p: Position) => {
  const [v, h] = p.split('-');
  return `Gravity.${v.toUpperCase()} or Gravity.${h === 'left' ? 'START' : 'END'}`;
};

export function android(c: StudioConfig) {
  /** Kotlin has no implicit Int→Double conversion, so every Double argument gets a decimal point. */
  const kd = (n: number) => (Number.isInteger(n) ? `${n}.0` : String(n));
  const M: string[] = [];
  if (c.data.on) {
    const d = c.data;
    const stop = (a: number, b: number) => `Expression.stop(${a}, ${Number.isInteger(b) ? b : b}f)`;
    const props =
      d.kind === 'heatmap'
        ? [
            'PropertyFactory.heatmapWeight(Expression.interpolate(Expression.linear(), Expression.get("pop"), Expression.stop(0, 0f), Expression.stop(37, 1f)))',
            `PropertyFactory.heatmapRadius(${d.radius * 4}f)`,
          ]
        : [
            `PropertyFactory.circleColor(${dq(d.color)})`,
            d.sizeBy
              ? `PropertyFactory.circleRadius(Expression.interpolate(Expression.linear(), Expression.get("pop"), ${stop(5, r(d.radius * 0.6, 1))}, ${stop(37, r(d.radius * 2, 1))}))`
              : `PropertyFactory.circleRadius(${d.radius}f)`,
            'PropertyFactory.circleStrokeColor("#ffffff")',
            'PropertyFactory.circleStrokeWidth(1.5f)',
          ];
    M.push(
      '// Point the map at a style, then add your data once it has loaded',
      `map.setStyle(${dq(c.style)}) { style ->`,
      '    // Sample data: large cities, population in millions',
      `    style.addSource(GeoJsonSource("cities", CITIES))`,
      `    style.addLayer(${d.kind === 'heatmap' ? 'HeatmapLayer' : 'CircleLayer'}("cities", "cities").withProperties(`,
      ...props.map((x) => `        ${x},`),
      '    ))',
      '}',
    );
  } else M.push('// Point the map at a style', `map.setStyle(${dq(c.style)})`);
  const cam = [`.target(LatLng(${kd(lat(c))}, ${kd(lng(c))}))`, `.zoom(${kd(zoom(c))})`];
  if (c.camera.pitch) cam.push(`.tilt(${kd(c.camera.pitch)})`);
  if (c.camera.bearing) cam.push(`.bearing(${kd(c.camera.bearing < 0 ? c.camera.bearing + 360 : c.camera.bearing)})`);
  M.push('', '// Start position');
  M.push(`map.cameraPosition = CameraPosition.Builder()\n${indent(cam.join('\n'), 4)}\n    .build()`);
  if (c.minZoom > 0) M.push(`map.setMinZoomPreference(${kd(c.minZoom)})`);
  if (c.maxZoom < 22) M.push(`map.setMaxZoomPreference(${kd(c.maxZoom)})`);
  const U: string[] = [];
  U.push(`ui.setCompassEnabled(${compassOn(c)})`);
  if (compassOn(c)) U.push(`ui.setCompassGravity(${gravity(c.controls.navigation.position)})`);
  U.push(`ui.setLogoEnabled(${c.controls.logo.on})`);
  if (c.controls.logo.on) U.push(`ui.setLogoGravity(${gravity(c.controls.logo.position)})`);
  U.push(`ui.setAttributionEnabled(${c.controls.attribution.on})`);
  if (c.controls.attribution.on) U.push(`ui.setAttributionGravity(${gravity(c.controls.attribution.position)})`);
  const g = c.gestures;
  if (!c.interactive) U.push('ui.setAllGesturesEnabled(false) // a static map: no gestures');
  else {
    if (!g.pan) U.push('ui.setScrollGesturesEnabled(false)');
    if (!g.zoom) U.push('ui.setZoomGesturesEnabled(false)');
    if (!g.rotate) U.push('ui.setRotateGesturesEnabled(false)');
    if (!g.pitch) U.push('ui.setTiltGesturesEnabled(false)');
    if (!g.doubleClickZoom && g.zoom) U.push('ui.setDoubleTapGesturesEnabled(false)');
  }
  M.push('', '// Compass, logo, attribution and gestures', 'val ui = map.uiSettings', ...U);
  const ab = bnds(c);
  if (ab)
    M.push(
      '',
      '// Keep the camera inside this area',
      `map.setLatLngBoundsForCameraTarget(LatLngBounds.from(${kd(ab.n)}, ${kd(ab.e)}, ${kd(ab.s)}, ${kd(ab.w)}))`,
    );
  if (c.marker.on) {
    const t = popup(c) ? `\n        .title(${dq(ptitle(c) || ptext(c))})` : '';
    const sn = ptitle(c) && ptext(c) ? `\n        .snippet(${dq(ptext(c))})` : '';
    const open = popup(c) && c.popup.openOnLoad;
    M.push(
      '',
      '// A marker; tap it to show the title',
      `${open ? 'val marker = ' : ''}map.addMarker(\n    MarkerOptions()\n        .position(LatLng(${kd(r(c.marker.at[1], 4))}, ${kd(r(c.marker.at[0], 4))}))${t}${sn}\n)`,
      ...(open ? ['map.selectMarker(marker) // open the info window right away'] : []),
    );
  }
  if (c.controls.geolocate.on) {
    M.push(
      '',
      '// Declare ACCESS_FINE_LOCATION in AndroidManifest.xml and request it at runtime',
      'if (ContextCompat.checkSelfPermission(this, Manifest.permission.ACCESS_FINE_LOCATION) == PackageManager.PERMISSION_GRANTED) {',
      '    map.getStyle { style ->',
      '        val location = map.locationComponent',
      '        location.activateLocationComponent(LocationComponentActivationOptions.builder(this, style).build())',
      '        location.isLocationComponentEnabled = true',
      ...(c.geolocate.trackUserLocation
        ? ['        location.cameraMode = CameraMode.TRACKING // keep the camera on the user']
        : []),
      '    }',
      '}',
    );
  }
  const imports = [
    ...(c.controls.geolocate.on ? ['import android.Manifest', 'import android.content.pm.PackageManager'] : []),
    'import android.os.Bundle',
    'import android.view.Gravity',
    'import androidx.appcompat.app.AppCompatActivity',
    ...(c.controls.geolocate.on ? ['import androidx.core.content.ContextCompat'] : []),
    'import org.maplibre.android.MapLibre',
    ...(c.marker.on ? ['import org.maplibre.android.annotations.MarkerOptions'] : []),
    'import org.maplibre.android.camera.CameraPosition',
    'import org.maplibre.android.geometry.LatLng',
    ...(c.maxBounds ? ['import org.maplibre.android.geometry.LatLngBounds'] : []),
    ...(c.controls.geolocate.on ? ['import org.maplibre.android.location.LocationComponentActivationOptions'] : []),
    ...(c.controls.geolocate.on && c.geolocate.trackUserLocation
      ? ['import org.maplibre.android.location.modes.CameraMode']
      : []),
    'import org.maplibre.android.maps.MapView',
    ...(c.data.on
      ? [
          'import org.maplibre.android.style.expressions.Expression',
          `import org.maplibre.android.style.layers.${c.data.kind === 'heatmap' ? 'HeatmapLayer' : 'CircleLayer'}`,
          'import org.maplibre.android.style.layers.PropertyFactory',
          'import org.maplibre.android.style.sources.GeoJsonSource',
        ]
      : []),
  ];
  return `${imports.join('\n')}

class MainActivity : AppCompatActivity() {
    private lateinit var mapView: MapView

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        MapLibre.getInstance(this)
        mapView = MapView(this)
        setContentView(mapView)
        mapView.onCreate(savedInstanceState)

        mapView.getMapAsync { map ->
${indent(M.join('\n'), 12)}
        }
    }

    // MapView needs the activity's lifecycle events
    override fun onStart() { super.onStart(); mapView.onStart() }
    override fun onResume() { super.onResume(); mapView.onResume() }
    override fun onPause() { mapView.onPause(); super.onPause() }
    override fun onStop() { mapView.onStop(); super.onStop() }
    override fun onLowMemory() { super.onLowMemory(); mapView.onLowMemory() }
    override fun onDestroy() { mapView.onDestroy(); super.onDestroy() }
    override fun onSaveInstanceState(outState: Bundle) { super.onSaveInstanceState(outState); mapView.onSaveInstanceState(outState) }
}
${c.data.on ? `\n// Sample data: large cities, population in millions\nprivate const val CITIES = \"\"\"\n${citiesJSON('')}\n\"\"\"\n` : ''}`;
}
