import { createElement, Fragment, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { deserialize, referencedIds, serialize, type IslandComponent } from '@/lib/islands/serialize';

/** Island props cross from server to browser like React Server Components (src/lib/islands). */
const Client = Object.assign((p: { label: string; children?: ReactNode }) => createElement('b', null, p.label, p.children), {
  __islandId: 'src/x.tsx#Client',
}) as unknown as IslandComponent;
const Server = ({ n }: { n: number }) => createElement('i', null, `server ${n}`);
const resolve = (id: string) => {
  if (id !== 'src/x.tsx#Client') throw new Error(id);
  return Client as never;
};
const roundTrip = (node: ReactNode) => deserialize(serialize(node), resolve) as ReactNode;
const html = (node: ReactNode) => renderToStaticMarkup(createElement(Fragment, null, node));

afterEach(() => vi.restoreAllMocks());

describe('island props', () => {
  it('render the same after the round trip', () => {
    const tree = createElement(
      'div',
      { className: 'a', 'data-x': 1 },
      'text ',
      createElement(Server, { n: 2 }),
      createElement(Client, { label: 'c' }),
    );
    expect(html(roundTrip(tree))).toBe(html(tree));
  });

  it('run server components on the server and keep client components by id', () => {
    const json = serialize(createElement('p', null, createElement(Server, { n: 1 }), createElement(Client, { label: 'x' })));
    expect(JSON.stringify(json)).toContain('server 1');
    expect([...referencedIds(json)]).toEqual(['src/x.tsx#Client']);
  });

  it('do not trigger React key warnings for static children (seen on /about/jobs/ and /about/news/ in dev)', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const tree = createElement('ul', null, createElement('li', null, 'one'), createElement('li', null, 'two'), 'three');
    html(roundTrip(tree));
    html(roundTrip(createElement(Client, { label: 'l' }, createElement('span', null, 'a'), createElement('span', null, 'b'))));
    expect(error).not.toHaveBeenCalled();
  });

  it('keep keys on lists', () => {
    const list = ['a', 'b'].map((k) => createElement('li', { key: k }, k));
    const out = roundTrip(createElement('ul', null, list)) as { props: { children: { key: string }[] } };
    expect(html(out as ReactNode)).toBe('<ul><li>a</li><li>b</li></ul>');
  });

  it('refuse what cannot reach the browser (functions)', () => {
    expect(() => serialize({ onClick: () => {} })).toThrow(/can't be sent to the browser/);
  });
});
