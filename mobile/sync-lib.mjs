/**
 * Copy the design system into the app, so `mobile/` stands on its own.
 *
 * The library lives one level up, and EAS archives the git root, so `../src` would
 * usually travel with the build — but only if Metro is told to watch the parent, and
 * that means a metro.config.js, which makes eas-cli load the project's metro-config
 * before it uploads anything. Keeping the app self-contained removes that whole
 * chain: no parent directory, no watchFolders, no config to resolve.
 *
 * Run it before every build (`npm run sync`), and after any change to src/ or the
 * screens, so the copy cannot go stale. The generated folders are gitignored.
 */
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '..');

const copies = [
  { from: join(repo, 'src'), to: join(here, 'lib') },
  { from: join(repo, 'assets', 'fonts'), to: join(here, 'assets', 'fonts') },
];

// only the screens the app mounts, so nothing web-only (react-dom, the gallery
// harness, the recording scripts) ends up in the bundle
const screens = ['home.tsx', 'water-log.tsx', 'steps.tsx', 'data.ts', 'store.ts'];
const screensTo = join(here, 'gallery');

for (const { from, to } of copies) {
  if (!existsSync(from)) throw new Error('missing source: ' + from);
  rmSync(to, { recursive: true, force: true });
  mkdirSync(dirname(to), { recursive: true });
  cpSync(from, to, { recursive: true });
}

rmSync(screensTo, { recursive: true, force: true });
mkdirSync(screensTo, { recursive: true });
for (const name of screens) {
  const source = join(repo, 'gallery', name);
  if (!existsSync(source)) throw new Error('missing screen: ' + source);
  cpSync(source, join(screensTo, name));
}

// the copies import the library as ../src; inside the app it is ../lib
const rewrite = (dir) => {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) {
      rewrite(path);
      continue;
    }
    if (!/\.(ts|tsx)$/.test(entry)) continue;
    const before = readFileSync(path, 'utf8');
    const after = before.replace(/(from\s+')(\.\.\/src\/)/g, "$1../lib/");
    if (after !== before) writeFileSync(path, after);
  }
};

rewrite(screensTo);
console.log('synced: lib/, gallery/ (' + screens.join(', ') + '), assets/fonts');
