import type { KeyboardEvent } from 'react';

/**
 * The tab a key moves to in a tablist of `n` tabs (WAI-ARIA tabs pattern): arrows step and wrap,
 * Home and End jump to the ends. `null` for any other key.
 */
export function nextTab(key: string, i: number, n: number): number | null {
  if (key === 'ArrowRight' || key === 'ArrowDown') return (i + 1) % n;
  if (key === 'ArrowLeft' || key === 'ArrowUp') return (i - 1 + n) % n;
  if (key === 'Home') return 0;
  if (key === 'End') return n - 1;
  return null;
}

/**
 * Keyboard handler for a tablist whose tabs carry ids `${idPrefix}-${index}`: selects the tab the
 * key moves to and focuses it.
 */
export function onTabKeys(e: KeyboardEvent, i: number, n: number, select: (i: number) => void, idPrefix: string) {
  const to = nextTab(e.key, i, n);
  if (to === null) return;
  e.preventDefault();
  select(to);
  document.getElementById(`${idPrefix}-${to}`)?.focus();
}

/** Props for tab `i` of a tablist: id, roving tabindex, selection and the panel it controls. */
export const tabProps = (idPrefix: string, i: number, active: number, panelId: string) => ({
  id: `${idPrefix}-${i}`,
  role: 'tab' as const,
  'aria-selected': i === active,
  'aria-controls': panelId,
  tabIndex: i === active ? 0 : -1,
});
