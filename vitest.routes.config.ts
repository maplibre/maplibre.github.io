import { defineConfig } from 'vitest/config';

/** Route smoke tests: they read the built site in dist/, so they run after `npm run build`. */
export default defineConfig({
  test: { include: ['tests/routes/**/*.test.ts'], environment: 'node' },
});
