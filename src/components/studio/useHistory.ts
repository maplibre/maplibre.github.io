'use client';

import { useCallback, useRef, useState } from 'react';

/** Undo/redo stacks plus when the last step was recorded (for coalescing). */
export interface History<T> {
  past: T[];
  future: T[];
  lastPush: number;
}

/** At most this many undo steps are kept. */
export const HISTORY_LIMIT = 100;

/**
 * Records a change from `cur` to `value` at time `now`. Returns false (and changes nothing) when the
 * value is the same. Changes within `coalesceMs` of the last one merge into a single undo step; any
 * new change clears the redo stack.
 */
export function recordChange<T>(h: History<T>, cur: T, value: T, now: number, coalesceMs: number): boolean {
  if (JSON.stringify(value) === JSON.stringify(cur)) return false;
  if (now - h.lastPush > coalesceMs || h.past.length === 0) {
    h.past.push(cur);
    if (h.past.length > HISTORY_LIMIT) h.past.shift();
  }
  h.lastPush = now;
  h.future = [];
  return true;
}

/** Undo (-1) or redo (1) from `cur`: the value to show, or undefined when there is nothing to step to. */
export function stepHistory<T>(h: History<T>, cur: T, dir: -1 | 1): T | undefined {
  const from = dir < 0 ? h.past : h.future;
  const to = dir < 0 ? h.future : h.past;
  const value = from.pop();
  if (value === undefined) return undefined;
  to.push(cur);
  h.lastPush = 0; // the next edit after an undo/redo always starts a new step
  return value;
}

/**
 * Config state with undo/redo. Rapid changes (a slider drag, typing) within `coalesceMs` merge into
 * one history step. `lastFromHistory` tells the caller an undo/redo just happened, so it can sync
 * things the config doesn't drive directly (e.g. the map camera).
 */
export function useHistory<T>(initial: T, coalesceMs = 600) {
  const [present, setPresent] = useState(initial);
  const hist = useRef<History<T>>({ past: [], future: [], lastPush: 0 });
  const presentRef = useRef(present);
  presentRef.current = present;
  const lastFromHistory = useRef(false);
  const [, force] = useState(0);

  const set = useCallback(
    (next: T | ((p: T) => T)) => {
      const cur = presentRef.current;
      const value = typeof next === 'function' ? (next as (p: T) => T)(cur) : next;
      if (!recordChange(hist.current, cur, value, Date.now(), coalesceMs)) return;
      lastFromHistory.current = false;
      presentRef.current = value;
      setPresent(value);
    },
    [coalesceMs],
  );

  const step = useCallback((dir: -1 | 1) => {
    const value = stepHistory(hist.current, presentRef.current, dir);
    if (value === undefined) return;
    lastFromHistory.current = true;
    presentRef.current = value;
    setPresent(value);
    force((n) => n + 1);
  }, []);

  const clear = useCallback(() => {
    hist.current.past = [];
    hist.current.future = [];
    force((n) => n + 1);
  }, []);

  return {
    value: present,
    set,
    undo: () => step(-1),
    redo: () => step(1),
    canUndo: hist.current.past.length > 0,
    canRedo: hist.current.future.length > 0,
    clear,
    lastFromHistory,
  };
}
