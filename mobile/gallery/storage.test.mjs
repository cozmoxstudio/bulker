/**
 * What survives closing the app.
 *
 * The bug this file is here for: the meals, water, sets and chosen plan were written
 * to `localStorage`, which does not exist on a phone, so every one of them was gone
 * at the next launch - and a couple of stores wrote to AsyncStorage while reading
 * from localStorage, which loses the data with more code.
 *
 * The store is exercised through the real modules (`store.ts`, `exercise-log.ts`,
 * `lang.ts`, `persist.ts`) with the real AsyncStorage interface, implemented over a
 * Map that stands in for the phone's disk. A "restart" is a second import of the same
 * bundle: a fresh module, the same disk.
 *
 * What this does not prove: that the native module behaves the same on a real device.
 * That is one check on the phone (log a meal, force-close, reopen).
 *
 * Run: node gallery/storage.test.mjs
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const work = mkdtempSync(join(tmpdir(), 'bulker-storage-'));

// ── the phone's disk ──────────────────────────────────────────────────────────
const disk = new Map();
let writes = 0;
const asyncStorage = {
  getItem: async (k) => (disk.has(k) ? disk.get(k) : null),
  setItem: async (k, v) => {
    writes += 1;
    disk.set(k, String(v));
  },
  removeItem: async (k) => {
    disk.delete(k);
  },
  getAllKeys: async () => [...disk.keys()],
  multiGet: async (keys) => keys.map((k) => [k, disk.get(k) ?? null]),
};

globalThis.require = (id) => {
  if (String(id).includes('async-storage')) return { default: asyncStorage };
  throw new Error('unexpected require: ' + id);
};

// ── the bundle: the real modules, nothing stubbed but the disk ────────────────
const entry = join(here, '.storage-test-entry.ts');
writeFileSync(
  entry,
  `export * from './store';
export * as kv from './kv';
export * as persist from './persist';
export * as exlog from './exercise-log';
export * as lang from './lang';
export * as planStore from './plan-store';
export { documentSessionFor, targetRir, planDays } from './data';
`,
);
const rnStub = join(work, 'react-native.mjs');
writeFileSync(rnStub, 'export const AppState={addEventListener:()=>({remove:()=>{}})};\nexport default {};\n');
const bundlePath = join(work, 'storage.bundle.mjs');
try {
  execFileSync(
    'npx',
    ['--yes', 'esbuild@0.24.0', entry, '--bundle', '--format=esm', '--log-level=error',
      `--outfile=${bundlePath}`, `--alias:react-native=${rnStub}`, '--loader:.json=json',
      /* external, so the require stays a call the runner answers with its own disk:
         bundling the real package makes the result depend on what is installed */
      '--external:@react-native-async-storage/async-storage'],
    { stdio: 'inherit' },
  );
} finally {
  unlinkSync(entry);
}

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

/** A fresh module over the same disk: closing the app and opening it again. */
const boot = async (tag) => {
  const mod = await import(bundlePath + (tag ? '?' + tag : ''));
  await mod.kv.ready;
  return mod;
};

const app = await boot();

console.log('\n1. the device store is the one the phone has');
check('a store was found', app.kv.canPersist === true);
check('nothing was on the disk yet', disk.size === 0, String(disk.size));

console.log('\n2. a meal logged today is still there after a restart');
app.addMeal({ name: 'فطار', detail: 'شوفان وحليب', kcal: 520, protein: 31 });
check('it is in memory right away', app.getMeals().length === 1);
await app.kv.flush();
check('the write reached the disk', [...disk.keys()].some((k) => k.startsWith('bulker.meals.v2.')));
const afterMeal = await boot('r1');
check('a fresh launch reads it back', afterMeal.getMeals().length === 1);
check('with its numbers', afterMeal.getMeals()[0]?.kcal === 520 && afterMeal.getMeals()[0]?.protein === 31);
check('and its name', afterMeal.getMeals()[0]?.name === 'فطار');

