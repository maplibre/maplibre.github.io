// A stand-in for maplibre-gl in jsdom tests: no WebGL, no network. A map emits `style.load`, `load`
// and `idle` soon after it is created, keeps the sources and layers added to it, and records camera
// calls, so components can be driven and their effects asserted. Methods a test doesn't care about
// exist and do nothing (returning the map, so calls chain).

type Handler = (e?: unknown) => void;

export const created: FakeMap[] = [];

class Evented {
  private handlers = new Map<string, Set<Handler>>();
  on(type: string, a: unknown, b?: unknown) {
    const fn = (typeof a === 'function' ? a : b) as Handler;
    if (!this.handlers.has(type)) this.handlers.set(type, new Set());
    this.handlers.get(type)!.add(fn);
    return this;
  }
  once(type: string, a?: unknown, b?: unknown) {
    const fn = (typeof a === 'function' ? a : b) as Handler | undefined;
    if (!fn) return new Promise((res) => this.once(type, res));
    const wrap: Handler = (e) => {
      this.off(type, wrap);
      fn(e);
    };
    (wrap as { orig?: Handler }).orig = fn;
    return this.on(type, wrap);
  }
  off(type: string, a?: unknown, b?: unknown) {
    const fn = (typeof a === 'function' ? a : b) as Handler;
    const set = this.handlers.get(type);
    if (set) for (const h of [...set]) if (h === fn || (h as { orig?: Handler }).orig === fn) set.delete(h);
    return this;
  }
  fire(type: string, e: Record<string, unknown> = {}) {
    for (const h of [...(this.handlers.get(type) ?? [])]) h({ type, target: this, ...e });
    return this;
  }
}

export class FakeMap extends Evented {
  options: Record<string, unknown>;
  container: HTMLElement;
  canvas: HTMLCanvasElement;
  sources = new Map<string, Record<string, unknown>>();
  layers: Record<string, unknown>[] = [];
  layout = new Map<string, Record<string, unknown>>();
  paint = new Map<string, Record<string, unknown>>();
  camera = { center: { lng: 0, lat: 0 }, zoom: 1, bearing: 0, pitch: 0 };
  calls: { name: string; args: unknown[] }[] = [];
  removed = false;
  loaded_ = false;
  globalState: Record<string, unknown> = {};
  images = new Set<string>();

