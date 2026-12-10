'use client';

import type { ReactNode } from 'react';
import type { Position } from './codegen';
import { POSITIONS } from './config';

/* ---------- UI atoms ---------- */

export function Switch({
  on,
  onChange,
  label,
  disabled,
}: {
  on: boolean;
  onChange: (v: boolean) => void;
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-label={label}
      className="ml-studio__switch"
      disabled={disabled}
      onClick={() => onChange(!on)}
    >
      <span aria-hidden />
    </button>
  );
}

export const AllTag = () => (
  <em className="ml-studio__web ml-studio__all" title="Available in GL JS and the native SDKs">
    All
  </em>
);

export const WebTag = () => (
  <em className="ml-studio__web" title="Generated for GL JS only">
    Web
  </em>
);

export function Toggle({
  on,
  onChange,
  children,
  web,
  note,
  disabled,
}: {
  on: boolean;
  onChange: (v: boolean) => void;
  children: string;
  web?: boolean;
  note?: string;
  disabled?: boolean;
}) {
  return (
    <div className="ml-studio__row" data-disabled={disabled || undefined}>
      <Switch on={on} onChange={onChange} label={children} disabled={disabled} />
      <span>
        {children}
        {web && <WebTag />}
        {note && <em className="ml-studio__note">{note}</em>}
      </span>
    </div>
  );
}

export function Corners({ value, onChange, label }: { value: Position; onChange: (p: Position) => void; label: string }) {
  // Arrow keys move between corners (WAI-ARIA radio group); only the checked corner is tabbable.
  const onKey = (e: React.KeyboardEvent) => {
    const i = POSITIONS.indexOf(value);
    const map: Record<string, number> = { ArrowLeft: i ^ 1, ArrowRight: i ^ 1, ArrowUp: i ^ 2, ArrowDown: i ^ 2 };
    if (!(e.key in map)) return;
    e.preventDefault();
    const next = POSITIONS[map[e.key]];
    onChange(next);
    (e.currentTarget.querySelector(`[data-pos="${next}"]`) as HTMLElement | null)?.focus();
  };
  return (
    <div className="ml-studio__corners" role="radiogroup" aria-label={`${label} position`} onKeyDown={onKey}>
      {POSITIONS.map((p) => (
        <button
          key={p}
          type="button"
          role="radio"
          aria-checked={value === p}
          tabIndex={value === p ? 0 : -1}
          data-pos={p}
          aria-label={p.replace('-', ' ')}
          title={p}
          onClick={() => onChange(p)}
        />
      ))}
    </div>
  );
}

export function Seg<T extends string | number>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { v: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className="ml-segmented ml-studio__seg" role="group" aria-label={label}>
      {options.map((o) => (
        <button key={String(o.v)} type="button" aria-pressed={value === o.v} onClick={() => onChange(o.v)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Check({
  on,
  onChange,
  children,
  disabled,
}: {
  on: boolean;
  onChange: (v: boolean) => void;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <label className="ml-studio__check" data-disabled={disabled || undefined}>
      <input type="checkbox" checked={on} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      {children}
    </label>
  );
}

export function Range({
  label,
  value,
  min,
  max,
  step,
  onChange,
  fmt,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  fmt?: (v: number) => string;
}) {
  return (
    <label className="ml-studio__range">
      <span>{label}</span>
      <input type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
      <output>{fmt ? fmt(value) : value}</output>
    </label>
  );
}
