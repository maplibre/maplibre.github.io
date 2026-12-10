/**
 * The one object Studio() hands to its two halves, StudioPanel (the option tabs) and StudioStage
 * (the device preview and its toolbar): the config, the state Studio() and its hooks hold, and the
 * handlers the halves call. Type-only module.
 */
import type { Dispatch, KeyboardEvent, RefObject, SetStateAction } from 'react';
import type { MapStatus } from '@/lib/hooks';
import type { MLMap } from '@/lib/maplibre';
import type { Camera, ControlId, StudioConfig, Target } from './codegen';
import type { Form, Frame, Platform, STYLES, Tab } from './config';
import type { DEVICES } from './devices';
import type { useHistory } from './useHistory';

type Setter<T> = Dispatch<SetStateAction<T>>;

export interface StudioState {
  /** The current config (what the preview shows and the code is generated from). */
  c: StudioConfig;
  history: ReturnType<typeof useHistory<StudioConfig>>;
  map: MLMap | null;

  /* ---------- Option panel ---------- */
  tab: Tab;
  setTab: Setter<Tab>;
  /** Arrow keys, Home and End move between tabs. */
  onTabsKey: (e: KeyboardEvent) => void;
  paneRef: RefObject<HTMLDivElement | null>;
  /** Reset only the options owned by one tab. */
  resetTab: (t: Tab) => void;
  /** Merge `v` into the object option `k`. */
  set: <K extends keyof StudioConfig>(k: K, v: Partial<StudioConfig[K]>) => void;
  /** Replace option `k` with `v`. */
  val: <K extends keyof StudioConfig>(k: K, v: StudioConfig[K]) => void;
  setCtl: (id: ControlId, v: Partial<StudioConfig['controls'][ControlId]>) => void;

  // Style picker
  styleMenu: boolean;
  setStyleMenu: Setter<boolean>;
  styleMenuRef: RefObject<HTMLDivElement | null>;
  /** The listed style in use, or undefined for a custom URL. */
  current: (typeof STYLES)[number] | undefined;
  /** The custom-URL field is shown. */
  customMode: boolean;
  custom: boolean;
  setCustom: Setter<boolean>;
  pickStyle: (url: string) => void;
  styleDraft: string;
  setStyleDraft: Setter<string>;
  styleErr: string;
  /** A pasted style URL is being checked. */
  styleBusy: boolean;
  applyStyle: () => void;

  // Camera
  /** The start-point chip that matches the camera, or null once the visitor moves the map. */
  preset: string | null;
  goTo: (label: string, cam: Camera) => void;
  nudge: (k: 'zoom' | 'pitch' | 'bearing', v: number) => void;
  playFlyIn: () => void;
  captureBounds: () => void;

  // Controls list
  /** The control whose options are expanded. */
  open: ControlId | null;
  setOpen: Setter<ControlId | null>;
  /** The control being dragged to a new place in the order. */
  dragId: ControlId | null;
  setDragId: Setter<ControlId | null>;
  moveCtl: (from: ControlId, to: ControlId) => void;
  stepCtl: (id: ControlId, dir: -1 | 1) => void;

  /* ---------- Stage ---------- */
  device: Platform;
  pickDevice: (d: (typeof DEVICES)[number]) => void;
  form: Form;
  pickForm: (f: Form) => void;
  landscape: boolean;
  setLandscape: Setter<boolean>;
  /** The frame drawn around the preview, from `device` and `form`. */
  frame: Frame;
  target: Target;
  moreMenu: boolean;
  setMoreMenu: Setter<boolean>;
  moreRef: RefObject<HTMLDivElement | null>;
  tplMenu: boolean;
  setTplMenu: Setter<boolean>;
  tplRef: RefObject<HTMLDivElement | null>;
  applyTemplate: (id: string) => void;
  setPalette: Setter<boolean>;
  shared: boolean;
  share: () => void;
  reset: () => void;
  codeOpen: boolean;
  setCodeOpen: Setter<boolean>;
  /** The URL hash shown in the browser frame. */
  hash: string;
  /** The device screen and the map container inside it. */
  screen: RefObject<HTMLDivElement | null>;
  container: RefObject<HTMLDivElement | null>;
  status: MapStatus;
  /** Set while the map is held for a data-saving visitor: loads it on request. */
  load: (() => void) | undefined;
  /** A new style is loading. */
  restyling: boolean;
  /** The click-log toast text, or '' when hidden. */
  clickLog: string;
}