  constructor(options: Record<string, unknown> = {}) {
    super();
    this.options = options;
    const c = options.container;
    this.container = (typeof c === 'string' ? document.getElementById(c) : (c as HTMLElement)) ?? document.createElement('div');
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'maplibregl-canvas';
    this.container.classList.add('maplibregl-map');
    this.container.appendChild(this.canvas);
    const cam = options as { center?: [number, number]; zoom?: number; bearing?: number; pitch?: number };
    if (cam.center) this.camera.center = { lng: cam.center[0], lat: cam.center[1] };
    if (cam.zoom !== undefined) this.camera.zoom = cam.zoom;
    if (cam.bearing !== undefined) this.camera.bearing = cam.bearing;
    if (cam.pitch !== undefined) this.camera.pitch = cam.pitch;
    created.push(this);
    // The style: an object given inline, or a small stand-in for a URL, run through transformStyle
    const base = typeof options.style === 'object' && options.style ? (options.style as Record<string, unknown>) : fakeStyle();
    const t = options.transformStyle as ((p: unknown, s: unknown) => Record<string, unknown>) | undefined;
    const style = t ? t(undefined, base) : base;
    for (const [id, src] of Object.entries((style.sources as Record<string, Record<string, unknown>>) ?? {}))
      this.sources.set(id, src);
    this.layers = [...((style.layers as Record<string, unknown>[]) ?? [])];
    // Any method this fake doesn't define exists and does nothing (returning the map, so calls chain)
    const proxy = new Proxy(this, {
      get(t, k, r) {
        if (k in t || typeof k === 'symbol') return Reflect.get(t, k, r);
        return (...args: unknown[]) => (t.calls.push({ name: String(k), args }), proxy);
      },
    });
    created[created.length - 1] = proxy;
    setTimeout(() => {
      if (this.removed) return;
      this.loaded_ = true;
      this.fire('styledata');
      this.fire('style.load');
      this.fire('load');
      this.fire('idle');
    }, 0);
    return proxy;
  }
  private rec(name: string, args: unknown[]) {
    this.calls.push({ name, args });
    return this;
  }
  // Style
  getStyle() {
    return { version: 8, sources: Object.fromEntries(this.sources), layers: this.layers, glyphs: '', sprite: '' };
  }
  setStyle(style: unknown, opts?: { transformStyle?: (p: unknown, s: unknown) => Record<string, unknown> }) {
    const base = typeof style === 'object' && style ? (style as Record<string, unknown>) : fakeStyle();
    const s = opts?.transformStyle ? opts.transformStyle(this.getStyle(), base) : base;
    this.sources = new Map(Object.entries((s.sources as Record<string, Record<string, unknown>>) ?? {}));
    this.layers = [...((s.layers as Record<string, unknown>[]) ?? [])];
    setTimeout(() => {
      this.fire('styledata');
      this.fire('style.load');
      this.fire('idle');
    }, 0);
    return this.rec('setStyle', [style]);
  }
  isStyleLoaded() {
    return this.loaded_;
  }
  loaded() {
    return this.loaded_;
  }
  addSource(id: string, src: Record<string, unknown>) {
    this.sources.set(id, { ...src });
    return this.rec('addSource', [id, src]);
  }
  removeSource(id: string) {
    this.sources.delete(id);
    return this;
  }
  getSource(id: string) {
    const src = this.sources.get(id);
    if (!src) return undefined;
    return {
      ...src,
      setData: (d: unknown) => ((src.data = d), this.rec('setData', [id, d])),
      setUrl: (u: string) => ((src.url = u), this.rec('setUrl', [id, u])),
      setTiles: (t: string[]) => ((src.tiles = t), this.rec('setTiles', [id, t])),
      setCoordinates: (c: unknown) => this.rec('setCoordinates', [id, c]),
      getClusterExpansionZoom: async () => 5,
      getClusterLeaves: async () => [],
      updateImage: () => this,
      play: () => this,
      pause: () => this,
    };
  }
  addLayer(layer: Record<string, unknown>, before?: string) {
    const i = before ? this.layers.findIndex((l) => l.id === before) : -1;
    if (i >= 0) this.layers.splice(i, 0, layer);
    else this.layers.push(layer);
    return this.rec('addLayer', [layer, before]);
  }
  removeLayer(id: string) {
    this.layers = this.layers.filter((l) => l.id !== id);
    return this;
  }
  getLayer(id: string) {
    return this.layers.find((l) => l.id === id);
  }
  moveLayer(id: string, before?: string) {
    return this.rec('moveLayer', [id, before]);
  }
  setLayoutProperty(id: string, k: string, v: unknown) {
    this.layout.set(id, { ...(this.layout.get(id) ?? {}), [k]: v });
    return this.rec('setLayoutProperty', [id, k, v]);
  }
  getLayoutProperty(id: string, k: string) {
    return this.layout.get(id)?.[k] ?? (this.getLayer(id)?.layout as Record<string, unknown> | undefined)?.[k];
  }
  setPaintProperty(id: string, k: string, v: unknown) {
    this.paint.set(id, { ...(this.paint.get(id) ?? {}), [k]: v });
    return this.rec('setPaintProperty', [id, k, v]);
  }
  getPaintProperty(id: string, k: string) {
    return this.paint.get(id)?.[k] ?? (this.getLayer(id)?.paint as Record<string, unknown> | undefined)?.[k];
  }
  setFilter(id: string, f: unknown) {
    return this.rec('setFilter', [id, f]);
  }
  setGlobalStateProperty(k: string, v: unknown) {
    this.globalState[k] = v;
    return this.rec('setGlobalStateProperty', [k, v]);
  }
  setFeatureState(f: unknown, s: unknown) {
    return this.rec('setFeatureState', [f, s]);
  }
  removeFeatureState() {
    return this;
  }
  addImage(id: string) {
    this.images.add(id);
    return this;
  }
  hasImage(id: string) {
    return this.images.has(id);
  }
  removeImage(id: string) {
    this.images.delete(id);
    return this;
  }
  async loadImage() {
    return { data: { width: 1, height: 1, data: new Uint8ClampedArray(4) } };
  }
  // Camera
  getCenter() {
    const c = this.camera.center;
    return { ...c, toArray: () => [c.lng, c.lat], wrap: () => c };
  }
  setCenter(c: [number, number]) {
    this.camera.center = { lng: c[0], lat: c[1] };
    return this;
  }
  getZoom() {
    return this.camera.zoom;
  }
  setZoom(z: number) {
    this.camera.zoom = z;
    return this;
  }
  getBearing() {
    return this.camera.bearing;
  }
  setBearing(b: number) {
    this.camera.bearing = b;
    return this;
  }
  getPitch() {
    return this.camera.pitch;
  }
  setPitch(p: number) {
    this.camera.pitch = p;
    return this;
  }
  private move(name: string, o: Record<string, unknown> = {}) {
    const c = o.center as [number, number] | { lng: number; lat: number } | undefined;
    if (c) this.camera.center = Array.isArray(c) ? { lng: c[0], lat: c[1] } : c;
    for (const k of ['zoom', 'bearing', 'pitch'] as const) if (typeof o[k] === 'number') this.camera[k] = o[k] as number;
    this.rec(name, [o]);
    this.fire('movestart');
    this.fire('move');
    setTimeout(() => {
      this.fire('moveend');
      this.fire('idle');
    }, 0);
    return this;
  }
  flyTo(o: Record<string, unknown>) {
    return this.move('flyTo', o);
  }
  easeTo(o: Record<string, unknown>) {
    return this.move('easeTo', o);
  }
  jumpTo(o: Record<string, unknown>) {
    return this.move('jumpTo', o);
  }
  panBy(o: unknown) {
    return this.rec('panBy', [o]);
  }
  zoomTo(z: number) {
    return this.move('zoomTo', { zoom: z });
  }
  fitBounds(b: unknown, o?: Record<string, unknown>) {
    return this.move('fitBounds', { ...(o ?? {}), bounds: b });
  }
  rotateTo(b: number) {
    return this.move('rotateTo', { bearing: b });
  }
  stop() {
    return this;
  }
  isMoving() {
    return false;
  }
  getBounds() {
    const b = { getWest: () => -10, getEast: () => 10, getSouth: () => -10, getNorth: () => 10 };
    return {
      ...b,
      toArray: () => [
        [-10, -10],
        [10, 10],
      ],
      contains: () => true,
      getCenter: () => this.getCenter(),
    };
  }
  project(ll: unknown) {
    void ll;
    return { x: 100, y: 100 };
  }
  unproject(p: unknown) {
    void p;
    return { lng: 0, lat: 0, toArray: () => [0, 0] };
  }
  queryRenderedFeatures() {
    return [];
  }
  querySourceFeatures() {
    return [];
  }
  // Projection, terrain, sky
  setProjection(p: unknown) {
    return this.rec('setProjection', [p]);
  }
  getProjection() {
    return { type: 'mercator' };
  }
  setTerrain(t: unknown) {
    return this.rec('setTerrain', [t]);
  }
  getTerrain() {
    return null;
  }
  setSky(s: unknown) {
    return this.rec('setSky', [s]);
  }
  setLight(l: unknown) {
    return this.rec('setLight', [l]);
  }
  // Frame
  getContainer() {
    return this.container;
  }
  getCanvas() {
    return this.canvas;
  }
  getCanvasContainer() {
    return this.container;
  }
  resize() {
    return this.rec('resize', []);
  }
  triggerRepaint() {
    setTimeout(() => this.fire('idle'), 0);
    return this;
  }
  redraw() {
    return this;
  }
  addControl(c: unknown, pos?: string) {
    (c as { onAdd?: (m: unknown) => unknown })?.onAdd?.(this);
    return this.rec('addControl', [c, pos]);
  }
  removeControl() {
    return this;
  }
  remove() {
    this.removed = true;
    this.canvas.remove();
    return this;
  }
  getPixelRatio() {
    return 1;
  }
  setPixelRatio() {
    return this;
  }
  setMaxBounds() {
    return this;
  }
  setMinZoom() {
    return this;
  }
  setMaxZoom() {
    return this;
  }
  setMaxPitch() {
    return this;
  }
  get transform() {
    return { cameraToCenterDistance: 1, pixelsToGLUnits: [1, 1], worldSize: 512 };
  }
  get style() {
    return { stylesheet: this.getStyle(), _loaded: this.loaded_ };
  }
  get scrollZoom() {
    return handler();
  }
  get dragPan() {
    return handler();
  }
  get dragRotate() {
    return handler();
  }
  get touchZoomRotate() {
    return handler();
  }
  get doubleClickZoom() {
    return handler();
  }
  get boxZoom() {
    return handler();
  }
  get keyboard() {
    return handler();
  }
  get touchPitch() {
    return handler();
  }
  get cooperativeGestures() {
    return handler();
  }
}

