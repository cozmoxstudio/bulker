/**
 * Health Connect, against a stubbed phone.
 *
 * Two bugs this file exists for:
 *  - a read returns one page and a `pageToken` for the rest, and the token was never
 *    read, so a long day of steps or a month of weigh-ins came back truncated;
 *  - a Hydration record carries `volume.inMilliliters` / `inLiters`, and the parser
 *    looked for `volume.value`, so today's water was always zero.
 *
 * What this does not prove: that the real device returns this shape. The stub is
 * built from Health Connect's published record types; the phone is the proof.
 *
 * Run: node gallery/health.test.mjs
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const work = mkdtempSync(join(tmpdir(), 'bulker-health-'));

// ── the phone ─────────────────────────────────────────────────────────────────
let pages = [];
let seenOptions = [];
let granted = [];
const now = new Date();
const at = (h) => {
  const d = new Date(now);
  d.setHours(h, 0, 0, 0);
  return d.toISOString();
};

const module = {
  initialize: async () => true,
  requestPermission: async () => granted.map((t) => ({ accessType: 'read', recordType: t })),
  getGrantedPermissions: async () => granted.map((t) => ({ accessType: 'read', recordType: t })),
  readRecords: async (type, options) => {
    seenOptions.push({ type, pageToken: options?.pageToken });
    const queue = pages[type] ?? [];
    return queue.length ? queue.shift() : { records: [] };
  },
};

globalThis.require = (id) => {
  if (String(id).includes('health-connect')) return { default: module };
  throw new Error('unexpected require: ' + id);
};

const bundlePath = join(work, 'health.bundle.mjs');
execFileSync(
  'npx',
  ['--yes', 'esbuild@0.24.0', join(here, 'health.ts'), '--bundle', '--format=esm', '--log-level=error',
    /*
     * external, so the require stays a call the runner answers with the stub below.
     * Without it esbuild bundles the real package when node_modules happens to carry
     * it, and the test then passes or fails on what is installed rather than on the
     * code - the one thing a test may never do.
     */
    '--external:react-native-health-connect',
    `--outfile=${bundlePath}`],
  { stdio: 'inherit' },
);

const health = await import(bundlePath);

// ── runner ────────────────────────────────────────────────────────────────────
let passed = 0;
const failures = [];
const check = (name, cond, detail) => {
  if (cond) {
    passed += 1;
    console.log('  ✔ ' + name);
  } else {
    failures.push(name + (detail ? ' — ' + detail : ''));
    console.log('  ✘ ' + name + (detail ? ' — ' + detail : ''));
  }
};

const reset = () => {
  pages = {};
  seenOptions = [];
  granted = [];
};

console.log('\n1. a read that comes back in pages is read to the end');
reset();
granted = ['Steps'];
pages.Steps = [
  { records: [{ count: 100, startTime: at(9), endTime: at(10) }], pageToken: 'page-2' },
  { records: [{ count: 250, startTime: at(11), endTime: at(12) }], pageToken: 'page-3' },
  { records: [{ count: 50, startTime: at(13), endTime: at(14) }] },
];
const both = await health.readTodayStepsBoth();
check('all three pages were read', both?.records === 3, String(both?.records));
check('the total is every page, not the first', both?.raw === 400, String(both?.raw));
check('the first read had no token', seenOptions[0]?.pageToken === undefined);
check('the second read carried the token', seenOptions[1]?.pageToken === 'page-2');
check('the third carried the next one', seenOptions[2]?.pageToken === 'page-3');
check('the paging stopped when the token ran out', seenOptions.length === 3, String(seenOptions.length));

console.log('\n2. a single page is still one read');
reset();
granted = ['Steps'];
pages.Steps = [{ records: [{ count: 900, startTime: at(9), endTime: at(10) }] }];
const single = await health.readTodayStepsBoth();
check('the record was read', single?.records === 1);
check('one request was enough', seenOptions.length === 1);

console.log('\n3. the hour buckets use every page too');
reset();
granted = ['Steps'];
pages.Steps = [
  { records: [{ count: 120, startTime: at(8), endTime: at(9) }], pageToken: 'p2' },
  { records: [{ count: 80, startTime: at(14), endTime: at(15) }] },
];
const buckets = await health.readTodayBuckets();
check('the morning hour landed', buckets?.[4] === 120, String(buckets?.[4]));
check('the afternoon hour landed', buckets?.[7] === 80, String(buckets?.[7]));
check('both pages were asked for', seenOptions.length === 2);

console.log('\n4. the week is read day by day, each with its pages');
reset();
granted = ['Steps'];
pages.Steps = [];
for (let day = 0; day < 3; day += 1) {
  pages.Steps.push({ records: [{ count: 10, startTime: at(9), endTime: at(10) }], pageToken: 'more' });
  pages.Steps.push({ records: [{ count: 5, startTime: at(11), endTime: at(12) }] });
}
const week = await health.readStepsWeek(3);
check('three days came back', week.length === 3, JSON.stringify(week));
check('each day is both of its pages', week.every((v) => v === 15), JSON.stringify(week));
check('six reads for three days', seenOptions.length === 6, String(seenOptions.length));

console.log('\n5. water is read from the unit the record actually carries');
reset();
granted = ['Hydration'];
pages.Hydration = [
  {
    records: [
      { startTime: at(8), endTime: at(8), volume: { inMilliliters: 250, inLiters: 0.25 } },
      { startTime: at(10), endTime: at(10), volume: { inMilliliters: 500, inLiters: 0.5 } },
      { startTime: at(12), endTime: at(12), volume: { inLiters: 0.75, inMilliliters: 750 } },
    ],
  },
];
const summary = await health.readHealthSummary();
check('today water is not zero', summary.waterMl === 1500, String(summary.waterMl));

console.log('\n6. the other volume shapes still parse');
reset();
granted = ['Hydration'];
pages.Hydration = [{ records: [{ startTime: at(9), endTime: at(9), volume: { inLiters: 1.5 } }] }];
const litresOnly = await health.readHealthSummary();
check('litres convert to millilitres', litresOnly.waterMl === 1500, String(litresOnly.waterMl));
reset();
granted = ['Hydration'];
pages.Hydration = [{ records: [{ startTime: at(9), endTime: at(9), volume: { unit: 'liters', value: 0.4 } }] }];
const oldShape = await health.readHealthSummary();
check('a {unit, value} volume still works', oldShape.waterMl === 400, String(oldShape.waterMl));
reset();
granted = ['Hydration'];
pages.Hydration = [{ records: [{ startTime: at(9), endTime: at(9), volume: undefined }] }];
const noVolume = await health.readHealthSummary();
check('a record with no volume is zero, not NaN', noVolume.waterMl === 0, String(noVolume.waterMl));

console.log('\n7. a type that was not granted is still null, not zero');
reset();
granted = ['Steps'];
pages.Steps = [{ records: [{ count: 500, startTime: at(9), endTime: at(10) }] }];
const noHydration = await health.readHealthSummary();
check('water is null, not 0', noHydration.waterMl === null, String(noHydration.waterMl));

console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) {
  for (const f of failures) console.error('  ✘ ' + f);
  process.exit(1);
}
