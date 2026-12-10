// Chrome and a loopback server for the browser scripts: check-browser, check-menus, check-contrast,
// check-bars, bg-ratio, test-screens, compare-pages, baseline and screens.
//
// Env: CHROME is the Chrome (or chrome-headless-shell) binary, default the macOS app. PUPPETEER is
// puppeteer-core's package name or the path of its entry file (default the devDependency); a relative
// path resolves from scripts/, as it did when each script imported it itself.
// Functions passed to page.evaluate never import from here: they run in the page, not in Node.
import { spawn } from 'node:child_process';
import net from 'node:net';

export const CHROME = process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PUPPETEER = process.env.PUPPETEER ?? 'puppeteer-core';
const { default: puppeteer } = await import(
  PUPPETEER.startsWith('.') ? new URL(PUPPETEER, new URL('../', import.meta.url)).href : PUPPETEER
);

/** Starts headless Chrome; `options` are added to (or override) the puppeteer.launch options. */
export const launch = (options = {}) => puppeteer.launch({ executablePath: CHROME, headless: 'new', ...options });

/** A TCP port that is free on 127.0.0.1 right now (the OS picks it). */
export const freePort = () =>
  new Promise((res) => {
    const s = net.createServer().listen(0, '127.0.0.1', () => {
      const { port } = s.address();
      s.close(() => res(port));
    });
  });

/**
 * Serves a built folder with `python3 -m http.server` on 127.0.0.1 only, on `port` or a free one, and
 * resolves after 800 ms (the server's start-up). `stop()` kills the server.
 */
export async function serveDir(dir, port) {
  const p = String(port ?? (await freePort()));
  const server = spawn('python3', ['-m', 'http.server', p, '--bind', '127.0.0.1', '--directory', dir], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  return { base: `http://127.0.0.1:${p}`, stop: () => server.kill() };
}

/**
 * The site a script checks: a URL is used as it is (without its trailing slash, and `stop()` does
 * nothing); anything else is a built folder, served by serveDir. `isUrl` is the test for a URL; bg-ratio
 * and check-bars pass their own, looser /^https?:/ (no `//` needed), which they have always used.
 */
export async function openTarget(target, isUrl = /^https?:\/\//) {
  if (isUrl.test(target)) return { base: target.replace(/\/$/, ''), stop: () => {} };
  return serveDir(target);
}
