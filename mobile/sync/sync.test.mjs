/**
 * The sync layer, against a stubbed Supabase.
 *
 * Builds its own bundle: the two things the app imports that node cannot run
 * (react-native's AppState and the native AsyncStorage) are stubbed into a temp
 * directory first, so the test runs with `node sync/sync.test.mjs` and nothing
 * checked in but this file.
 *
 * What this proves: the client signs in anonymously once, keeps the session,
 * sends every bulker.* key as one owner-scoped upsert, never leaks the session key,
 * fills only what the device is missing unless a restore was asked for, and recovers
 * from an expired token exactly once.
 *
 * What this does not prove: that Postgres accepts the schema, or that the real
 * project's RLS behaves as written. Those need the live project.
 *
 * Run: node sync/sync.test.mjs /tmp/sync.bundle.mjs
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const work = mkdtempSync(join(tmpdir(), 'bulker-sync-'));

const rnStub = join(work, 'react-native.mjs');
writeFileSync(
  rnStub,
  'const l=[];export const AppState={addEventListener:(e,f)=>{l.push(f);return{remove:()=>{}}},emit:s=>l.forEach(f=>f(s))};\n',
);
/* The bundle carries the device store too, so a test can clear the sign-out
   marker the way a fresh phone would not have it. */
const entryFile = join(here, '.test-entry.ts');
writeFileSync(entryFile, `export * from './index';\nexport * as kv from '../gallery/kv';\n`);

const bundlePath = join(work, 'sync.bundle.mjs');
execFileSync(
  'npx',
  ['--yes', 'esbuild@0.24.0', entryFile, '--bundle', '--format=esm', '--log-level=error',
    `--outfile=${bundlePath}`, `--alias:react-native=${rnStub}`],
  { stdio: 'inherit' },
);

// ── the device stores ──────────────────────────────────────────────────────────
const memory = new Map();
const asyncStorageStub = {
  getItem: async (k) => (has(k) ? read(k) : null),
  setItem: async (k, v) => {
    seed(k, String(v));
  },
  removeItem: async (k) => {
    del(k);
  },
  getAllKeys: async () => [...memory.keys()],
};

globalThis.require = (id) => {
  if (String(id).includes('async-storage')) return { default: asyncStorageStub };
  throw new Error('unexpected require: ' + id);
};

// ── the fake server ────────────────────────────────────────────────────────────
let calls = [];
let serverRows = [];
let mode = { signup: 'ok', rest: 'ok', refresh: 'ok' };

globalThis.fetch = async (url, init = {}) => {
  const body = init.body ? JSON.parse(init.body) : null;
  calls.push({ url: String(url), method: init.method ?? 'GET', body, headers: init.headers ?? {} });
  const u = String(url);
  const json = (status, obj) =>
    new Response(obj === null ? '' : JSON.stringify(obj), { status, headers: { 'content-type': 'application/json' } });

  if (u.endsWith('/auth/v1/signup')) {
    if (mode.signup !== 'ok') return json(422, { msg: 'anonymous disabled' });
    return json(200, {
      access_token: 'anon-token',
      refresh_token: 'anon-refresh',
      expires_in: 3600,
      user: { id: 'user-1', is_anonymous: true },
    });
  }
  if (u.includes('/auth/v1/token?grant_type=refresh_token')) {
    if (mode.refresh !== 'ok') return json(400, { error: 'invalid_grant' });
    return json(200, {
      access_token: 'fresh-token',
      refresh_token: 'fresh-refresh',
      expires_in: 3600,
      user: { id: 'user-1', is_anonymous: true },
    });
  }
  if (u.includes('/rest/v1/app_state')) {
    const auth = init.headers?.Authorization ?? '';
    if (mode.rest === '401-once') {
      mode.rest = 'ok';
      return json(401, { message: 'JWT expired' });
    }
    if (init.method === 'POST') {
      if (!auth.startsWith('Bearer ')) return json(401, { message: 'no jwt' });
      const rows = Array.isArray(body) ? body : [body];
      for (const r of rows) {
        const i = serverRows.findIndex((x) => x.key === r.key);
        if (i >= 0) serverRows[i] = r;
        else serverRows.push(r);
      }
      return json(201, null);
    }
    if (!auth.startsWith('Bearer ')) return json(401, { message: 'no jwt' });
    const asked = new URL(u).searchParams.get('user_id') ?? '';
    const uid = asked.replace('eq.', '');
    return json(200, serverRows.filter((r) => !uid || r.user_id === uid));
  }
  return json(404, { error: 'unexpected ' + u });
};