function handler() {
  return {
    enable() {},
    disable() {},
    isEnabled: () => true,
    setWheelZoomRate() {},
    setZoomRate() {},
    disableRotation() {},
    enableRotation() {},
  };
}

export function fakeStyle() {
  return {
    version: 8,
    glyphs: 'https://example.invalid/{fontstack}/{range}.pbf',
    sources: { openmaptiles: { type: 'vector', url: 'https://example.invalid/tiles.json' } },
    layers: [
      { id: 'background', type: 'background', paint: { 'background-color': '#fff' } },
      { id: 'water', type: 'fill', source: 'openmaptiles', 'source-layer': 'water' },
      { id: 'building', type: 'fill-extrusion', source: 'openmaptiles', 'source-layer': 'building' },
      { id: 'road', type: 'line', source: 'openmaptiles', 'source-layer': 'transportation' },
      { id: 'place-label', type: 'symbol', source: 'openmaptiles', 'source-layer': 'place', layout: { 'text-field': '{name}' } },
    ],
  };
}

class Control extends Evented {
  options: unknown;
  constructor(options?: unknown) {
    super();
    this.options = options;
  }
  onAdd() {
    const el = document.createElement('div');
    el.className = 'maplibregl-ctrl';
    return el;
  }
  onRemove() {}
  trigger() {
    return true;
  }
}

