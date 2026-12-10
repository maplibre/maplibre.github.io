/// <reference types="astro/client" />

interface ImportMetaEnv {
  readonly PUBLIC_ANALYTICS_DOMAIN?: string;
  readonly PUBLIC_ANALYTICS_SRC?: string;
  readonly PUBLIC_BASE_PATH?: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}

declare module 'virtual:ml-islands' {
  export const islands: Record<string, () => Promise<unknown>>;
  /** Client modules that load a map or 3D scene: never hydrated just because the page went idle */
  export const heavy: Set<string>;
}

declare namespace React.JSX {
  interface IntrinsicElements {
    'ml-island': React.DetailedHTMLProps<React.HTMLAttributes<HTMLElement>, HTMLElement>;
  }
}
