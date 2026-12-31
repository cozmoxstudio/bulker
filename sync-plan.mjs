/**
 * gallery/ is the browser preview, mobile/gallery/ is the app. The app's copy is the source of
 * truth for everything the plan and its numbers depend on; the preview reads a copy so its
 * bundle builds unchanged. This keeps the copy honest.
 *
 *   node sync-plan.mjs          copy mobile/gallery -> gallery
 *   node sync-plan.mjs --check  exit 1 when the two differ (what `npm run test:engine` runs)
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';

/** Files where a second hand-maintained copy is how the two trees drifted apart in the first place. */
const FILES = [
  'plan-engine.ts',
  'plan-rules.json',
  'plan-injury-exclusions.json',
  'plan-data.ts',
  'data.ts',
  'exercise-why.ts',
  'logs.ts',
  'store.ts',
  /* the device store every one of the above reads and writes through */
  'kv.ts',
];

const check = process.argv.includes('--check');
const drift = [];
for (const f of FILES) {
  const src = `mobile/gallery/${f}`;
  const dst = `gallery/${f}`;
  if (!existsSync(src)) {
    console.error(`sync-plan: missing source ${src}`);
    process.exit(1);
  }
  const a = readFileSync(src, 'utf8');
  const b = existsSync(dst) ? readFileSync(dst, 'utf8') : null;
  if (a === b) continue;
  if (check) drift.push(f);
  else writeFileSync(dst, a);
}

if (drift.length) {
  console.error(`sync-plan: out of sync with mobile/gallery -> ${drift.join(', ')}`);
  console.error('sync-plan: run `node sync-plan.mjs` (mobile/gallery is the source of truth)');
  process.exit(1);
}
if (!check) console.log(`sync-plan: copied ${FILES.length} files into gallery/`);
