import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const esbuild = require('/usr/lib/node_modules/tsx/node_modules/esbuild');
import { cpSync, mkdirSync } from 'node:fs';

const out = 'gallery/dist';
mkdirSync('gallery/fonts', { recursive: true });
cpSync('assets/fonts', 'gallery/fonts', { recursive: true });

await esbuild.build({
  entryPoints: ['gallery/index.tsx'],
  bundle: true,
  outfile: out + '/gallery.js',
  format: 'iife',
  jsx: 'automatic',
  target: ['chrome110'],
  minify: false,
  logLevel: 'info',
  alias: { 'expo-blur': './gallery/shim/expo-blur.tsx', 'react-native': 'react-native-web', 'react-native-svg': './gallery/shim/react-native-svg.tsx' , '@shopify/react-native-skia': './gallery/shim/react-native-skia.tsx', 'react-native-reanimated': './gallery/shim/react-native-reanimated.tsx'},
  define: { 'process.env.NODE_ENV': '"production"', __DEV__: 'false' },
  loader: { '.ttf': 'file' },
});
