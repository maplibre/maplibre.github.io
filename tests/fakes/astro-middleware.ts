// Stand-in for Astro's astro:middleware module in tests
export const defineMiddleware = <T>(fn: T) => fn;
