/**
 * The water reminders through the real module.
 *
 * Bundles notify.ts and the water store with the phone's notification API stubbed
 * (the way sync/sync.test.mjs stubs Supabase), then drives the switch and the log:
 *
 *   1. switching water on gives the phone dated reminders built from the day's need;
 *   2. logging the day's need cancels the rest of today's and leaves the days after it;
 *   3. undoing a glass below the need brings today's back;
 *   4. a day that is already complete schedules nothing for today, and the other
 *      reminders (workout, steps, summary) are untouched.
 *
 * What this proves: the logic and the wiring, through the code that ships.
 * What it does not prove: that Android delivers a dated notification at the minute
 * it says (that needs a device and, on Android 14+, the exact-alarm permission), or
 * anything about the real expo-notifications module.
 *
 * Run: node gallery/notify-water.test.mjs
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const here = dirname(fileURLToPath(import.meta.url));
const work = mkdtempSync(join(tmpdir(), 'bulker-water-'));

// ── the two modules the app imports that node cannot run ──────────────────────
const reactStub = join(work, 'react.mjs');
writeFileSync(
  reactStub,
  'const useState=(v)=>[typeof v==="function"?v():v,()=>{}];const useEffect=()=>{};const useMemo=(f)=>f();' +
    'export {useState,useEffect,useMemo};export default {useState,useEffect,useMemo};\n',
);

const entry = join(work, 'entry.ts');
writeFileSync(entry, `export * from ${JSON.stringify(join(here, 'notify.ts'))};\nexport * from ${JSON.stringify(join(here, 'store.ts'))};\n`);

const bundle = join(work, 'water.bundle.mjs');
execFileSync(
  'npx',
  [
    '--yes',
    'esbuild@0.24.0',
    entry,
    '--bundle',
    '--format=esm',
    '--log-level=error',
    `--outfile=${bundle}`,
    `--alias:react=${reactStub}`,
    '--external:expo-notifications',
    '--external:@react-native-async-storage/async-storage',
    /* external so the runner's stub answers it: bundling the real package would
       make this test pass or fail on what happens to be installed */
    '--external:react-native-health-connect',
  ],
  { stdio: 'inherit' },
);

// ── the phone's notification centre, in memory ────────────────────────────────
let scheduled = [];
const notifications = {
  setNotificationHandler: () => {},
  getPermissionsAsync: async () => ({ status: 'granted', granted: true }),
  requestPermissionsAsync: async () => ({ status: 'granted', granted: true }),
  setNotificationChannelAsync: async () => null,
  getAllScheduledNotificationsAsync: async () => scheduled.slice(),
  cancelScheduledNotificationAsync: async (id) => {
    scheduled = scheduled.filter((s) => s.identifier !== id);
    return null;
  },
  scheduleNotificationAsync: async (req) => {
    scheduled.push(req);
    return req.identifier;
  },
};

const memory = new Map();
const asyncStorage = {
  getItem: async (k) => (memory.has(k) ? memory.get(k) : null),
  setItem: async (k, v) => {
    memory.set(k, String(v));
  },
  removeItem: async (k) => {
    memory.delete(k);
  },
  /*
   * getAllKeys is not decoration: kv.ts hydrates the app's whole store from the
   * device at launch, so a backend without it is treated as no backend at all and
   * every switch silently fails to save. The real AsyncStorage has it.
   */
  getAllKeys: async () => [...memory.keys()],
};

globalThis.require = (id) => {
  if (String(id).includes('async-storage')) return { default: asyncStorage };
  if (String(id).includes('expo-notifications')) return { default: notifications };
  throw new Error('unexpected require: ' + id);
};

const mod = await import(bundle);

const settle = () => new Promise((r) => setTimeout(r, 60));
const stamp = (d) => `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`;
const today = stamp(new Date());
const water = () => scheduled.filter((s) => s.content?.data?.kind === 'water');
const waterToday = () => water().filter((s) => s.content.data.day === today);
const waterAhead = () => water().filter((s) => s.content.data.day !== today);

let checks = 0;
const test = async (name, fn) => {
  await fn();
  checks += 1;
  console.log(`ok ${checks} — ${name}`);
};