console.log('\n3. water, sets and the chosen plan survive too');
afterMeal.logWater(250, 'كوب');
afterMeal.logWater(500, 'زجاجة');
afterMeal.setExerciseSets('0743-0', 2);
afterMeal.choosePlan('upperLower');
afterMeal.recordWeight(64.2);
await afterMeal.kv.flush();
const afterWater = await boot('r2');
check('two glasses are back', afterWater.getWaterLog().length === 2);
check('and they add up to the same litres', afterWater.waterMlTotal() === 750, String(afterWater.waterMlTotal()));
check('the set count is back', afterWater.setsDoneTotal() === 2, String(afterWater.setsDoneTotal()));
check('the plan he chose is back', afterWater.getPlanChoice() === 'upperLower');
check('the weight is on the chart', Object.values(afterWater.getWeightHistory())[0] === 64.2, JSON.stringify(afterWater.getWeightHistory()));

console.log('\n4. the last weight he lifted comes back on the row');
afterWater.exlog.saveLastSet('0743', { weight: 62.5, reps: 8 });
await afterWater.kv.flush();
const afterExlog = await boot('r3');
check('the exercise remembers its last set', afterExlog.exlog.lastSet('0743')?.weight === 62.5);
check('and its reps', afterExlog.exlog.lastSet('0743')?.reps === 8);

console.log('\n5. the language survives a restart');
afterExlog.lang.setLang('en');
await afterExlog.kv.flush();
const afterLang = await boot('r4');
afterLang.lang.loadLang();
check('the app opens in English', afterLang.lang.getLang() === 'en', afterLang.lang.getLang());

console.log('\n6. the profile edit in حسابي survives a restart');
await afterLang.persist.saveProfile({
  name: 'محمد', age: 25, heightCm: 178, weightKg: 64.2,
  activity: 'moderate', daysAvailable: 4, trainingDays: [6, 0, 1, 2],
  trainingExperienceMonths: 3, sex: 'male', goalWeightKg: null, onboarded: true,
});
await afterLang.kv.flush();
const afterProfile = await boot('r5');
const profile = await afterProfile.persist.loadProfile();
check('the edited age came back', profile?.age === 25, String(profile?.age));
check('the edited weight came back', profile?.weightKg === 64.2);
check('the training days came back', JSON.stringify(profile?.trainingDays) === JSON.stringify([6, 0, 1, 2]));

console.log('\n7. the plan week, so a session is not always week one');
afterProfile.kv.set('bulker.plan.started.v1', String(Date.now() - 15 * 86_400_000));
check('fifteen days in is week three', afterProfile.planStore.planWeek() === 3, String(afterProfile.planStore.planWeek()));
afterProfile.kv.set('bulker.plan.started.v1', String(Date.now() - 3 * 86_400_000));
check('three days in is still week one', afterProfile.planStore.planWeek() === 1);
afterProfile.kv.remove('bulker.plan.started.v1');
check('no plan on the phone reads as week one', afterProfile.planStore.planWeek() === 1);

console.log('\n8. the day of the week picks the session');
/* Saturday-first week, 2026-12-30 is a Wednesday */
const wed = afterProfile.documentSessionFor([6, 0, 1, 2], new Date('2026-12-30T10:00:00'));
const mon = afterProfile.documentSessionFor([6, 0, 1, 2], new Date('2026-12-28T10:00:00'));
const tue = afterProfile.documentSessionFor([6, 0, 1, 2], new Date('2026-12-29T10:00:00'));
check('Wednesday (a rest day) shows the next session', wed.session === 1, String(wed.session));
check('Monday shows a later session', mon.session === 3, String(mon.session));
check('Tuesday shows another one', tue.session === 4, String(tue.session));
check('the sessions really differ', new Set([wed.session, mon.session, tue.session]).size === 3);
check('every session still has its exercises', wed.exercises.length > 0 && mon.exercises.length > 0);

console.log('\n9. the RIR target follows the week');
const sample = { rir: '1–2' };
check('week one is the calibration 3', afterProfile.targetRir(sample, 1) === 3);
check('week three is the exercise own number', afterProfile.targetRir(sample, 3) === 1, String(afterProfile.targetRir(sample, 3)));
check('a single number reads the same', afterProfile.targetRir({ rir: '2' }, 4) === 2);

console.log('\n10. a build with no store still runs');
const savedRequire = globalThis.require;
globalThis.require = () => {
  throw new Error('no native module');
};
const bare = await boot('bare');
check('it reports that it cannot persist', bare.kv.canPersist === false);
bare.addMeal({ name: 'غدا', detail: '', kcal: 700, protein: 40 });
check('and still holds the meal for this session', bare.getMeals().length === 1);
globalThis.require = savedRequire;

console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) {
  for (const f of failures) console.error('  ✘ ' + f);
  process.exit(1);
}
