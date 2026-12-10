import type { ReactNode } from 'react';
import Link from '@/components/ui/Link';
import { GROUPS, GUIDE, levelLabel, partHref, tablesOf } from '@/content/designGuidelines';
import { ArrowLeft, ArrowRight } from '@/components/site/Icons';
import { GuideNav } from './GuideNav';

const HEX = /#[0-9A-F]{6}$/i;

/** The written guidelines: one block per section, with its visual, rules and reference tables. */
export function GuideRules({
  part,
  visuals = {},
  modes = {},
}: {
  /** The part (page) to show, by its slug; Foundations is ''. */
  part: string;
  visuals?: Record<string, ReactNode>;
  /** The same example in all four modes, shown under the section's own visual. */
  modes?: Record<string, ReactNode>;
}) {
  const gi = GROUPS.findIndex((g) => g.slug === part);
  const group = GROUPS[gi];
  const sections = GUIDE.filter((s) => group.ids.includes(s.id));
  const prev = GROUPS[gi - 1];
  const next = GROUPS[gi + 1];
  return (
    <div className="ml-grules">
      <GuideNav groups={GROUPS} current={group.slug} titles={Object.fromEntries(GUIDE.map((x) => [x.id, x.title]))} />
      {sections.map((s, i) => (
        <section key={s.id} id={s.id} className="ml-grules__section" aria-labelledby={`${s.id}-title`}>
          {i === 0 && <p className="ml-grules__part">{s.group}</p>}
          <h2 id={`${s.id}-title`} className="ml-h3">
            {s.title}
          </h2>
          <p className="ml-grules__summary">{s.summary}</p>
          {visuals[s.id] && <div className="ml-grules__visual">{visuals[s.id]}</div>}
          {modes[s.id] && <div className="ml-grules__visual">{modes[s.id]}</div>}
          <ul className="ml-grules__rules">
            {s.rules.map((r) => (
              <li key={r.text} data-level={r.level}>
                <span className="ml-grules__level">{levelLabel(r.level)}</span>
                <span>{r.text}</span>
              </li>
            ))}
          </ul>
          {tablesOf(s)
            .filter((t) => t.web !== false)
            .map((t) => (
              <div key={t.title ?? t.head.join()} className="ml-grules__table">
                {t.title && <p className="ml-grules__ttitle">{t.title}</p>}
                <table>
                  <thead>
                    <tr>
                      {t.head.map((h) => (
                        <th key={h} scope="col">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {t.rows.map((row) => (
                      <tr key={row.join('|')}>
                        {row.map((c, i) => (
                          <td key={i}>
                            {HEX.test(c) ? (
                              <span className="ml-grules__hex" style={{ ['--c' as string]: c.slice(-7) }}>
                                {c}
                              </span>
                            ) : (
                              c
                            )}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
        </section>
      ))}
      <nav className="ml-grules__pager" aria-label="Other parts of the guidelines">
        {prev ? (
          <Link href={partHref(prev.slug)} rel="prev">
            <span>
              <ArrowLeft size={14} /> Previous part
            </span>
            <strong>{prev.title}</strong>
          </Link>
        ) : (
          <span />
        )}
        {next && (
          <Link href={partHref(next.slug)} rel="next" data-next>
            <span>
              Next part <ArrowRight size={14} />
            </span>
            <strong>{next.title}</strong>
          </Link>
        )}
      </nav>
    </div>
  );
}
