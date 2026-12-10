'use client';

import { useEffect, useRef, useState } from 'react';
import { Download } from '@/components/site/Icons';

interface Report {
  period: string;
  year: string;
  href: string;
}

/**
 * Every financial report on one page, a year per group. On the left a sticky list of the years: its
 * pointer follows the year in view, and a click scrolls to that year.
 */
export function ReportsByYear({ reports }: { reports: Report[] }) {
  const years = [...new Set(reports.map((r) => r.year))];
  const [active, setActive] = useState(years[0]);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const groups = [...(list.current?.querySelectorAll<HTMLElement>('[data-year]') ?? [])];
    const pick = () => {
      // the last group whose top has passed the line under the bars
      const line = 180;
      let cur = groups[0]?.dataset.year;
      for (const g of groups) if (g.getBoundingClientRect().top <= line) cur = g.dataset.year;
      if (cur) setActive(cur);
    };
    pick();
    window.addEventListener('scroll', pick, { passive: true });
    return () => window.removeEventListener('scroll', pick);
  }, []);

  const index = Math.max(0, years.indexOf(active));
  return (
    <div className="ml-rpt">
      <nav className="ml-rpt__years" aria-label="Years">
        <span className="ml-rpt__pointer" style={{ ['--y' as string]: index }} aria-hidden />
        {years.map((y) => (
          <a key={y} href={`#reports-${y}`} aria-current={y === active ? 'true' : undefined}>
            {y}
          </a>
        ))}
      </nav>
      <div className="ml-rpt__list" ref={list}>
        {years.map((y) => (
          <section key={y} id={`reports-${y}`} data-year={y} className="ml-rpt__year" aria-labelledby={`reports-${y}-h`}>
            <h2 id={`reports-${y}-h`} className="ml-rpt__yh">
              {y}
            </h2>
            <ul className="ml-rpt__grid">
              {reports
                .filter((r) => r.year === y)
                .map((r) => (
                  <li key={r.href}>
                    <a className="ml-rpt__card" href={r.href} download>
                      <span className="ml-rpt__q">{r.period.replace(/\s*\d{4}\s*/, '').trim() || r.period}</span>
                      <span className="ml-rpt__dl">
                        <Download size={14} /> PDF
                        <span className="ml-sr-only">, financial report for {r.period}</span>
                      </span>
                    </a>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}
