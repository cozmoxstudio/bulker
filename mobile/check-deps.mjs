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
import { createRequire } from 'node:module';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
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

/* ---- a name used but never imported ---- *
 *
 * The steps screen shipped `countUnit(...)` with no import for it: every gate
 * passed, the bundle built, and the screen died on `ReferenceError: countUnit is
 * not defined` before it painted. esbuild and Metro both treat an unknown name as
 * a global, so only a type checker sees it. This runs tsc for exactly that error
 * class (TS2304/TS2552 - cannot find name) and ignores the rest, so the check is
 * about names, not about a codebase-wide type cleanup.
 *
 * typescript is a devDependency; when it is not installed the check says so and
 * steps aside instead of failing a build for a missing tool.
 */
const tsPkg = (() => {
  try {
    return require.resolve('typescript/package.json');
  } catch {
    return null;
  }
})();

if (!tsPkg) {
  console.log('· skipped the undefined-name check: typescript is not installed');
} else {
  const { execFileSync } = await import('node:child_process');
  const { writeFileSync, mkdtempSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const tsc = join(dirname(tsPkg), 'bin', 'tsc');
  const dir = mkdtempSync(join(tmpdir(), 'bulker-tsc-'));
  const cfg = join(dir, 'tsconfig.json');
  writeFileSync(cfg, JSON.stringify({
    compilerOptions: {
      target: 'ES2020', module: 'ESNext', moduleResolution: 'bundler', jsx: 'react-jsx',
      strict: false, skipLibCheck: true, esModuleInterop: true, allowSyntheticDefaultImports: true,
      resolveJsonModule: true, allowImportingTsExtensions: true, noEmit: true, types: [],
    },
    include: [
      join(here, 'App.tsx'), join(here, 'index.ts'),
      join(here, 'gallery/**/*'), join(here, 'lib/**/*'),
    ],
  }, null, 2));
  let out = '';
  try {
    execFileSync(process.execPath, [tsc, '-p', cfg], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  } catch (e) {
    out = `${e.stdout ?? ''}${e.stderr ?? ''}`;
  }
  const undefinedNames = out.split('\n').filter((l) => /error TS(2304|2552)/.test(l));
  if (undefinedNames.length) {
    console.error('✘ these names are used but never defined or imported:\n');
    for (const line of undefinedNames) console.error(`  ${line.replace(here + sep, '')}`);
    console.error('\nAdd the import (or fix the typo). Metro treats an unknown name as a global,');
    console.error('so this compiles and then throws ReferenceError when the screen paints.');
    process.exit(1);
  }
  console.log('✔ no name is used without being defined or imported (tsc TS2304/TS2552: 0)');
}

console.log(`✔ ${files.length} files, every bare import is a declared dependency, every relative import stays inside mobile/`);
