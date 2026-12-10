/** Small pieces the product pages share: code tokens, keyed lines and the phone frame. */
import { Fragment, type ReactNode } from 'react';

/** Code-card lines need stable keys when passed as an array prop. */
export const keyed = (lines: ReactNode[]) => lines.map((l, i) => <Fragment key={i}>{l}</Fragment>);

export const k = (s: string) => <span className="ml-tok-k">{s}</span>;
export const s = (t: string) => <span className="ml-tok-s">{t}</span>;
export const c = (t: string) => <span className="ml-tok-c">{t}</span>;

export function Phone({ children }: { children: ReactNode }) {
  return (
    <div className="ml-pphone">
      <div className="ml-pphone__screen">{children}</div>
      <span className="ml-pphone__island" aria-hidden />
    </div>
  );
}