class Marker extends Evented {
  el: HTMLElement;
  lngLat: unknown = [0, 0];
  constructor(o?: { element?: HTMLElement } | HTMLElement) {
    super();
    this.el = (o instanceof HTMLElement ? o : o?.element) ?? document.createElement('div');
  }
  setLngLat(ll: unknown) {
    this.lngLat = ll;
    return this;
  }
  getLngLat() {
    return { lng: 0, lat: 0, toArray: () => [0, 0] };
  }
  addTo(m: FakeMap) {
    m.getContainer().appendChild(this.el);
    return this;
  }
  remove() {
    this.el.remove();
    return this;
  }
  setPopup() {
    return this;
  }
  getPopup() {
    return new Popup();
  }
  togglePopup() {
    return this;
  }
  getElement() {
    return this.el;
  }
  setRotation() {
    return this;
  }
  setDraggable() {
    return this;
  }
  setOffset() {
    return this;
  }
}

class Popup extends Evented {
  el = document.createElement('div');
  setLngLat() {
    return this;
  }
  setHTML(h: string) {
    this.el.innerHTML = h;
    return this;
  }
  setText(t: string) {
    this.el.textContent = t;
    return this;
  }
  setDOMContent(n: Node) {
    this.el.replaceChildren(n);
    return this;
  }
  addTo(m: FakeMap) {
    m.getContainer().appendChild(this.el);
    return this;
  }
  remove() {
    this.el.remove();
    return this;
  }
  isOpen() {
    return true;
  }
  getElement() {
    return this.el;
  }
  setOffset() {
    return this;
  }
  addClassName() {
    return this;
  }
}

class LngLat {
  constructor(
    public lng: number,
    public lat: number,
  ) {}
  toArray() {
    return [this.lng, this.lat];
  }
  static convert(a: [number, number]) {
    return new LngLat(a[0], a[1]);
  }
}
class LngLatBounds {
  constructor(
    public sw: unknown = [0, 0],
    public ne: unknown = [0, 0],
  ) {}
  extend() {
    return this;
  }
  toArray() {
    return [this.sw, this.ne];
  }
  getCenter() {
    return new LngLat(0, 0);
  }
}
class MercatorCoordinate {
  constructor(
    public x = 0,
    public y = 0,
    public z = 0,
  ) {}
  static fromLngLat() {
    return new MercatorCoordinate(0.5, 0.5, 0);
  }
  meterInMercatorCoordinateUnits() {
    return 1e-7;
  }
  toLngLat() {
    return new LngLat(this.x * 360 - 180, 0);
  }
  toAltitude() {
    return this.z;
  }
}

const maplibre = {
  Map: FakeMap,
  Marker,
  Popup,
  LngLat,
  LngLatBounds,
  MercatorCoordinate,
  NavigationControl: Control,
  GeolocateControl: Control,
  ScaleControl: Control,
  FullscreenControl: Control,
  AttributionControl: Control,
  GlobeControl: Control,
  TerrainControl: Control,
  LogoControl: Control,
  setWorkerUrl() {},
  addProtocol() {},
  removeProtocol() {},
  prewarm() {},
  getVersion: () => '6.16.0',
  config: {},
};
export default maplibre;
