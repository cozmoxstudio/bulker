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
 * screens, so the copy cannot go stale. The generated folders are tracked in git
 * because EAS excludes gitignored files from the archive.
 *
 * Two things this has to get right, both learned from a build that shipped broken:
 *   - assets travel too (fonts AND images), not just the code;
 *   - a web-relative image URI is not an asset. In the browser `<Image source={{ uri:
 *     './assets/hero.jpg' }} />` resolves against the page; on a phone it resolves to
 *     nothing and the image silently disappears. Those are rewritten to require().
 */
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '..');

const copies = [
  { from: join(repo, 'src'), to: join(here, 'lib') },
  { from: join(repo, 'assets'), to: join(here, 'assets') },
  { from: join(repo, 'gallery', 'assets'), to: join(here, 'gallery', 'assets') },
];

// only the screens the app mounts, so nothing web-only (react-dom, the gallery
// harness, the recording scripts) ends up in the bundle
const screens = ['home.tsx', 'water-log.tsx', 'steps.tsx', 'onboarding.tsx', 'profile.tsx', 'sync-card.tsx', 'plan.tsx', 'workout.tsx', 'nutrition.tsx', 'data.ts', 'store.ts', 'persist.ts', 'health.ts', 'measure.ts', 'plan-pick.tsx', 'lang.ts', 'exercise.tsx', 'exercise-names.ts', 'muscle-glyph.tsx', 'exercise-art.ts', 'exercise-gifs.ts', 'exercise-log.ts', 'plan-builder.tsx', 'plan-generated.tsx', 'plan-arabic.ts', 'plan-data.ts', 'plan-engine.ts', 'plan-store.ts', 'plan-rules.json', 'plan-pool.json'];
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
// the screens' images came along with the gallery copy above
cpSync(join(repo, 'gallery', 'assets'), join(screensTo, 'assets'), { recursive: true });

const files = [];
const walk = (dir) => {
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) walk(path);
    else if (/\.(ts|tsx)$/.test(entry)) files.push(path);
  }
};
walk(join(here, 'lib'));
walk(screensTo);

let rewritten = 0;
for (const path of files) {
  const before = readFileSync(path, 'utf8');
  const after = before
    // the copies import the library as ../src; inside the app it is ../lib
    .replace(/(from\s+')(\.\.\/src\/)/g, '$1../lib/')
    // a browser-relative image URI is not a bundled asset on a phone
    .replace(/source=\{\{\s*uri:\s*'(\.[^']+)'\s*\}\}/g, "source={require('$1')}");
  if (after !== before) {
    writeFileSync(path, after);
    rewritten += 1;
  }
}

// fail loudly if anything the copied code needs is not on disk
const missing = [];
for (const path of files) {
  const text = readFileSync(path, 'utf8');
  for (const match of text.matchAll(/require\('(\.[^']+)'\)/g)) {
    const target = resolve(dirname(path), match[1]);
    const found = [target, target + '.tsx', target + '.ts', target + '.js', target + '.json', join(target, 'index.ts'), join(target, 'index.tsx')]
      .some((candidate) => existsSync(candidate));
    if (!found) missing.push(path.replace(here, 'mobile') + ' -> ' + match[1]);
  }
  for (const match of text.matchAll(/uri:\s*'(\.[^']+)'/g)) {
    missing.push(path.replace(here, 'mobile') + ' still has a web-relative uri: ' + match[1]);
  }
}
if (missing.length) {
  console.error('sync failed, the app would ship with missing assets:');
  for (const line of missing) console.error('  ' + line);
  process.exit(1);
}

console.log(
  'synced: lib/, assets/, gallery/ (' + screens.join(', ') + ' + assets), ' + rewritten + ' files rewritten',
);
