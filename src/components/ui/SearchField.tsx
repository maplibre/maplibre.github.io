/** Lower case without accents, so "Zürich" matches "zurich". */
const normalizeSearch = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** The words of a query, normalised; an empty list means "no search". */
export const searchTerms = (q: string) => normalizeSearch(q).split(/\s+/).filter(Boolean);

/** True when every term appears somewhere in the text. */
export const matchesAll = (terms: string[], text: string) => {
  const t = normalizeSearch(text);
  return terms.every((term) => t.includes(term));
};

/** The rounded search box of the news list and the documentation finder. */
export function SearchField({
  id,
  label,
  placeholder,
  value,
  onChange,
}: {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="ml-postlist__search" htmlFor={id}>
      <span className="ml-sr-only">{label}</span>
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.8">
        <circle cx="11" cy="11" r="6.5" />
        <path d="m16 16 4.5 4.5" strokeLinecap="round" />
      </svg>
      <input
        id={id}
        type="search"
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete="off"
      />
    </label>
  );
}
