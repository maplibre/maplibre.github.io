// `npm run build`: astro build, failing if it prints any warning, so a new warning can't slip in.
// It builds into .dist-next and swaps that in for dist/ only when the build has finished, so a server
// running on dist/ (`npm start`) never sees a half-built or empty folder: during a rebuild it keeps
// serving the last site (images and all), and a failed build leaves the last site in place.
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, renameSync, rmSync } from 'node:fs';

const OUT = 'dist';
const NEXT = '.dist-next';
const OLD = '.dist-old';
rmSync(NEXT, { recursive: true, force: true });

const child = spawn('npx', ['astro', 'build', '--outDir', NEXT], { stdio: ['ignore', 'pipe', 'pipe'] });
const warnings = [];
const scan = (chunk, out) => {
  out.write(chunk);
  for (const line of String(chunk).split('\n')) if (/\[WARN\]|warning:/i.test(line)) warnings.push(line.trim());
};
child.stdout.on('data', (c) => scan(c, process.stdout));
child.stderr.on('data', (c) => scan(c, process.stderr));
child.on('close', (code) => {
  if (code !== 0) process.exit(code);
  // Two renames: dist/ is missing only for the instant between them. The old site is set aside under
  // a unique name and deleted after; deleting can race with macOS (Spotlight, .DS_Store) writing into
  // it, so it retries and a leftover is only reported, never a failed build.
  const old = `${OLD}-${Date.now()}`;
  if (existsSync(OUT)) renameSync(OUT, old);
  renameSync(NEXT, OUT);
  for (const dir of readdirSync('.').filter((d) => d.startsWith(OLD))) {
    try {
      rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
    } catch (e) {
      console.error(`Could not delete the previous build ${dir} (${e.code}); the next build retries.`);
    }
  }
  if (warnings.length) {
    console.error(`\nThe build printed ${warnings.length} warning(s):\n  ${warnings.join('\n  ')}`);
    process.exit(1);
  }
});
