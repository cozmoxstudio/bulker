import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';

const require = createRequire(import.meta.url);
const esbuild = require('/usr/lib/node_modules/tsx/node_modules/esbuild');

mkdirSync('dist', { recursive: true });

await esbuild.build({
  entryPoints: ['unit-measure.tsx'],
  bundle: true,
  outfile: 'dist/unit-measure.js',
  format: 'iife',
  jsx: 'automatic',
  target: ['chrome110'],
  logLevel: 'error',
  loader: { '.ttf': 'file' },
  alias: {
    react: '../../node_modules/react',
    'react-dom': '../../node_modules/react-dom',
    'react-native': 'react-native-web',
  },
  define: { 'process.env.NODE_ENV': '"production"', __DEV__: 'false' },
});
console.log('unit-measure built');
