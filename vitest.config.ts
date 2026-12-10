import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  // Content modules use JSX; match Next's automatic runtime so they load in Node tests.
  esbuild: { jsx: 'automatic' },
  resolve: {
    alias: [
      { find: '@', replacement: path.resolve(__dirname, 'src') },
      // The build makes this module (lib/islands/plugin.ts); tests use a stand-in they fill in
      { find: 'astro:middleware', replacement: path.resolve(__dirname, 'tests/fakes/astro-middleware.ts') },
      { find: 'virtual:ml-islands', replacement: path.resolve(__dirname, 'tests/fakes/virtual-islands.ts') },
      // three's CommonJS entry requires its ES module, which Node can't do: load the ES module
      { find: /^three$/, replacement: path.resolve(__dirname, 'node_modules/three/build/three.module.js') },
    ],
  },
  test: {
    include: ['tests/**/*.test.ts', 'tests/**/*.test.tsx'],
    // Route smoke tests read the built site; they run after the build (vitest.routes.config.ts)
    exclude: ['tests/routes/**', 'node_modules/**'],
    environment: 'node',
    // Component tests opt into a DOM with a `// @vitest-environment jsdom` comment at the top
    setupFiles: ['tests/setup.ts'],
    // three ships a CommonJS entry that requires its ES module; bundle it (and React Three Fiber)
    server: { deps: { inline: [/three/, /@react-three/, /three-stdlib/] } },
    coverage: {
      provider: 'v8',
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        // Imported from maplibre.org by scripts/import-content.py; data, not code
        'src/content/generated/**',
        // Type declarations only
        'src/**/*.d.ts',
        'src/content.config.ts', // zod schemas for Astro's content collections, checked by `astro check`
        // Barrel files that only re-export
        'src/components/ui/index.ts',
        'src/components/footnotes/index.ts',
        // Astro endpoints (OG images, design-guidelines.md) are thin shells over tested helpers;
        // the route tests and the browser check fetch them from the built site
        'src/pages/**',
        // Runs inside a Web Worker spawned by the hero globe; exercised by the browser check
        'src/lib/earth.worker.ts',
      ],
      reporter: ['text-summary', 'json-summary', 'html'],
      reportsDirectory: 'coverage',
      thresholds: { lines: 90, statements: 90, functions: 90, branches: 85 },
    },
  },
});
