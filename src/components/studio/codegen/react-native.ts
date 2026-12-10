import { type Position, type StudioConfig } from './types';
import { bnds, citiesJSON, compassOn, dataPaint, dq, gest, indent, js, lat, lng, ptext, ptitle, q, r, zoom } from './shared';

/* ---------- React Native (@maplibre/maplibre-react-native 11) ---------- */

const rnPos = (p: Position) => {
  const [v, h] = p.split('-');
  return `{ ${v}: 8, ${h}: 8 }`;
};

export function reactNative(c: StudioConfig) {
  const props: string[] = [`style={styles.map}`, `mapStyle=${dq(c.style)}`];
  if (compassOn(c)) props.push('compass', `compassPosition={${rnPos(c.controls.navigation.position)}}`);
  if (c.controls.scale.on) props.push('scaleBar', `scaleBarPosition={${rnPos(c.controls.scale.position)}}`);
  if (c.controls.logo.on) props.push('logo', `logoPosition={${rnPos(c.controls.logo.position)}}`);
  else props.push('logo={false}');
  props.push(
    c.controls.attribution.on ? `attributionPosition={${rnPos(c.controls.attribution.position)}}` : 'attribution={false}',
  );
  const g = gest(c);
  if (!g.pan) props.push('dragPan={false}');
  if (!g.zoom) props.push('touchZoom={false}');
  if (!g.rotate) props.push('touchRotate={false}');
  if (!g.pitch) props.push('touchPitch={false}');
  if (!g.doubleClickZoom || !g.zoom) props.push('doubleTapZoom={false}');

  const view: string[] = [`center: [${lng(c)}, ${lat(c)}]`, `zoom: ${zoom(c)}`];
  if (c.camera.pitch) view.push(`pitch: ${c.camera.pitch}`);
  if (c.camera.bearing) view.push(`bearing: ${c.camera.bearing}`);
  const camProps = [`initialViewState={{ ${view.join(', ')} }}`];
  if (c.minZoom > 0) camProps.push(`minZoom={${c.minZoom}}`);
  if (c.maxZoom < 22) camProps.push(`maxZoom={${c.maxZoom}}`);
  if (c.controls.geolocate.on && c.geolocate.trackUserLocation) camProps.push('trackUserLocation="default"');
  const rb = bnds(c);
  if (rb) camProps.push(`maxBounds={[${rb.w}, ${rb.s}, ${rb.e}, ${rb.n}]}`);

  const children: string[] = ['{/* Start position (and zoom limits) */}', `<Camera ${camProps.join(' ')} />`];
  if (c.data.on)
    children.push(
      `{/* Your data: a GeoJSON source drawn by a ${c.data.kind} layer */}\n<GeoJSONSource id="cities" data={CITIES}>\n  <Layer type="${c.data.kind}" id="cities" paint={${js(dataPaint(c))}} />\n</GeoJSONSource>`,
    );
  if (c.controls.geolocate.on)
    children.push('{/* Request location permission before showing the user */}\n<UserLocation accuracy />');
  if (c.marker.on) {
    const clean = (t: string) => t.replace(/[{}<>]/g, '');
    const lines = [
      ...(ptitle(c) ? [`<Text style={styles.title}>${clean(ptitle(c))}</Text>`] : []),
      ...(ptext(c) ? [`<Text style={styles.text}>${clean(ptext(c))}</Text>`] : []),
    ];
    const label = lines.length ? `\n    <View style={styles.label}>\n${indent(lines.join('\n'), 6)}\n    </View>` : '';
    const m = c.marker;
    const size = Math.round(18 * m.scale);
    const dotStyle = [`backgroundColor: ${q(m.color)}`, `width: ${size}`, `height: ${size}`, `borderRadius: ${size / 2}`];
    if (m.opacity < 1) dotStyle.push(`opacity: ${m.opacity}`);
    const pinStyle = m.rotation ? `[styles.pin, { transform: [{ rotate: '${m.rotation}deg' }] }]` : 'styles.pin';
    children.push(
      `{/* A marker: any React Native view, pinned to a coordinate */}\n<Marker lngLat={[${r(m.at[0], 4)}, ${r(m.at[1], 4)}]} anchor="bottom">\n  <View style={${pinStyle}}>${label}\n    <View style={[styles.dot, { ${dotStyle.join(', ')} }]} />\n  </View>\n</Marker>`,
    );
  }
  const imports = [
    'Camera',
    ...(c.data.on ? ['GeoJSONSource', 'Layer'] : []),
    'Map',
    ...(c.marker.on ? ['Marker'] : []),
    ...(c.controls.geolocate.on ? ['UserLocation'] : []),
  ];
  const rnImports = ['StyleSheet', ...(c.marker.on ? ['Text', 'View'] : [])];
  const extraStyles = c.marker.on
    ? `
  pin: { alignItems: 'center' },
  label: { marginBottom: 6, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 8, backgroundColor: 'white' },
  title: { fontSize: 13, fontWeight: '600' },
  text: { fontSize: 12 },
  dot: { borderWidth: 3, borderColor: 'white' },`
    : '';
  return `import { ${imports.join(', ')} } from '@maplibre/maplibre-react-native';
import { ${rnImports.join(', ')} } from 'react-native';

export default function App() {
  return (
    <Map
${indent(props.join('\n'), 6)}
    >
${indent(children.join('\n'), 6)}
    </Map>
  );
}

const styles = StyleSheet.create({
  map: { flex: 1 },${extraStyles}
});
${c.data.on ? `\n// Sample data: large cities, population in millions\nconst CITIES: GeoJSON.FeatureCollection = ${citiesJSON('')};\n` : ''}`;
}
