'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Search } from '@/components/site/Icons';

export interface PaletteItem {
  label: string;
  group: string;
  keywords?: string;
  run: () => void;
}

/** ⌘K palette: fuzzy-ish search over every Studio option and action. */
export function CommandPalette({ open, onClose, items }: { open: boolean; onClose: () => void; items: PaletteItem[] }) {
  const [q, setQ] = useState('');
  const [i, setI] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLUListElement>(null);

  const results = useMemo(() => {
    const terms = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!terms.length) return items;
    return items.filter((it) => {
      const hay = `${it.label} ${it.group} ${it.keywords ?? ''}`.toLowerCase();
      return terms.every((t) => hay.includes(t));
    });
  }, [q, items]);

  useEffect(() => {
    if (!open) return;
    setQ('');
    setI(0);
    const t = window.setTimeout(() => input.current?.focus(), 0);
    return () => window.clearTimeout(t);
  }, [open]);
  useEffect(() => setI(0), [q]);
  useEffect(() => {
    list.current?.querySelector<HTMLElement>(`[data-i="${i}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [i]);

  if (!open) return null;
  const pick = (it?: PaletteItem) => {
    if (!it) return;
    onClose();
    it.run();
  };
  return (
    <div className="ml-spal" role="presentation" onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="ml-spal__box" role="dialog" aria-modal="true" aria-label="Search options">
        <label className="ml-spal__field">
          <Search size={16} />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search options and actions…"
            role="combobox"
            aria-expanded="true"
            aria-controls="spal-list"
            aria-activedescendant={results[i] ? `spal-${i}` : undefined}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setI((n) => Math.min(n + 1, results.length - 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setI((n) => Math.max(n - 1, 0));
              } else if (e.key === 'Enter') {
                e.preventDefault();
                pick(results[i]);
              } else if (e.key === 'Escape') {
                e.preventDefault();
                onClose();
              }
            }}
          />
          <kbd>esc</kbd>
        </label>
        <ul ref={list} id="spal-list" className="ml-spal__list" role="listbox" aria-label="Results">
          {results.length === 0 && <li className="ml-spal__empty">No matching option</li>}
          {results.map((it, n) => (
            <li
              key={`${n}-${it.group}-${it.label}`}
              id={`spal-${n}`}
              data-i={n}
              role="option"
              aria-selected={n === i}
              onPointerMove={() => setI(n)}
              onClick={() => pick(it)}
            >
              <span>{it.label}</span>
              <em>{it.group}</em>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
