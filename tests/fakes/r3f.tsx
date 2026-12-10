// A stand-in for @react-three/fiber in jsdom tests (no WebGL): <Canvas> draws nothing (the scene
// needs a GPU), so the code around it (controls, fallbacks, capture) runs; useThree hands back a
// real three.js camera and scene with a fake renderer, and useFrame registers per-frame callbacks.
import { createContext, useContext, useEffect, useRef, type ReactNode } from 'react';
import * as THREE from 'three';

type Frame = (state: unknown, dt: number) => void;
const Ctx = createContext<Record<string, unknown> | null>(null);

function makeState() {
  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 1000);
  const scene = new THREE.Scene();
  const canvas = document.createElement('canvas');
  const gl = new Proxy(
    {
      domElement: canvas,
      capabilities: { getMaxAnisotropy: () => 1, isWebGL2: true },
      info: { render: {} },
      setPixelRatio() {},
      setSize() {},
    },
    { get: (t, k) => (k in t ? (t as Record<string | symbol, unknown>)[k] : () => undefined) },
  );
  return {
    camera,
    scene,
    gl,
    size: { width: 800, height: 600 },
    viewport: { width: 8, height: 6 },
    set() {},
    invalidate() {},
    clock: new THREE.Clock(),
    frames: new Set<Frame>(),
  };
}

export function Canvas({ children }: { children?: ReactNode }) {
  const state = useRef(makeState());
  useEffect(() => {
    const frames = state.current.frames as Set<Frame>;
    let raf = requestAnimationFrame(function tick() {
      for (const f of frames) f(state.current, 1 / 60);
      raf = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(raf);
  }, []);
  void children; // the 3D scene itself needs WebGL; its controls and fallbacks run outside
  return <div data-fake-canvas="" />;
}

export function useThree<T = Record<string, unknown>>(sel?: (s: Record<string, unknown>) => T) {
  const s = useContext(Ctx) ?? makeState();
  return (sel ? sel(s) : s) as T;
}
export function useFrame(fn: Frame) {
  const s = useContext(Ctx);
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    const frames = s?.frames as Set<Frame> | undefined;
    const f: Frame = (st, dt) => ref.current(st, dt);
    frames?.add(f);
    return () => void frames?.delete(f);
  }, [s]);
}
export const extend = () => {};
export const useLoader = () => null;