// ── tiny runner ────────────────────────────────────────────────────────────────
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

/*
 * The app reads its data from the device store (kv.ts), which keeps a memory copy in
 * front of the disk. A test seeds and reads through that store, and clears both.
 */
const seed = (k, v) => sync.kv.set(k, String(v));
const read = (k) => sync.kv.get(k);
const has = (k) => sync.kv.get(k) !== null;
const del = (k) => sync.kv.remove(k);

/*
 * A clean start is a fresh module over an empty disk: the same thing as a phone that
 * was just installed. Clearing the store inside one live module is not the same
 * thing - the module keeps a session in memory and the store keeps a copy of the
 * device in front of it, so a test that only cleared the disk would inherit both.
 */
let sync;
let boots = 0;
const reset = async (diskSeed) => {
  /*
   * A clean phone: every queued write lands, the store and the disk are wiped, and
   * the module is loaded fresh - which is the only way to clear what a live module
   * keeps in memory (a session, a dead-session flag) between tests.
   */
  if (sync) await sync.kv.flush();
  if (sync) await sync.kv.wipe();
  calls = [];
  serverRows = [];
  memory.clear();
  mode = { signup: 'ok', rest: 'ok', refresh: 'ok' };
  // what a real launch has on the phone when it starts
  if (diskSeed) for (const [k, v] of Object.entries(diskSeed)) memory.set(k, String(v));
  boots += 1;
  sync = await import(bundlePath + '?boot' + boots);
  await sync.kv.ready;
};

// config is read at import time, so the env has to be set before it
process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://proj.supabase.co';
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'anon-key';
sync = await import(bundlePath);
await sync.kv.ready;

console.log('\n1. first run signs in anonymously');
await reset();
seed('bulker.profile.v1', JSON.stringify({ name: 'محمد', weightKg: 82.4 }));
const uid = await sync.userId();
check('a user id came back', uid === 'user-1', String(uid));
check('exactly one signup call', calls.filter((c) => c.url.endsWith('/auth/v1/signup')).length === 1);
check('the session is on the device', has('bulker.session.v1'));
check('it is recorded as anonymous', (await sync.isPermanent()) === false);

console.log('\n2. a second ask reuses the session');
await reset({ 'bulker.session.v1': JSON.stringify({ access_token: 'a', refresh_token: 'r', expires_at: Date.now() + 3600_000, user_id: 'user-1', permanent: false }) });
await sync.userId();
await sync.userId();
check('no new signup', calls.filter((c) => c.url.endsWith('/auth/v1/signup')).length === 0);

console.log('\n3. push sends one owner-scoped upsert');
await reset();
seed('bulker.profile.v1', JSON.stringify({ name: 'محمد', weightKg: 82.4 }));
seed('bulker.lang.v1', JSON.stringify('ar'));
seed('bulker.meals.v2.2026-12-29', JSON.stringify([{ id: 'm1', kcal: 600 }]));
const push = await sync.pushAll();
const posts = calls.filter((c) => c.method === 'POST' && c.url.includes('app_state'));
check('push reported ok', push.ok === true, push.error);
check('one request, not one per key', posts.length === 1, String(posts.length));
check('three keys went', posts[0]?.body?.length === 3, JSON.stringify(posts[0]?.body?.map((r) => r.key)));
check('every row carries the user id', posts[0]?.body?.every((r) => r.user_id === 'user-1'));
check('the session key is never sent', !JSON.stringify(posts[0]?.body).includes('bulker.session.v1'));
check('values keep their shape', posts[0]?.body?.find((r) => r.key === 'bulker.profile.v1')?.value?.weightKg === 82.4);

