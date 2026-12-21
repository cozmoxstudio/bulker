import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const esbuild = require('/usr/lib/node_modules/tsx/node_modules/esbuild');
await esbuild.build({
  entryPoints: ['gallery/screens.tsx'],
  bundle: true,
  outfile: 'gallery/dist/screens.js',
  format: 'iife',
  jsx: 'automatic',
  loader: { '.js': 'jsx' },
  target: ['chrome110'],
  minify: false,
  logLevel: 'error',
  alias: { 'expo-blur': './gallery/shim/expo-blur.tsx', 'react-native': 'react-native-web', 'react-native-svg': './gallery/shim/react-native-svg.tsx' },
  define: { 'process.env.NODE_ENV': '"production"', __DEV__: 'false' },
});
await esbuild.build({
  entryPoints: ['gallery/record.tsx'],
  bundle: true,
  outfile: 'gallery/dist/record.js',
  format: 'iife',
  jsx: 'automatic',
  loader: { '.js': 'jsx' },
  target: ['chrome110'],
  minify: false,
  logLevel: 'error',
  alias: { 'expo-blur': './gallery/shim/expo-blur.tsx', 'react-native': 'react-native-web', 'react-native-svg': './gallery/shim/react-native-svg.tsx' },
  define: { 'process.env.NODE_ENV': '"production"', __DEV__: 'false' },
});
await esbuild.build({
  entryPoints: ['gallery/record-app.tsx'],
  bundle: true,
  outfile: 'gallery/dist/record-app.js',
  format: 'iife',
  jsx: 'automatic',
  loader: { '.js': 'jsx' },
  target: ['chrome110'],
  minify: false,
  logLevel: 'error',
  alias: { 'expo-blur': './gallery/shim/expo-blur.tsx', 'react-native': 'react-native-web', 'react-native-svg': './gallery/shim/react-native-svg.tsx' },
  define: { 'process.env.NODE_ENV': '"production"', __DEV__: 'false' },
});
console.log('screens built');
