/**
 * Every bare module the app imports must be a dependency.
 *
 * A build died on this: persist.ts had `require('@react-native-async-storage/async-storage')`
 * inside a try/catch, the package was never added to package.json, and Metro resolves
 * requires at bundle time - so the JS bundle phase failed six minutes into an EAS build
 * that could not be repeated. This walks the app's own sources, collects every bare
 * specifier, and fails if one is not in dependencies or peerDependencies.
 *
 * Run it before every build: `node check-deps.mjs`.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(readFileSync(join(here, 'package.json'), 'utf8'));
const declared = new Set([
  ...Object.keys(pkg.dependencies ?? {}),
  ...Object.keys(pkg.peerDependencies ?? {}),
]);

const ROOTS = ['App.tsx', 'index.ts', 'gallery', 'lib'];
const files = [];
const walk = (path) => {
  const full = resolve(here, path);
  let st;
  try {
    st = statSync(full);
  } catch {
    return;
  }
  if (st.isDirectory()) {
    for (const entry of readdirSync(full)) walk(join(path, entry));
  } else if (/\.(ts|tsx|js|jsx)$/.test(path)) {
    files.push(full);
  }
};
ROOTS.forEach(walk);

// only real statements: a comment that mentions a name in quotes is not an import
const SPECS = [
  /^[ \t]*import\s[^;]*?from\s*['"]([^'"]+)['"]/gm,
  /^[ \t]*import\s*['"]([^'"]+)['"]/gm,
  /\brequire\(\s*['"]([^'"]+)['"]\s*\)/g,
];
const missing = new Map();

for (const file of files) {
  const src = readFileSync(file, 'utf8');
  const found = SPECS.flatMap((re) => [...src.matchAll(re)].map((m) => m[1]));
  for (const spec of found) {
    if (spec.startsWith('.') || spec.startsWith('/')) continue;
    if (spec.startsWith('node:')) continue;
    // a package is identified by its first segment, or first two when scoped
    const parts = spec.split('/');
    const name = spec.startsWith('@') ? parts.slice(0, 2).join('/') : parts[0];
    if (declared.has(name)) continue;
    if (!missing.has(name)) missing.set(name, new Set());
    missing.get(name).add(file.slice(here.length + 1));
  }
}

if (missing.size) {
  console.error('✘ these modules are imported but not in package.json:\n');
  for (const [name, where] of missing) {
    console.error(`  ${name}`);
    for (const f of where) console.error(`      ${f}`);
  }
  console.error('\nAdd them to dependencies (expo install <pkg> picks the SDK version).');
  process.exit(1);
}

console.log(`✔ ${files.length} files, every bare import is a declared dependency`);
