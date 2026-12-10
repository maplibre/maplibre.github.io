import { createElement, Fragment, type ComponentType, type ReactElement, type ReactNode } from 'react';

/**
 * Props for an island, as JSON. React elements inside props are resolved the way React Server
 * Components resolve them:
 *  - host elements (div, span, …) and fragments are kept as element descriptions;
 *  - client components (marked with an island id) are kept by id, so they stay part of the
 *    island's own React tree and keep reading its contexts;
 *  - server components are called on the server and replaced by what they return.
 * Anything that can't cross from server to browser (functions, symbols, class instances) is an
 * error at build time, as it would be in Next.js.
 */
export type Json = null | boolean | number | string | Json[] | { [k: string]: Json };

/** A component exported from a 'use client' module carries its island id. */
export type IslandComponent = ComponentType<Record<string, unknown>> & { __islandId?: string };

const ELEMENT = Symbol.for('react.transitional.element');
const LEGACY_ELEMENT = Symbol.for('react.element');
const FORWARD_REF = Symbol.for('react.forward_ref');
const MEMO = Symbol.for('react.memo');

type AnyElement = ReactElement<Record<string, unknown>> & { $$typeof: symbol };
const isElement = (v: unknown): v is AnyElement =>
  typeof v === 'object' &&
  v !== null &&
  ((v as AnyElement).$$typeof === ELEMENT || (v as AnyElement).$$typeof === LEGACY_ELEMENT);

type ElementType = string | symbol | IslandComponent | { $$typeof: symbol; render?: unknown; type?: unknown };

function typeId(type: ElementType): string | null {
  if (typeof type === 'string') return type;
  if (type === Fragment) return '#fragment';
  if (typeof type === 'function' && type.__islandId) return '@' + type.__islandId;
  if (
    typeof type === 'object' &&
    type &&
    'type' in type &&
    typeof type.type === 'function' &&
    (type.type as IslandComponent).__islandId
  )
    return '@' + (type.type as IslandComponent).__islandId;
  return null;
}

/** Runs a server component (a plain function, or forwardRef/memo around one) to get its output. */
function runServer(type: ElementType, props: Record<string, unknown>): ReactNode {
  if (typeof type === 'function') return (type as (p: Record<string, unknown>) => ReactNode)(props);
  if (typeof type === 'object' && type) {
    if (type.$$typeof === FORWARD_REF && typeof type.render === 'function')
      return (type.render as (p: unknown, r: null) => ReactNode)(props, null);
    if (type.$$typeof === MEMO) return runServer(type.type as ElementType, props);
  }
  throw new Error(`islands: can't serialize an element of type ${String((type as { $$typeof?: symbol })?.$$typeof ?? type)}`);
}

export function serialize(value: unknown, path = 'props'): Json {
  if (value === null || value === undefined) return null;
  const t = typeof value;
  if (t === 'string' || t === 'number' || t === 'boolean') return value as Json;
  if (Array.isArray(value)) return value.map((v, i) => serialize(v, `${path}[${i}]`));
  if (isElement(value)) {
    const id = typeId(value.type as ElementType);
    const { children, ...rest } = (value.props ?? {}) as Record<string, unknown>;
    if (id === null)
      return serialize(runServer(value.type as ElementType, value.props as Record<string, unknown>), `${path}<server>`);
    const out: { [k: string]: Json } = { $e: id, p: serializeObject(rest, `${path}<${id}>`) };
    if (value.key !== null && value.key !== undefined) out.k = String(value.key);
    if (children !== undefined) out.c = serialize(children, `${path}<${id}>.children`);
    return out;
  }
  if (t === 'object') {
    const proto = Object.getPrototypeOf(value);
    if (proto !== Object.prototype && proto !== null)
      throw new Error(`islands: ${path} is a ${proto?.constructor?.name}, which can't be sent to the browser`);
    return { $o: serializeObject(value as Record<string, unknown>, path) };
  }
  throw new Error(`islands: ${path} is a ${t}, which can't be sent to the browser`);
}

function serializeObject(obj: Record<string, unknown>, path: string): { [k: string]: Json } {
  const out: { [k: string]: Json } = {};
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined) continue;
    out[k] = serialize(v, `${path}.${k}`);
  }
  return out;
}

/** Every client component an island's props refer to, so the browser can load them first. */
export function referencedIds(value: Json, into = new Set<string>()): Set<string> {
  if (Array.isArray(value)) value.forEach((v) => referencedIds(v, into));
  else if (value && typeof value === 'object') {
    if (typeof value.$e === 'string' && value.$e.startsWith('@')) into.add(value.$e.slice(1));
    for (const v of Object.values(value)) referencedIds(v, into);
  }
  return into;
}

type Resolve = (id: string) => ComponentType<Record<string, unknown>>;

export function deserialize(value: Json, resolve: Resolve): unknown {
  if (value === null || typeof value !== 'object') return value;
  if (Array.isArray(value)) return value.map((v) => deserialize(v, resolve));
  if ('$o' in value) {
    const o = value.$o as { [k: string]: Json };
    return Object.fromEntries(Object.entries(o).map(([k, v]) => [k, deserialize(v, resolve)]));
  }
  if (typeof value.$e === 'string') {
    const id = value.$e;
    const type = id === '#fragment' ? Fragment : id.startsWith('@') ? resolve(id.slice(1)) : id;
    const p = Object.fromEntries(
      Object.entries((value.p ?? {}) as { [k: string]: Json }).map(([k, v]) => [k, deserialize(v, resolve)]),
    );
    if (value.k !== undefined) p.key = value.k;
    // Children go back in as createElement's own arguments, as JSX compiles them: a list of
    // children counts as static there, so React asks for no keys it didn't ask for before.
    if (value.c === undefined) return createElement(type as never, p);
    const c = deserialize(value.c, resolve) as ReactNode;
    return Array.isArray(value.c) ? createElement(type as never, p, ...(c as ReactNode[])) : createElement(type as never, p, c);
  }
  throw new Error('islands: unknown value in island props');
}