const target = mod.waterTargetFor(mod.getProfile());

await test('the switch gives the phone dated water reminders, one per glass left', async () => {
  const result = await mod.setNotifySetting('water', true);
  assert.equal(result.ok, true, 'the switch reported success');
  assert.equal(result.settings.water, true);
  assert.ok(water().length > 0, 'something was scheduled');
  const glasses = Math.ceil(target / 240);
  const todayCount = waterToday().length;
  assert.ok(todayCount > 0 && todayCount <= glasses, `today has ${todayCount} of ${glasses} glasses`);
  for (const s of water()) {
    assert.equal(s.trigger?.type, 'date', 'a water reminder is a dated one-off, not a repeating hour');
    assert.ok(s.trigger.date instanceof Date);
    assert.ok(s.trigger.date.getTime() > Date.now(), 'nothing in the past');
    assert.ok(s.content.body && s.content.title, 'it carries words');
  }
});

await test('the days ahead are planned too, so a closed app keeps its reminders', async () => {
  assert.ok(waterAhead().length > 0);
});

await test('logging the day\'s need stops today\'s reminders and leaves the rest', async () => {
  const aheadBefore = waterAhead().length;
  mod.logWater(target, 'اختبار');
  await settle();
  assert.equal(waterToday().length, 0, 'no water reminder is left for today');
  assert.equal(waterAhead().length, aheadBefore, 'the days after today are untouched');
  assert.equal(mod.todayWaterPlan().reachedGoal, true);
});

await test('the other reminders survive a met water goal', async () => {
  await mod.setNotifySetting('summary', true);
  assert.ok(scheduled.some((s) => s.content?.data?.kind === 'summary'), 'the summary is still scheduled');
  assert.equal(waterToday().length, 0);
});

await test('undoing a glass below the need brings today\'s reminders back', async () => {
  mod.undoWater();
  await settle();
  assert.ok(waterToday().length > 0, 'today has reminders again');
  assert.equal(mod.todayWaterPlan().reachedGoal, false);
});

await test('a day already complete schedules nothing for today when the plan is rebuilt', async () => {
  mod.logWater(target, 'اختبار');
  await settle();
  const aheadBefore = waterAhead().length;
  await mod.reschedule(await mod.loadNotifySettings());
  assert.equal(waterToday().length, 0);
  assert.equal(waterAhead().length, aheadBefore, 'the days after today came back unchanged');
});

await test('turning the switch off takes every water reminder away', async () => {
  const result = await mod.setNotifySetting('water', false);
  assert.equal(result.settings.water, false);
  assert.equal(water().length, 0);
  assert.ok(scheduled.some((s) => s.content?.data?.kind === 'summary'), 'the summary stayed');
});

/* ── the weight question, every 14 days ───────────────────────────────────── */
const weight = () => scheduled.filter((s) => s.content?.data?.kind === 'weight');

await test('no weight on record, no question to ask', async () => {
  const result = await mod.setNotifySetting('weight', true);
  assert.equal(result.settings.weight, true);
  assert.equal(weight().length, 0, 'nothing is asked before he has ever weighed himself');
});

await test('a weight logged today puts the question 14 days out, in the evening', async () => {
  mod.updateProfile({ weightKg: 65 });
  await settle();
  await mod.reschedule(await mod.loadNotifySettings());
  const list = weight();
  assert.equal(list.length, 1);
  const at = list[0].trigger.date;
  const days = Math.round((at.getTime() - Date.now()) / 86400000);
  assert.ok(days >= 13 && days <= 14, `due in ${days} days`);
  assert.equal(at.getHours(), 20);
  assert.match(list[0].content.body, /آخر مرة وزنت|وزنك اتغير/);
});

await test('a weight inside the 14 days moves the question with it', async () => {
  const before = weight()[0].trigger.date.getTime();
  mod.updateProfile({ weightKg: 65.4 });
  await settle();
  await mod.reschedule(await mod.loadNotifySettings());
  const after = weight()[0].trigger.date.getTime();
  assert.ok(after >= before, 'the question never moves earlier');
  assert.equal(weight().length, 1, 'still exactly one question');
});

console.log(`\n${checks} checks passed.`);
