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
import { dirname, join, relative, resolve, sep } from 'node:path';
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

/* ---- and nothing may reach outside the Metro root ---- *
 *
 * The build that died on this: mobile/gallery/format-num.ts imported
 * '../../src/i18n/format.ts'. The file exists, the TypeScript is fine, and the
 * node gates were all green - but Metro is started inside mobile/, so anything
 * above it is simply not in the bundle graph: "Unable to resolve module". A
 * relative path that climbs out of the root fails here instead of in a build.
 */
const EXT = ['', '.ts', '.tsx', '.js', '.jsx', '.json', '.mjs', '.cjs'];
const resolveLocal = (fromFile, spec) => {
  const base = resolve(dirname(fromFile), spec);
  for (const e of EXT) {
    try {
      if (statSync(base + e).isFile()) return base + e;
    } catch { /* next */ }
  }
  for (const e of EXT) {
    try {
      const idx = join(base, 'index' + e);
      if (statSync(idx).isFile()) return idx;
    } catch { /* next */ }
  }
  return null;
};

const escapes = [];
const unresolved = [];
for (const file of files) {
  const src = readFileSync(file, 'utf8');
  const found = SPECS.flatMap((re) => [...src.matchAll(re)].map((m) => m[1]));
  for (const spec of found) {
    if (!spec.startsWith('.')) continue;
    const hit = resolveLocal(file, spec);
    const where = `${file.slice(here.length + 1)} -> ${spec}`;
    if (!hit) unresolved.push(where);
    else if (!hit.startsWith(here + sep)) escapes.push(`${where}  -> ${relative(dirname(here), hit)}`);
  }
}

if (unresolved.length) {
  console.error('✘ these relative imports do not resolve to a file:\n');
  for (const u of unresolved) console.error(`  ${u}`);
  console.error('');
  process.exit(1);
}

if (escapes.length) {
  console.error('✘ these relative imports climb out of the Metro root (mobile/):\n');
  for (const e of escapes) console.error(`  ${e}`);
  console.error('\nMetro is started inside mobile/: a path above it is not in the bundle.');
  console.error('Import the app\'s own copy instead (e.g. mobile/lib/i18n/format).');
  process.exit(1);
}

console.log(`✔ ${files.length} files, every bare import is a declared dependency, every relative import stays inside mobile/`);
