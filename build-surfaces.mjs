import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const esbuild = require('/usr/lib/node_modules/tsx/node_modules/esbuild');
await esbuild.build({
  entryPoints: ['gallery/surfaces.tsx'],
  bundle: true,
  outfile: 'gallery/dist/surfaces.js',
  format: 'iife',
  jsx: 'automatic',
  loader: { '.js': 'jsx' },
  target: ['chrome110'],
  minify: false,
  logLevel: 'error',
  alias: { 'expo-blur': './gallery/shim/expo-blur.tsx', 'react-native': 'react-native-web', 'react-native-svg': './gallery/shim/react-native-svg.tsx' , '@shopify/react-native-skia': './gallery/shim/react-native-skia.tsx', 'react-native-reanimated': './gallery/shim/react-native-reanimated.tsx'},
  define: { 'process.env.NODE_ENV': '"production"', __DEV__: 'false' },
});
console.log('surfaces built');
