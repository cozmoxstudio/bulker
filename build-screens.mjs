import { createRequire } from 'node:module';
import { mkdirSync, copyFileSync, readdirSync, existsSync, readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);

/**
 * Fonts the gallery loads live in ./gallery/fonts (gitignored), copied from
 * assets/fonts. Every @font-face in gallery/fonts.css is checked here, so a face
 * that is referenced but never shipped fails the build instead of falling back
 * silently to a system font in the browser (that is how the numerals ran on a
 * fallback monospace while the tokens said JetBrains Mono).
 */
mkdirSync('gallery/fonts', { recursive: true });
for (const f of readdirSync('assets/fonts').filter((f) => f.endsWith('.ttf'))) {
  copyFileSync(`assets/fonts/${f}`, `gallery/fonts/${f}`);
}
const missing = [...readFileSync('gallery/fonts.css', 'utf8').matchAll(/url\('\.\/fonts\/([^']+)'\)/g)]
  .map((m) => m[1])
  .filter((f) => !existsSync(`gallery/fonts/${f}`));
if (missing.length) {
  console.error('fonts.css references faces that are not in assets/fonts:', missing.join(', '));
  process.exit(1);
}
const esbuild = require('/usr/lib/node_modules/tsx/node_modules/esbuild');
await esbuild.build({
  entryPoints: ['gallery/screens.tsx'],
  bundle: true,
  outfile: 'gallery/dist/screens.js',
  format: 'iife',
  jsx: 'automatic',
  loader: { '.js': 'jsx', '.png': 'dataurl', '.jpg': 'dataurl', '.gif': 'dataurl' },
  target: ['chrome110'],
  minify: false,
  logLevel: 'error',
  alias: { 'expo-blur': './gallery/shim/expo-blur.tsx', 'react-native': 'react-native-web', 'react-native-svg': './gallery/shim/react-native-svg.tsx' , '@shopify/react-native-skia': './gallery/shim/react-native-skia.tsx', 'react-native-reanimated': './gallery/shim/react-native-reanimated.tsx'},
  define: { 'process.env.NODE_ENV': '"production"', __DEV__: 'false' },
});
await esbuild.build({
  entryPoints: ['gallery/record.tsx'],
  bundle: true,
  outfile: 'gallery/dist/record.js',
  format: 'iife',
  jsx: 'automatic',
  loader: { '.js': 'jsx', '.png': 'dataurl', '.jpg': 'dataurl', '.gif': 'dataurl' },
  target: ['chrome110'],
  minify: false,
  logLevel: 'error',
  alias: { 'expo-blur': './gallery/shim/expo-blur.tsx', 'react-native': 'react-native-web', 'react-native-svg': './gallery/shim/react-native-svg.tsx', '@shopify/react-native-skia': './gallery/shim/react-native-skia.tsx', 'react-native-reanimated': './gallery/shim/react-native-reanimated.tsx' },
  define: { 'process.env.NODE_ENV': '"production"', __DEV__: 'false' },
});
await esbuild.build({
  entryPoints: ['gallery/record-app.tsx'],
  bundle: true,
  outfile: 'gallery/dist/record-app.js',
  format: 'iife',
  jsx: 'automatic',
  loader: { '.js': 'jsx', '.png': 'dataurl', '.jpg': 'dataurl', '.gif': 'dataurl' },
  target: ['chrome110'],
  minify: false,
  logLevel: 'error',
  alias: { 'expo-blur': './gallery/shim/expo-blur.tsx', 'react-native': 'react-native-web', 'react-native-svg': './gallery/shim/react-native-svg.tsx', '@shopify/react-native-skia': './gallery/shim/react-native-skia.tsx', 'react-native-reanimated': './gallery/shim/react-native-reanimated.tsx' },
  define: { 'process.env.NODE_ENV': '"production"', __DEV__: 'false' },
});
console.log('screens built');
