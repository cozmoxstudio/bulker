/**
 * Bundle mobile/App.tsx for the browser, so the click-through test drives the app.
 *
 * Same aliases as the gallery build: every native module maps to the preview shim in
 * gallery/shim, react-native maps to react-native-web. Images become data URLs so the
 * page is self-contained and a missing asset shows up as a build error, not a blank.
 */
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';

const require = createRequire(import.meta.url);
const esbuild = require('/usr/lib/node_modules/tsx/node_modules/esbuild');

mkdirSync('dist', { recursive: true });

await esbuild.build({
  entryPoints: ['entry.tsx'],
  bundle: true,
  outfile: 'dist/app.js',
  format: 'iife',
  jsx: 'automatic',
  target: ['chrome110'],
  logLevel: 'warning',
  loader: { '.ttf': 'file', '.jpg': 'dataurl', '.png': 'dataurl', '.gif': 'dataurl', '.js': 'jsx' },
  alias: {
    'react': '../../node_modules/react', 'react-dom': '../../node_modules/react-dom',
    'expo-font': './shim/expo-font.ts',
    'react-native-safe-area-context': './shim/react-native-safe-area-context.tsx',
    'react-native-health-connect': './shim/react-native-health-connect.ts',
    '@react-native-async-storage/async-storage': './shim/async-storage.ts',
    'expo-status-bar': './shim/expo-status-bar.tsx',
    'expo-notifications': './shim/expo-notifications.ts',
    'expo-blur': '../../gallery/shim/expo-blur.tsx',
    'react-native': 'react-native-web',
    'react-native-svg': '../../gallery/shim/react-native-svg.tsx',
    '@shopify/react-native-skia': '../../gallery/shim/react-native-skia.tsx',
    'react-native-reanimated': '../../gallery/shim/react-native-reanimated.tsx',
  },
  define: {
    'process.env.NODE_ENV': '"development"',
    /* the app reads its Supabase config off process.env; the browser has no process,
       so the harness defines them empty and the app takes its built-in fallbacks */
    'process.env': '{}',
    __DEV__: 'true',
  },
});

await esbuild.build({
  entryPoints: ['barlab.tsx'],
  bundle: true,
  outfile: 'dist/barlab.js',
  format: 'iife',
  jsx: 'automatic',
  target: ['chrome110'],
  logLevel: 'warning',
  loader: { '.ttf': 'file', '.jpg': 'dataurl', '.png': 'dataurl', '.gif': 'dataurl', '.js': 'jsx' },
  alias: {
    'react': '../../node_modules/react', 'react-dom': '../../node_modules/react-dom',
    'react-dom/client': '../../node_modules/react-dom/client',
    'expo-font': './shim/expo-font.ts',
    'react-native-safe-area-context': './shim/react-native-safe-area-context.tsx',
    'react-native-health-connect': './shim/react-native-health-connect.ts',
    '@react-native-async-storage/async-storage': './shim/async-storage.ts',
    'expo-status-bar': './shim/expo-status-bar.tsx',
    'expo-notifications': './shim/expo-notifications.ts',
    'expo-blur': '../../gallery/shim/expo-blur.tsx',
    'react-native': 'react-native-web',
    'react-native-svg': '../../gallery/shim/react-native-svg.tsx',
    '@shopify/react-native-skia': '../../gallery/shim/react-native-skia.tsx',
    'react-native-reanimated': '../../gallery/shim/react-native-reanimated.tsx',
  },
  define: {
    'process.env.NODE_ENV': '"development"',
    /* the app reads its Supabase config off process.env; the browser has no process,
       so the harness defines them empty and the app takes its built-in fallbacks */
    'process.env': '{}',
    __DEV__: 'true',
  },
});

console.log('harness built');
