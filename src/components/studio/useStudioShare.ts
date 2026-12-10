/**
 * Share links for the Studio: a config arrives in `?studio=<encoded config>` (read once, on mount) and
 * "Copy share link" writes the current config into such a link. Plain module (no 'use client'): it is
 * bundled with the Studio island that calls it; Studio() calls it at a fixed point, which fixes its effects' order.
 * The refs and setters passed in never change identity, so listing them as effect dependencies
 * never re-runs an effect.
 */
import { useEffect, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from 'react';
import type { MLMap } from '@/lib/maplibre';
import { decodeConfig, encodeConfig } from './share';
import type { Camera, StudioConfig } from './codegen';

interface Options {
  map: MLMap | null;
  /** Always the latest config; the link is built from it when the visitor asks. */
  cRef: RefObject<StudioConfig>;
  setC: (next: StudioConfig) => void;
  /** Keeps the style URL field in step with a loaded config. */
  setStyleDraft: Dispatch<SetStateAction<string>>;
  setPreset: Dispatch<SetStateAction<string | null>>;
}

/**
 * Loads a shared config once and moves the map to its camera when the map exists. Returns `share`,
 * which copies a link (or prompts with it when the clipboard is refused), and `shared`, set true by a
 * copy and back to false 1.8 s after it (each copy starts its own timer, so the earliest one ends it).
 */
export function useStudioShare({ map, cRef, setC, setStyleDraft, setPreset }: Options) {
  const pendingCam = useRef<Camera | null>(null);
  useEffect(() => {
    const v = new URLSearchParams(window.location.search).get('studio');
    const cfg = v && decodeConfig(v);
    if (!cfg) return;
    setC(cfg);
    setStyleDraft(cfg.style);
    setPreset(null);
    pendingCam.current = cfg.camera;
  }, [setC, setStyleDraft, setPreset]);
  useEffect(() => {
    if (map && pendingCam.current) {
      map.jumpTo(pendingCam.current);
      pendingCam.current = null;
    }
  }, [map]);
  const [shared, setShared] = useState(false);
  const share = async () => {
    const url = `${window.location.origin}${window.location.pathname}?studio=${encodeConfig(cRef.current)}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      window.prompt('Copy this link', url);
    }
    setShared(true);
    window.setTimeout(() => setShared(false), 1800);
  };

  return { shared, share };
}
