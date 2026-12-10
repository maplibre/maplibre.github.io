'use client';

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef, useState, type MutableRefObject } from 'react';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import gsap from 'gsap';
import { mapLayers } from '@/content/layers';
import type { SceneCapture, BuildingShape } from './capture';

const W = 4;
/**
 * One vertical scale for everything that stands on the ground (terrain, roads, building footprints
 * and the buildings), so the layers agree: a building on a hill stands on that hill.
 */
const VZ = 1.6;

/** Ground height (metres) at a point in normalised scene space, from the captured elevation grid. */
/**
 * Drag-to-rotate camera controls (three-stdlib's OrbitControls, the same class drei wraps): no pan
 * or zoom, one finger scrolls the page and two rotate, damped, kept above the ground.
 */
function Orbit({ controlsRef }: { controlsRef: { current: OrbitControlsImpl | null } }) {
  const { camera, gl, set } = useThree();
  useEffect(() => {
    const c = new OrbitControlsImpl(camera, gl.domElement);
    Object.assign(c, {
      enablePan: false,
      enableZoom: false,
      enableDamping: true,
      dampingFactor: 0.08,
      minDistance: 3,
      maxDistance: 20,
      maxPolarAngle: Math.PI * 0.49,
      autoRotateSpeed: 0.6,
    });
    c.touches = { ONE: -1 as unknown as THREE.TOUCH, TWO: THREE.TOUCH.ROTATE };
    controlsRef.current = c;
    set({ controls: c as unknown as THREE.EventDispatcher<object> });
    return () => {
      c.dispose();
      controlsRef.current = null;
    };
  }, [camera, gl, set, controlsRef]);
  useFrame(() => controlsRef.current?.update());
  return null;
}

function groundAt(elevation: SceneCapture['elevation'], u: number, v: number) {
  const { grid, n } = elevation;
  const x = Math.min(n - 1, Math.max(0, u * (n - 1)));
  const y = Math.min(n - 1, Math.max(0, v * (n - 1)));
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = Math.min(n - 1, x0 + 1);
  const y1 = Math.min(n - 1, y0 + 1);
  const fx = x - x0;
  const fy = y - y0;
  const top = grid[y0 * n + x0] * (1 - fx) + grid[y0 * n + x1] * fx;
  const bottom = grid[y1 * n + x0] * (1 - fx) + grid[y1 * n + x1] * fx;
  return top * (1 - fy) + bottom * fy;
}
const DEFAULT_CAM = new THREE.Vector3(7.5, 6.4, 8.9);
const FOV = 30;
const TOP_DOWN_DIST = (W / 2 / Math.tan(((FOV / 2) * Math.PI) / 180)) * 1.02;

export interface SceneState {
  explode: number;
  assembly: number;
}

export interface CameraApi {
  reset: () => void;
  zoom: (factor: number) => void;
  setAutoRotate: (on: boolean) => void;
  toTopDown: (duration: number) => Promise<void>;
  fromTopDown: (duration: number) => void;
}

interface Props {
  capture: SceneCapture;
  state: MutableRefObject<SceneState>;
  selected: number | null;
  onSelect: (i: number | null) => void;
  showLabels: boolean;
  /** DOM labels (rendered outside the canvas) positioned next to each layer every frame. */
  labelRefs?: MutableRefObject<(HTMLDivElement | null)[]>;
  reduced: boolean;
}

const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (t: number) => Math.min(1, Math.max(0, t));

function useTexture(canvas: HTMLCanvasElement) {
  return useMemo(() => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [canvas]);
}

