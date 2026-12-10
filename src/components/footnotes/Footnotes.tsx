import { FOOTNOTES, type FootnoteKey } from '@/content/footnotes';

/** The notes themselves, in small type at the bottom of the page (directly above the footer). */
export function Footnotes({ keys }: { keys: readonly FootnoteKey[] }) {
  if (!keys.length) return null;
  return (
    <aside className="ml-footnotes" data-theme="dark" data-nav-theme="dark" aria-label="Footnotes">
      <div className="ml-container ml-container--wide">
        <ol className="ml-footnotes__list">
          {keys.map((k, i) => (
            <li key={k} id={`fn-${k}`}>
              <span className="ml-footnotes__n" aria-hidden>
                {i + 1}.
              </span>
              <p>{FOOTNOTES[k]}</p>
            </li>
          ))}
        </ol>
      </div>
    </aside>
  );
}
