import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';
import { fileURLToPath } from 'node:url';
import { copyFileSync, mkdirSync } from 'node:fs';
import { islands } from './src/lib/islands/plugin';
import { islandSiblings } from './src/lib/islands/css';

/**
 * maplibre.org as a static site, built to dist/ (the folder the official maplibre.org deploy publishes).
 * The output keeps the old Next.js export's shape: one folder per page with an index.html, and
 * trailing slashes everywhere.
 * Dev and preview servers listen on 127.0.0.1 only.
 */
export default defineConfig({
  site: 'https://maplibre.org',
  base: process.env.PUBLIC_BASE_PATH || undefined,
  output: 'static',
  outDir: './dist',
  // 'ignore', not 'always': the build is the same (one folder per page, links with a slash), but the
  // dev server would otherwise refuse extensionless endpoints such as /opengraph-image
  trailingSlash: 'ignore',
  build: { format: 'directory', assets: '_astro', inlineStylesheets: 'never' },
  server: { host: '127.0.0.1', port: 3000 },
  devToolbar: { enabled: false },
  integrations: [
    react(),
    mdx(),
    {
      // The old export had the 404 page at /404/ as well as /404.html; Astro reserves the 404 route
      // name, so the second copy is written after the build.
      name: 'ml-404-folder',
      hooks: {
        'astro:build:done': ({ dir }) => {
          const out = fileURLToPath(dir);
          mkdirSync(`${out}/404`, { recursive: true });
          copyFileSync(`${out}/404.html`, `${out}/404/index.html`);
        },
      },
    },
  ],
  vite: {
    plugins: [islands()],
    // `as never`: Vite bundles its own copy of the postcss types; the plugin object is the same shape
    css: { postcss: { plugins: [islandSiblings() as never] } },
    resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
    ssr: { noExternal: ['three-stdlib'] },
    // maplibre-gl (1.1 MB) and three (750 kB) are each one chunk, loaded only by the islands that
    // need them, as under Next.js; Vite's default 500 kB notice would flag them on every build.
    build: { chunkSizeWarningLimit: 1200 },
    // Dev only: pre-bundle every library the islands load, up front. Otherwise Vite finds them one
    // by one as pages are visited, re-bundles, and answers "504 Outdated Optimize Dep" to pages
    // that are already open, which breaks their islands until a reload.
    // Dev only: transform the islands and the layout when the server starts, so the first page load
    // doesn't wait for each module (the hero map took ~3 s on a fresh dev server).
    // Browser files only: server-only modules (the OG hash, the islands build plugin) must not be
    // pulled into the client graph
    server: { warmup: { clientFiles: ['./src/lib/islands/client.tsx', './src/components/**/*.tsx'] } },
    optimizeDeps: {
      include: [
        'react',
        'react-dom/client',
        'maplibre-gl',
        '@maplibre/maplibre-gl-geocoder',
        '@maplibre/maplibre-gl-directions',
        'three',
        'three-stdlib',
        'three/examples/jsm/utils/BufferGeometryUtils.js',
        '@react-three/fiber',
        'gsap',
        'gsap/ScrollTrigger',
      ],
    },
  },
});
