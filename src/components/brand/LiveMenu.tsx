'use client';

import { Fragment, useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import type { ModeId } from './ModeGrid';

export const OPTIONS = ['Liberty', 'Positron', 'Dark'] as const;
export type MenuOption = (typeof OPTIONS)[number];

/** A choice in a grouped menu; `unavailable` (the reason) shows it but does not let it be chosen. */
export interface MenuItem {
  value: string;
  label?: string;
  unavailable?: string;
}
export interface MenuGroup {
  heading: string;
  items: MenuItem[];
}

/**
 * A live dropdown menu (WAI-ARIA menu button): the button opens a menu of radio items on its
 * surface, optionally in labelled groups. Arrow keys move, Home and End jump, Enter or Space
 * chooses, Escape closes and returns focus to the button, and a click outside closes it.
 * Unavailable items stay in the list with their reason (aria-disabled), so people learn they exist.
 */
export function LiveMenu({
  mode,
  value: controlled,
  onChange,
  defaultOpen = true,
  options = OPTIONS,
  groups,
  label = 'Style',
  menuLabel = 'Base map style',
}: {
  mode: ModeId;
  /** The choices (default: the base-map styles). Ignored when `groups` is given. */
  options?: readonly string[];
  /** Grouped choices, each group with a heading. */
  groups?: MenuGroup[];
  /** The button reads "{label}: {value}". */
  label?: string;
  /** The menu's accessible name. */
  menuLabel?: string;
  /** The chosen option, when a parent owns it (e.g. a map's style). */
  value?: string;
  onChange?: (v: string) => void;
  /** Open at load, so a static example shows the menu. */
  defaultOpen?: boolean;
}) {
  const id = useId();
  const all: (MenuItem & { group?: string })[] = groups
    ? groups.flatMap((g) => g.items.map((it) => ({ ...it, group: g.heading })))
    : options.map((o) => ({ value: o }));
  const values = all.map((it) => it.value);
  const [open, setOpen] = useState(defaultOpen);
  const [own, setOwn] = useState<string>(values.includes('Positron') ? 'Positron' : values[0]);
  const value = controlled ?? own;
  const setValue = (v: string) => {
    setOwn(v);
    onChange?.(v);
  };
  const [active, setActive] = useState(Math.max(0, values.indexOf(value)));
  const button = useRef<HTMLButtonElement>(null);
  const items = useRef<(HTMLButtonElement | null)[]>([]);
  const wrap = useRef<HTMLDivElement>(null);
  // Focus moves into the menu only when the visitor opened it, not for the open-at-load example.
  const focusOnOpen = useRef(false);
  const current = all.find((it) => it.value === value);

  useEffect(() => {
    if (open && focusOnOpen.current) items.current[active]?.focus();
  }, [open, active]);

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  const openAt = (i: number) => {
    focusOnOpen.current = true;
    setActive(Math.max(0, i));
    setOpen(true);
  };
  const choose = (i: number) => {
    if (all[i].unavailable) return;
    setValue(all[i].value);
    setOpen(false);
    button.current?.focus();
  };
  const onButtonKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openAt(values.indexOf(value));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      openAt(values.length - 1);
    }
  };
  const onMenuKey = (e: KeyboardEvent) => {
    const last = values.length - 1;
    const move: Record<string, number> = {
      ArrowDown: active === last ? 0 : active + 1,
      ArrowUp: active === 0 ? last : active - 1,
      Home: 0,
      End: last,
    };
    if (e.key in move) {
      e.preventDefault();
      focusOnOpen.current = true;
      setActive(move[e.key]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setOpen(false);
      button.current?.focus();
    } else if (e.key === 'Tab') {
      setOpen(false);
    }
  };

  const item = (it: MenuItem, i: number) => (
    <button
      key={it.value}
      ref={(el) => {
        items.current[i] = el;
      }}
      type="button"
      role="menuitemradio"
      aria-checked={value === it.value}
      aria-disabled={it.unavailable ? true : undefined}
      tabIndex={i === active ? 0 : -1}
      className="ml-ms-menu__item"
      onClick={() => choose(i)}
      onMouseEnter={() => setActive(i)}
    >
      <span className="ml-ms-menu__text">
        {it.label ?? it.value}
        {it.unavailable && <small>{it.unavailable}</small>}
      </span>
      {value === it.value && (
        <svg
          viewBox="0 0 16 16"
          width="14"
          height="14"
          aria-hidden
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m3.5 8.5 3 3 6-7" />
        </svg>
      )}
    </button>
  );

  let index = 0;
  return (
    <div className="ml-ms-menu" ref={wrap}>
      <button
        ref={button}
        type="button"
        className="ml-ms-menu__button"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={`${id}-menu`}
        onClick={() => (open ? setOpen(false) : openAt(values.indexOf(value)))}
        onKeyDown={onButtonKey}
      >
        {label}: {current?.label ?? value}
        <svg
          viewBox="0 0 16 16"
          width="14"
          height="14"
          aria-hidden
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m4 6 4 4 4-4" />
        </svg>
      </button>
      {open && (
        <div
          id={`${id}-menu`}
          role="menu"
          aria-label={menuLabel}
          className="ml-ms-menu__list"
          data-grouped={groups ? true : undefined}
          data-surface={mode}
          onKeyDown={onMenuKey}
        >
          {groups
            ? groups.map((g, gi) => (
                <Fragment key={g.heading}>
                  <div role="group" aria-labelledby={`${id}-g${gi}`} className="ml-ms-menu__group">
                    <p id={`${id}-g${gi}`} className="ml-ms-menu__heading">
                      {g.heading}
                    </p>
                    {g.items.map((it) => item(it, index++))}
                  </div>
                </Fragment>
              ))
            : all.map((it, i) => item(it, i))}
        </div>
      )}
    </div>
  );
}
