/** Numbered reasons in a row (01, 02, …) under a hairline: the "why" block of Sponsors, Contribute and Participate. */
export function Reasons({ items }: { items: readonly { title: string; body: string }[] }) {
  return (
    <div className="ml-reasons">
      {items.map((r, i) => (
        <div key={r.title} className="ml-reason" data-reveal={i}>
          <span className="ml-reason__num">{String(i + 1).padStart(2, '0')}</span>
          <h3 className="ml-h3">{r.title}</h3>
          <p className="ml-muted">{r.body}</p>
        </div>
      ))}
    </div>
  );
}
