'use client';

import { useMemo, useState, type CSSProperties } from 'react';
import { Copy, Download } from './Icons';

const KEYWORDS =
  /\b(import|from|export|default|const|let|var|function|return|new|class|override|func|super|await|async|if|else|for|of|in|true|false|null|undefined|val|fun|dependencies|implementation|type|interface|extends|private|lateinit|void|final|self|guard|struct|throws)\b/g;

function escape(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** Tiny, dependency-free highlighter: comments, strings, numbers, keywords, JSON keys. */
export function highlight(code: string, lang: string) {
  if (lang === 'text') return escape(code);
  const out: string[] = [];
  const re =
    /(\/\/[^\n]*|#[^\n]*|<!--[\s\S]*?-->)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|(\b\d+(?:\.\d+)?\b)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  const kw = (s: string) => escape(s).replace(KEYWORDS, '<span class="ml-tok-k">$1</span>');
  while ((m = re.exec(code))) {
    // `#` is only a comment in shell-like languages.
    if (m[1] && m[1].startsWith('#') && !['bash', 'sh', 'yaml'].includes(lang)) {
      continue;
    }
    out.push(kw(code.slice(last, m.index)));
    if (m[1]) out.push(`<span class="ml-tok-c">${escape(m[1])}</span>`);
    else if (m[2]) {
      const isKey = lang === 'json' && /^\s*:/.test(code.slice(m.index + m[2].length));
      out.push(`<span class="${isKey ? 'ml-tok-p' : 'ml-tok-s'}">${escape(m[2])}</span>`);
    } else if (m[3]) out.push(`<span class="ml-tok-n">${m[3]}</span>`);
    last = m.index + m[0].length;
  }
  out.push(kw(code.slice(last)));
  return out.join('');
}

export function CodeBlock({
  code,
  lang = 'ts',
  title,
  maxHeight,
  className = '',
  download,
}: {
  code: string;
  lang?: string;
  title?: string;
  maxHeight?: number;
  className?: string;
  /** File name; adds a Download button that saves the code as that file. */
  download?: string;
}) {
  const [copied, setCopied] = useState(false);
  const html = useMemo(() => highlight(code, lang), [code, lang]);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      /* clipboard blocked */
    }
  };
  const save = () => {
    if (!download) return;
    const url = URL.createObjectURL(new Blob([code], { type: 'text/plain;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download });
    document.body.append(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };
  return (
    <div
      className={`ml-code ${className}`}
      style={maxHeight ? ({ '--code-max-h': `${maxHeight}px` } as CSSProperties) : undefined}
    >
      <div className="ml-code__bar">
        <span>{title ?? lang}</span>
        {download && (
          <button type="button" className="ml-code__copy ml-code__dl" onClick={save} aria-label={`Download ${download}`}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Download /> Download
            </span>
          </button>
        )}
        <button type="button" className="ml-code__copy" onClick={copy} aria-label={`Copy ${title ?? 'code'}`}>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Copy /> {copied ? 'Copied' : 'Copy'}
          </span>
        </button>
      </div>
      <pre tabIndex={0} data-wrap={lang === 'text' ? '' : undefined}>
        <code dangerouslySetInnerHTML={{ __html: html }} />
      </pre>
      <span className="ml-sr-only" aria-live="polite">
        {copied ? 'Copied to clipboard' : ''}
      </span>
    </div>
  );
}
