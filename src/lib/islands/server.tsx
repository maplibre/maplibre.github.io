import { createContext, createElement, useContext, type ComponentType, type ReactNode } from 'react';
import { renderToString } from 'react-dom/server';
import { deserialize, serialize } from './serialize';
import { InIsland, IslandProviders, useSharedValues } from './shared';

import { registry } from './wrap';

type Props = Record<string, unknown>;

/** Counts islands on one page, so each gets its own useId prefix. Provided by the page root. */
const IslandCounter = createContext<{ n: number } | null>(null);

export function IslandPage({ children }: { children: ReactNode }) {
  return createElement(IslandCounter.Provider, { value: { n: 0 } }, children);
}

export function Boundary({ id, impl, props }: { id: string; impl: ComponentType<Props>; props: Props }) {
  const inside = useContext(InIsland);
  const counter = useContext(IslandCounter);
  const shared = useSharedValues();
  if (inside) return createElement(impl, props);

  const payload = serialize(props, id);
  const resolved = deserialize(payload, (cid) => {
    const c = registry.get(cid);
    if (!c) throw new Error(`islands: unknown client component ${cid}`);
    return c;
  }) as Props;
  const prefix = `i${counter ? counter.n++ : 0}-`;
  const Impl = impl;
  const html = renderToString(
    <IslandProviders values={shared}>
      <Impl {...resolved} />
    </IslandProviders>,
    {
      identifierPrefix: prefix,
    },
  );
  return createElement('ml-island', {
    'data-id': id,
    'data-props': JSON.stringify(payload),
    'data-shared': JSON.stringify(shared),
    'data-prefix': prefix,
    dangerouslySetInnerHTML: { __html: html },
  });
}
