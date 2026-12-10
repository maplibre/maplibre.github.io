/**
 * Small React hooks shared by the Studio's menus. Plain module (no 'use client'): it is bundled with
 * the Studio island that imports it.
 */
import { useEffect } from 'react';

/** Close a menu on a pointer press outside `ref`, or on Escape. */
export function useDismiss(open: boolean, ref: React.RefObject<HTMLElement | null>, setOpen: (v: boolean) => void) {
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', down);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('pointerdown', down);
      document.removeEventListener('keydown', key);
    };
  }, [open, ref, setOpen]);
}
