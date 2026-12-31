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
const bundlePath = join(work, 'sync.bundle.mjs');
/* the bundle carries the device store too: the test seeds through it (see below) */
const entry = join(work, 'sync-entry.ts');
writeFileSync(
  entry,
  `export * from ${JSON.stringify(join(here, 'index.ts'))};\nexport * as kv from ${JSON.stringify(join(here, '..', 'gallery', 'kv.ts'))};\n`,
);
execFileSync(
  'npx',
  ['--yes', 'esbuild@0.24.0', entry, '--bundle', '--format=esm', '--log-level=error',
    `--outfile=${bundlePath}`, `--alias:react-native=${rnStub}`],
  { stdio: 'inherit' },
);

// ── the device stores ──────────────────────────────────────────────────────────
/* the raw map is the phone's disk; the app reads kv.ts, which fills from it */
const disk = new Map();
const asyncStorageStub = {
  getItem: async (k) => (disk.has(k) ? disk.get(k) : null),
  setItem: async (k, v) => {
    disk.set(k, String(v));
  },
  removeItem: async (k) => {
    disk.delete(k);
  },
  getAllKeys: async () => [...disk.keys()],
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

const reset = async () => {
  calls = [];
  serverRows = [];
  memory.clear();
  mode = { signup: 'ok', rest: 'ok', refresh: 'ok' };
  // the module keeps the live session in memory; drop it so a test starts clean
  await sync.signOut();
  /*
   * signOut leaves a deliberate sign-out flag on the device (that is the whole
   * point of it: the door stays shut until he signs in). A test that starts clean
   * is a device that never signed out, so the flag - and the session the sign-out
   * wrote - go too.
   */
  memory.clear();
};

// config is read at import time, so the env has to be set before it
process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://proj.supabase.co';
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'anon-key';
const sync = await import(bundlePath);
/*
 * The app reads a map that kv.ts fills from the device, so a test that writes to
 * the raw map is writing somewhere nothing reads. These four calls keep their old
 * names and go through kv, and the device read is finished before anything is
 * seeded.
 */
const kv = sync.kv;
await kv.ready;
const memory = {
  set: (k, v) => kv.set(k, String(v)),
  get: (k) => kv.get(k),
  has: (k) => kv.get(k) !== null,
  clear: () => {
    for (const k of kv.keys()) kv.remove(k);
  },
};

console.log('\n1. first run signs in anonymously');
await reset();
memory.set('bulker.profile.v1', JSON.stringify({ name: 'محمد', weightKg: 82.4 }));
const uid = await sync.userId();
check('a user id came back', uid === 'user-1', String(uid));
check('exactly one signup call', calls.filter((c) => c.url.endsWith('/auth/v1/signup')).length === 1);
check('the session is on the device', memory.has('bulker.session.v1'));
check('it is recorded as anonymous', (await sync.isPermanent()) === false);

console.log('\n2. a second ask reuses the session');
await reset();
memory.set('bulker.session.v1', JSON.stringify({ access_token: 'a', refresh_token: 'r', expires_at: Date.now() + 3600_000, user_id: 'user-1', permanent: false }));
await sync.userId();
await sync.userId();
check('no new signup', calls.filter((c) => c.url.endsWith('/auth/v1/signup')).length === 0);

console.log('\n3. push sends one owner-scoped upsert');
await reset();
memory.set('bulker.profile.v1', JSON.stringify({ name: 'محمد', weightKg: 82.4 }));
memory.set('bulker.lang.v1', JSON.stringify('ar'));
memory.set('bulker.meals.v2.2026-12-29', JSON.stringify([{ id: 'm1', kcal: 600 }]));
const push = await sync.pushAll();
const posts = calls.filter((c) => c.method === 'POST' && c.url.includes('app_state'));
check('push reported ok', push.ok === true, push.error);
check('one request, not one per key', posts.length === 1, String(posts.length));
check('three keys went', posts[0]?.body?.length === 3, JSON.stringify(posts[0]?.body?.map((r) => r.key)));
check('every row carries the user id', posts[0]?.body?.every((r) => r.user_id === 'user-1'));
check('the session key is never sent', !JSON.stringify(posts[0]?.body).includes('bulker.session.v1'));
check('values keep their shape', posts[0]?.body?.find((r) => r.key === 'bulker.profile.v1')?.value?.weightKg === 82.4);

console.log('\n4. pull fills only what the device lacks');
await reset();
memory.set('bulker.profile.v1', JSON.stringify({ name: 'محمد', weightKg: 90 }));
serverRows = [
  { user_id: 'user-1', key: 'bulker.profile.v1', value: { name: 'محمد', weightKg: 82.4 } },
  { user_id: 'user-1', key: 'bulker.water.v1.2026-12-28', value: { ml: 2400 } },
];
memory.set('bulker.session.v1', JSON.stringify({ access_token: 'a', refresh_token: 'r', expires_at: Date.now() + 3600_000, user_id: 'user-1', permanent: false }));
const pull = await sync.pullAll();
check('pull reported ok', pull.ok === true, pull.error);
check('only the missing key was restored', pull.restored === 1, String(pull.restored));
check('the local edit survived', JSON.parse(memory.get('bulker.profile.v1')).weightKg === 90);
check('the missing key arrived', JSON.parse(memory.get('bulker.water.v1.2026-12-28')).ml === 2400);
check('the read was scoped to the user', calls.some((c) => c.url.includes('user_id=eq.user-1')));

console.log('\n5. restore is the one path where the server wins');
await reset();
memory.set('bulker.profile.v1', JSON.stringify({ name: 'محمد', weightKg: 90 }));
serverRows = [{ user_id: 'user-1', key: 'bulker.profile.v1', value: { name: 'محمد', weightKg: 82.4 } }];
memory.set('bulker.session.v1', JSON.stringify({ access_token: 'a', refresh_token: 'r', expires_at: Date.now() + 3600_000, user_id: 'user-1', permanent: false }));
const restore = await sync.pullAll({ overwrite: true });
check('restored over the local copy', restore.restored === 1, String(restore.restored));
check('the value is the server one', JSON.parse(memory.get('bulker.profile.v1')).weightKg === 82.4);

console.log('\n6. an expired token refreshes once, then the call goes through');
await reset();
memory.set('bulker.profile.v1', JSON.stringify({ name: 'محمد', weightKg: 82.4 }));
mode.rest = '401-once';
const retried = await sync.syncNow();
check('sync reported synced', retried === 'synced', retried);
check('a refresh was asked for', calls.some((c) => c.url.includes('grant_type=refresh_token')));
check('the retry carried the new token', calls.some((c) => c.headers?.Authorization === 'Bearer fresh-token'));

console.log('\n7. a dead session reports failed, drops the session, and does not throw');
await reset();
mode.refresh = 'fail';
memory.set('bulker.session.v1', JSON.stringify({ access_token: 'a', refresh_token: 'r', expires_at: Date.now() - 10_000, user_id: 'user-1', permanent: false }));
const degraded = await sync.syncNow();
check('status is failed, not a crash', degraded === 'failed', degraded);
check('the dead session was dropped', !memory.has('bulker.session.v1'));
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
  process.exit(1);
}
