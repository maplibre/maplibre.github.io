'use client';

import { useId, useState, type CSSProperties } from 'react';
import { SmartLink } from '@/components/ui/SmartLink';
import { ArrowUpRight, Github } from '@/components/site/Icons';
import { matchesAll, SearchField, searchTerms } from '@/components/ui/SearchField';
import { ChipButton, Chips } from '@/components/ui/Chip';

interface DocProject {
  slug: string;
  name: string;
  short: string;
  role: string;
  repo: string;
  accent: string;
  docs: { label: string; href: string; desc: string }[];
}

/**
 * Every project's documentation, with a search across all of it and a product filter. Every entry
 * is in the HTML; the filter only hides what does not match, so the page works without JavaScript.
 */
export function DocFinder({ projects }: { projects: DocProject[] }) {
  const [only, setOnly] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const id = useId();
  const terms = searchTerms(q);
  const hit = (p: DocProject, d: DocProject['docs'][number]) => matchesAll(terms, `${p.name} ${p.short} ${d.label} ${d.desc}`);
  const visible = projects.map((p) => ({
    p,
    docs: p.docs.filter((d) => (!only || only === p.slug) && hit(p, d)),
  }));
  const total = visible.reduce((n, v) => n + v.docs.length, 0);

  return (
    <>
      <div className="ml-docfind">
        <SearchField
          id={`${id}-q`}
          label="Search the documentation"
          placeholder="Search guides, APIs, examples…"
          value={q}
          onChange={setQ}
        />
        <Chips className="ml-postlist__years" role="group" label="Product">
          <ChipButton pressed={!only} onClick={() => setOnly(null)}>
            All
          </ChipButton>
          {projects.map((p) => (
            <ChipButton key={p.slug} pressed={only === p.slug} onClick={() => setOnly(p.slug)}>
              {p.short}
            </ChipButton>
          ))}
        </Chips>
      </div>
      <p className="ml-postlist__status" role="status">
        {terms.length || only
          ? `${total} ${total === 1 ? 'entry' : 'entries'}`
          : `${total} entries across ${projects.length} products`}
      </p>

      {visible.map(({ p, docs }) => (
        <section
          key={p.slug}
          id={p.slug}
          className="ml-docproj"
          hidden={docs.length === 0}
          style={{ ['--accent-c' as string]: p.accent } as CSSProperties}
        >
          <header className="ml-docproj__head">
            <div>
              <h2 className="ml-h3">{p.name}</h2>
              <p className="ml-muted">{p.role}</p>
            </div>
            <SmartLink href={p.repo} className="ml-docproj__repo" aria-label={`${p.name} on GitHub`}>
              <Github size={16} /> Source &amp; docs
            </SmartLink>
          </header>
          <ul className="ml-doccards">
            {docs.map((d) => (
              <li key={d.href}>
                <SmartLink href={d.href} className="ml-doccard">
                  <strong>
                    {d.label} <ArrowUpRight size={12} />
                  </strong>
                  <span>{d.desc}</span>
                </SmartLink>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {total === 0 && (
        <p className="ml-postlist__empty">
          Nothing matches. Try another word, or{' '}
          <button type="button" className="ml-postlist__clear" onClick={() => (setQ(''), setOnly(null))}>
            show everything
          </button>
          .
        </p>
      )}
    </>
  );
}