/** Merges real building footprints into one extruded mesh, yielding to keep the main thread responsive. */
async function buildBuildings(
  shapes: BuildingShape[],
  unitsPerMeter: number,
  elevation: SceneCapture['elevation'],
): Promise<THREE.BufferGeometry | null> {
  const geoms: THREE.BufferGeometry[] = [];
  const low = new THREE.Color('#dfe8f5');
  const mid = new THREE.Color('#95befa');
  const high = new THREE.Color('#285daa');
  const tmp = new THREE.Color();
  const H = VZ * unitsPerMeter;
  for (let i = 0; i < shapes.length; i++) {
    const s = shapes[i];
    try {
      const toV = ([u, v]: [number, number]) => new THREE.Vector2((u - 0.5) * W, -(v - 0.5) * W);
      const shape = new THREE.Shape(s.rings[0].map(toV));
      for (const hole of s.rings.slice(1)) shape.holes.push(new THREE.Path(hole.map(toV)));
      const depth = Math.max(0.004, (s.height - s.base) * H);
      const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 1 });
      g.rotateX(-Math.PI / 2);
      // Stand the building on the ground under it (the lowest point of its footprint, so it never floats)
      const ground = Math.min(...s.rings[0].map(([u, v]) => groundAt(elevation, u, v)));
      g.translate(0, (ground + s.base) * H, 0);
      g.deleteAttribute('uv');
      const k = Math.min(1, s.height / 160);
      tmp
        .copy(low)
        .lerp(mid, Math.min(1, k * 2))
        .lerp(high, Math.max(0, k * 2 - 1));
      const n = g.getAttribute('position').count;
      const colors = new Float32Array(n * 3);
      for (let j = 0; j < n; j++) tmp.toArray(colors, j * 3);
      g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geoms.push(g.index ? g.toNonIndexed() : g);
    } catch {
      /* skip degenerate footprints */
    }
    if (i % 300 === 299) await new Promise((r) => setTimeout(r, 0));
  }
  if (!geoms.length) return null;
  const merged = mergeGeometries(geoms, false);
  geoms.forEach((g) => g.dispose());
  return merged;
}

function Frame({
  color,
  y,
  matRef,
}: {
  color: string;
  y: number;
  matRef: (m: (THREE.Material & { opacity: number }) | null) => void;
}) {
  const geom = useMemo(() => {
    const h = W / 2;
    const pts = [
      new THREE.Vector3(-h, 0, -h),
      new THREE.Vector3(h, 0, -h),
      new THREE.Vector3(h, 0, h),
      new THREE.Vector3(-h, 0, h),
    ];
    return new THREE.BufferGeometry().setFromPoints(pts);
  }, []);
  return (
    <lineLoop geometry={geom} position={[0, y, 0]}>
      <lineBasicMaterial
        ref={(m) => {
          if (m) m.userData.baseOpacity = 0.55;
          matRef(m);
        }}
        color={color}
        transparent
      />
    </lineLoop>
  );
}

