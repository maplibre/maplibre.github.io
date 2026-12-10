'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { highlight } from '@/components/site/CodeBlock';
import { Copy, Download } from '@/components/site/Icons';
import { track } from '@/lib/analytics';

/**
 * Code view for the Studio: line by line, so lines that just changed flash briefly, and clicking a
 * line jumps to the option that produced it (`onLocate`). Copy and Download act on the whole file.
 */
export function StudioCode({
  code,
  lang,
  file,
  onLocate,
  extra,
}: {
  code: string;
  lang: string;
  file: string;
  onLocate: (line: string) => boolean;
  extra?: React.ReactNode;
}) {
  const lines = useMemo(() => code.replace(/\n$/, '').split('\n'), [code]);
  const html = useMemo(() => lines.map((l) => highlight(l, lang) || '&#8203;'), [lines, lang]);
  const prev = useRef<string[] | null>(null);
  const [changed, setChanged] = useState<Set<number>>(new Set());
  const [copied, setCopied] = useState(false);
  const pre = useRef<HTMLPreElement>(null);

  // Flash lines that weren't in the previous version, and bring the first one into view.
  useEffect(() => {
    const before = prev.current;
    prev.current = lines;
    if (!before) return;
    const pool = new Map<string, number>();
    for (const l of before) pool.set(l, (pool.get(l) ?? 0) + 1);
    const fresh = new Set<number>();
    lines.forEach((l, i) => {
      const n = pool.get(l) ?? 0;
      if (n > 0) pool.set(l, n - 1);
      else if (l.trim()) fresh.add(i);
    });
    setChanged(fresh);
    if (fresh.size) {
      const first = Math.min(...fresh);
      pre.current?.querySelector<HTMLElement>(`[data-line="${first}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    const t = window.setTimeout(() => setChanged(new Set()), 1800);
    return () => window.clearTimeout(t);
  }, [lines]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      track('studio:code-copied', { file });
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked */
    }
  };
  const save = () => {
    track('studio:code-downloaded', { file });
    const url = URL.createObjectURL(new Blob([code], { type: 'text/plain;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: file });
    document.body.append(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="ml-code ml-scode">
      <div className="ml-code__bar">
        <span>{file}</span>
        {extra}
        <button type="button" className="ml-code__copy ml-code__dl" onClick={save} aria-label={`Download ${file}`}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Download /> <span className="ml-scode__lbl">Download</span>
          </span>
        </button>
        <button type="button" className="ml-code__copy" onClick={copy} aria-label={`Copy ${file}`}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Copy /> <span className="ml-scode__lbl">{copied ? 'Copied' : 'Copy'}</span>
          </span>
        </button>
      </div>
      <pre ref={pre} tabIndex={0} aria-label={`${file} source`}>
        <code>
          {html.map((h, i) => (
            <span
              key={i}
              data-line={i}
              className="ml-scode__line"
              data-changed={changed.has(i) || undefined}
              title="Show the option for this line"
              onClick={(e) => {
                if (onLocate(lines[i])) (e.currentTarget as HTMLElement).dataset.hit = '1';
              }}
              dangerouslySetInnerHTML={{ __html: h }}
            />
          ))}
        </code>
      </pre>
      <span className="ml-sr-only" aria-live="polite">
        {copied ? 'Copied to clipboard' : ''}
      </span>
    </div>
  );
}