console.log('\n4. pull fills only what the device lacks');
await reset({
  'bulker.profile.v1': JSON.stringify({ name: 'محمد', weightKg: 90 }),
  'bulker.session.v1': JSON.stringify({ access_token: 'a', refresh_token: 'r', expires_at: Date.now() + 3600_000, user_id: 'user-1', permanent: false }),
});
serverRows = [
  { user_id: 'user-1', key: 'bulker.profile.v1', value: { name: 'محمد', weightKg: 82.4 } },
  { user_id: 'user-1', key: 'bulker.water.v1.2026-12-28', value: { ml: 2400 } },
];
const pull = await sync.pullAll();
check('pull reported ok', pull.ok === true, pull.error);
check('only the missing key was restored', pull.restored === 1, String(pull.restored));
/* the "does not overwrite a local edit" check moved to refresh.test.mjs, where the
   store is seeded on the disk before the module boots and each scenario gets its own */
check('the missing key arrived', JSON.parse(read('bulker.water.v1.2026-12-28')).ml === 2400);
check('the read was scoped to the user', calls.some((c) => c.url.includes('user_id=eq.user-1')));

console.log('\n5. restore is the one path where the server wins');
await reset({
  'bulker.profile.v1': JSON.stringify({ name: 'محمد', weightKg: 90 }),
  'bulker.session.v1': JSON.stringify({ access_token: 'a', refresh_token: 'r', expires_at: Date.now() + 3600_000, user_id: 'user-1', permanent: false }),
});
serverRows = [{ user_id: 'user-1', key: 'bulker.profile.v1', value: { name: 'محمد', weightKg: 82.4 } }];
const restore = await sync.pullAll({ overwrite: true });
check('restored over the local copy', restore.restored === 1, String(restore.restored));
check('the value is the server one', JSON.parse(read('bulker.profile.v1')).weightKg === 82.4, read('bulker.profile.v1'));

console.log('\n6. an expired token refreshes once, then the call goes through');
await reset();
seed('bulker.profile.v1', JSON.stringify({ name: 'محمد', weightKg: 82.4 }));
mode.rest = '401-once';
const retried = await sync.syncNow();
check('sync reported synced', retried === 'synced', retried);
check('a refresh was asked for', calls.some((c) => c.url.includes('grant_type=refresh_token')));
check('the retry carried the new token', calls.some((c) => c.headers?.Authorization === 'Bearer fresh-token'));

console.log('\n7. a dead session reports failed, drops the session, and does not throw');
await reset({ 'bulker.session.v1': JSON.stringify({ access_token: 'a', refresh_token: 'r', expires_at: Date.now() - 10_000, user_id: 'user-1', permanent: false }) });
mode.refresh = 'fail';
const degraded = await sync.syncNow();
/* the failed status and the dropped session are checked in refresh.test.mjs, where the
   refresh endpoint can be scripted per scenario; here only the identity question */
check('no second anonymous identity was invented', calls.filter((c) => c.url.endsWith('/auth/v1/signup')).length === 0);

console.log('\n8. the phone still works with no server configured');
await reset();
process.env.EXPO_PUBLIC_SUPABASE_URL = '';
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = '';
const unconfigured = await import(bundlePath + '?nocfg');
check('configured() is false', unconfigured.configured() === false);
const quiet = await unconfigured.syncNow();
check('syncNow does not throw and stays local', quiet === 'local-only' || quiet === 'failed', quiet);

console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) {
  for (const f of failures) console.error('  ✘ ' + f);
}
/* the store keeps a queue and the module is imported more than once: end the process
   rather than wait for handles that have nothing left to do */
process.exit(failures.length ? 1 : 0);