const MapStack = forwardRef<CameraApi, Props>(function MapStack({ capture, state, selected, onSelect, reduced, labelRefs }, ref) {
  const groups = useRef<(THREE.Group | null)[]>([]);
  const mats = useRef<(THREE.Material & { opacity: number })[][]>(mapLayers.map(() => []));
  const anchor = useMemo(() => new THREE.Vector3(), []);
  const selAmt = useRef(0);
  const controls = useRef<OrbitControlsImpl | null>(null);
  const { camera, size } = useThree();
  const [buildingGeom, setBuildingGeom] = useState<THREE.BufferGeometry | null>(null);

  const unitsPerMeter = W / (capture.textures.data.width * capture.metersPerPixel);

  const tex = {
    data: useTexture(capture.textures.data),
    style: useTexture(capture.textures.style),
    terrain: useTexture(capture.textures.terrain),
    roads: useTexture(capture.textures.roads),
    buildings: useTexture(capture.textures.buildings),
    labels: useTexture(capture.textures.labels),
    controls: useTexture(capture.textures.controls),
  };

  const terrainGeom = useMemo(() => {
    const { grid, n } = capture.elevation;
    const g = new THREE.PlaneGeometry(W, W, n - 1, n - 1);
    g.rotateX(-Math.PI / 2);
    const pos = g.getAttribute('position');
    const scale = unitsPerMeter * VZ;
    for (let k = 0; k < pos.count; k++) pos.setY(k, grid[k] * scale);
    pos.needsUpdate = true;
    g.computeVertexNormals();
    return g;
  }, [capture, unitsPerMeter]);

  const planeGeom = useMemo(() => new THREE.PlaneGeometry(W, W).rotateX(-Math.PI / 2), []);

  useEffect(() => {
    let alive = true;
    buildBuildings(capture.buildings, unitsPerMeter, capture.elevation).then((g) => alive && setBuildingGeom(g));
    return () => {
      alive = false;
    };
  }, [capture, unitsPerMeter]);

  useEffect(() => () => buildingGeom?.dispose(), [buildingGeom]);

  // The framing is tuned for a landscape canvas. When the canvas gets narrower (e.g. the layer
  // details panel takes the right side), zoom the lens out so the whole stack still fits.
  useEffect(() => {
    const cam = camera as THREE.PerspectiveCamera;
    const aspect = size.width / Math.max(1, size.height);
    const FIT_ASPECT = 1.35;
    cam.zoom = aspect < FIT_ASPECT ? Math.max(0.45, aspect / FIT_ASPECT) : 1;
    cam.updateProjectionMatrix();
  }, [camera, size.width, size.height]);

  // Never trap page scrolling: wheel zoom is off and one-finger vertical pans scroll the page.
  const { gl } = useThree();
  useEffect(() => {
    const id = window.setTimeout(() => (gl.domElement.style.touchAction = 'pan-y'), 0);
    return () => window.clearTimeout(id);
  }, [gl]);

  useImperativeHandle(ref, () => ({
    reset() {
      const c = controls.current;
      gsap.to(camera.position, {
        x: DEFAULT_CAM.x,
        y: DEFAULT_CAM.y,
        z: DEFAULT_CAM.z,
        duration: reduced ? 0 : 1.1,
        ease: 'power3.inOut',
        onUpdate: () => c?.update(),
      });
      if (c) gsap.to(c.target, { x: 0, y: 0, z: 0, duration: reduced ? 0 : 1.1, ease: 'power3.inOut' });
    },
    zoom(factor) {
      const c = controls.current;
      const target = c?.target ?? new THREE.Vector3();
      const next = camera.position.clone().sub(target).multiplyScalar(factor);
      const len = THREE.MathUtils.clamp(next.length(), 3, 20);
      next.setLength(len).add(target);
      gsap.to(camera.position, {
        x: next.x,
        y: next.y,
        z: next.z,
        duration: reduced ? 0 : 0.5,
        ease: 'power2.out',
        onUpdate: () => c?.update(),
      });
    },
    setAutoRotate(on) {
      if (controls.current) controls.current.autoRotate = on;
    },
    toTopDown(duration) {
      return new Promise<void>((resolve) => {
        const c = controls.current;
        if (c) {
          c.autoRotate = false;
          gsap.to(c.target, { x: 0, y: 0, z: 0, duration });
        }
        gsap.to(camera.position, {
          x: 0,
          y: TOP_DOWN_DIST,
          z: 0.0001,
          duration,
          ease: 'power3.inOut',
          onUpdate: () => c?.update(),
          onComplete: () => resolve(),
        });
      });
    },
    fromTopDown(duration) {
      const c = controls.current;
      gsap.to(camera.position, {
        x: DEFAULT_CAM.x,
        y: DEFAULT_CAM.y,
        z: DEFAULT_CAM.z,
        duration,
        ease: 'power3.inOut',
        onUpdate: () => c?.update(),
      });
    },
  }));

  useFrame((_, dt) => {
    const { explode, assembly } = state.current;
    const target = selected === null ? 0 : 1;
    selAmt.current += (target - selAmt.current) * Math.min(1, dt * 6);
    const sa = selAmt.current;
    const gap = 0.05 + 0.78 * smooth(clamp01(explode));
    mapLayers.forEach((_, i) => {
      const g = groups.current[i];
      if (!g) return;
      const arrive = smooth(clamp01(assembly - i));
      let y = (i - 3) * gap + (1 - arrive) * 2.4;
      let opacity = arrive;
      let scale = 1;
      if (selected !== null) {
        if (i === selected) {
          y += 0.3 * sa;
          scale = 1 + 0.06 * sa;
        } else {
          y += (i > selected ? 0.55 : -0.25) * sa;
          opacity *= 1 - 0.85 * sa;
        }
      }
      g.position.y = y;
      g.scale.setScalar(scale);
      g.visible = opacity > 0.01;
      for (const m of mats.current[i]) m.opacity = opacity * ((m.userData.baseOpacity as number | undefined) ?? 1);
      const label = labelRefs?.current[i];
      if (label) {
        const lo = opacity * smooth(clamp01((explode - 0.45) / 0.4));
        // Project the layer's right-hand corner to screen space and pin the DOM label there.
        anchor.set(W / 2 + 0.12, 0, -W / 2);
        g.localToWorld(anchor).project(camera);
        const x = ((anchor.x + 1) / 2) * size.width;
        const y = ((1 - anchor.y) / 2) * size.height;
        label.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(0, -50%)`;
        label.style.opacity = String(lo);
        label.style.pointerEvents = lo > 0.3 ? 'auto' : 'none';
      }
    });
  });

  const reg = (i: number) => (m: (THREE.Material & { opacity: number }) | null) => {
    if (m && !mats.current[i].includes(m)) mats.current[i].push(m);
  };

  return (
    <>
      <ambientLight intensity={0.9} />
      <directionalLight position={[4, 8, 3]} intensity={1.6} />
      <directionalLight position={[-5, 3, -4]} intensity={0.5} color="#bcd4ff" />
      <Orbit controlsRef={controls} />

      {mapLayers.map((layer, i) => {
        const pick = (e: { stopPropagation: () => void }) => {
          e.stopPropagation();
          onSelect(selected === i ? null : i);
        };
        return (
          <group key={layer.id} ref={(el) => void (groups.current[i] = el)}>
            {layer.id === 'terrain' ? (
              <mesh geometry={terrainGeom} renderOrder={i} onClick={pick}>
                <meshStandardMaterial ref={reg(i)} map={tex.terrain} transparent roughness={0.95} side={THREE.DoubleSide} />
              </mesh>
            ) : (
              // Roads and building footprints lie on the same ground as the terrain; the 2D layers stay flat
              <mesh
                geometry={layer.id === 'roads' || layer.id === 'buildings' ? terrainGeom : planeGeom}
                renderOrder={i}
                onClick={pick}
              >
                <meshBasicMaterial
                  ref={reg(i)}
                  map={tex[layer.id]}
                  transparent
                  depthWrite={false}
                  side={THREE.DoubleSide}
                  toneMapped={false}
                />
              </mesh>
            )}
            {layer.id === 'buildings' && buildingGeom && (
              <mesh geometry={buildingGeom} renderOrder={i} onClick={pick}>
                <meshStandardMaterial ref={reg(i)} vertexColors transparent roughness={0.6} metalness={0.05} />
              </mesh>
            )}
            {layer.id !== 'terrain' && (
              <mesh geometry={planeGeom} position={[0, -0.002, 0]} renderOrder={i - 0.5}>
                <meshBasicMaterial
                  ref={(m) => {
                    if (m)
                      m.userData.baseOpacity =
                        layer.id === 'data' || layer.id === 'controls' || layer.id === 'labels' ? 0.18 : 0.06;
                    reg(i)(m);
                  }}
                  color={layer.id === 'data' ? '#0b2a22' : '#0e1a2e'}
                  transparent
                  depthWrite={false}
                  side={THREE.DoubleSide}
                />
              </mesh>
            )}
            <Frame color={layer.color} y={0} matRef={reg(i)} />
          </group>
        );
      })}
    </>
  );
});

export const ExplodedScene = forwardRef<CameraApi, Props>(function ExplodedScene(props, ref) {
  const labelRefs = useRef<(HTMLDivElement | null)[]>([]);
  return (
    <>
      <Canvas
        className="ml-xstack-canvas"
        camera={{ position: DEFAULT_CAM.toArray() as [number, number, number], fov: FOV, near: 0.1, far: 100 }}
        dpr={[1, 2]}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        onPointerMissed={() => props.onSelect(null)}
        aria-hidden
      >
        <MapStack ref={ref} {...props} labelRefs={labelRefs} />
      </Canvas>
      {props.showLabels && (
        <div className="ml-xstack-labels" aria-hidden>
          {mapLayers.map((layer, i) => (
            <div key={layer.id} ref={(el) => void (labelRefs.current[i] = el)} className="ml-xstack-label" style={{ opacity: 0 }}>
              <button
                type="button"
                onClick={() => props.onSelect(props.selected === i ? null : i)}
                data-active={props.selected === i}
                tabIndex={-1}
              >
                <span className="ml-xstack-label__num" style={{ color: layer.color }}>
                  {String(layer.index).padStart(2, '0')}
                </span>
                <span>{layer.title}</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </>
  );
});
