/**
 * A token that could not be refreshed, and what the app does about it.
 *
 * The bug this file exists for: any failure at the refresh endpoint deleted the
 * session, including 429 and 500. A busy or briefly-down project signed him out and
 * threw away the only copy of the refresh token he had. The rule now: 400/401 means
 * the token itself is refused and the session goes; 429, 5xx and no network keep it,
 * wait, and try once more.
 *
 * Run: node sync/refresh.test.mjs
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const work = mkdtempSync(join(tmpdir(), 'bulker-refresh-'));

const rnStub = join(work, 'react-native.mjs');
writeFileSync(rnStub, 'export const AppState={addEventListener:()=>({remove:()=>{}})};\n');
/* the bundle carries the device store too, so a scenario can seed and read it */
const entry = join(here, '.refresh-entry.ts');
writeFileSync(entry, `export * from './index';\nexport * as kv from '../gallery/kv';\n`);
const bundlePath = join(work, 'refresh.bundle.mjs');
try {
  execFileSync(
    'npx',
    ['--yes', 'esbuild@0.24.0', entry, '--bundle', '--format=esm', '--log-level=error',
      `--outfile=${bundlePath}`, `--alias:react-native=${rnStub}`,
      /* external, so the require stays a call this runner answers with its own
         store: bundling the real package makes the result depend on the machine */
      '--external:@react-native-async-storage/async-storage'],
    { stdio: 'inherit' },
  );
} finally {
  unlinkSync(entry);
}

// ── the device ────────────────────────────────────────────────────────────────
const disk = new Map();
const asyncStorage = {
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
  if (String(id).includes('async-storage')) return { default: asyncStorage };
  throw new Error('unexpected require: ' + id);
};

// ── the project ───────────────────────────────────────────────────────────────
/** What the next refresh call answers: a status, 'throw', or 'ok'. */
let refreshScript = [];
let refreshCalls = 0;

globalThis.fetch = async (url) => {
  const u = String(url);
  const json = (status, obj) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json' } });

  if (u.includes('grant_type=refresh_token')) {
    refreshCalls += 1;
    const step = refreshScript.shift() ?? 'ok';
    if (step === 'throw') throw new TypeError('network down');
    if (step === 'ok') {
      return json(200, {
        access_token: 'renewed-token',
        refresh_token: 'renewed-refresh',
        expires_in: 3600,
        user: { id: 'user-1', is_anonymous: false },
      });
    }
    return json(step, { code: step, error_code: step === 429 ? 'over_request_rate_limit' : 'unexpected_failure', msg: 'try later' });
  }
  if (u.includes('/rest/v1/app_state')) {
    return json(200, []);
  }
  return json(404, { error: 'unexpected ' + u });
};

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

process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://proj.supabase.co';
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'anon-key';

let boots = 0;
/** A phone with one session on it, expiring a minute ago. */
const bootExpired = async () => {
  boots += 1;
  disk.clear();
  refreshScript = [];
  refreshCalls = 0;
  disk.set(
    'bulker.session.v1',
    JSON.stringify({
      access_token: 'stale-token',
      refresh_token: 'the-only-refresh-token',
      expires_at: Date.now() - 60_000,
      user_id: 'user-1',
      permanent: true,
      email: 'm@example.com',
    }),
  );
  const mod = await import(bundlePath + '?b' + boots);
  await mod.ensureSession();
  return mod;
};

const sessionOnDisk = () => {
  const raw = disk.get('bulker.session.v1');
  return raw ? JSON.parse(raw) : null;
};

console.log('\n1. the project is busy (429), then answers');
let app = await bootExpired();
refreshScript = [429, 'ok'];
const busy = await app.syncNow();
check('the sync went through after the retry', busy === 'synced', busy);
check('it tried twice', refreshCalls === 2, String(refreshCalls));
check('the new token is on the device', sessionOnDisk()?.access_token === 'renewed-token');
check('and the session was never dropped', sessionOnDisk()?.email === 'm@example.com');

console.log('\n2. the project is down (500, twice)');
app = await bootExpired();
refreshScript = [500, 500];
const down = await app.syncNow();
check('the sync reports failed', down === 'failed', down);
check('it tried twice', refreshCalls === 2, String(refreshCalls));
check('the session is still on the device', sessionOnDisk() !== null);
check('with its refresh token intact', sessionOnDisk()?.refresh_token === 'the-only-refresh-token');
check('the access token was not replaced by nothing', sessionOnDisk()?.access_token === 'stale-token');

console.log('\n3. there is no network at all');
app = await bootExpired();
refreshScript = ['throw', 'throw'];
const offline = await app.syncNow();
check('the sync reports failed', offline === 'failed', offline);
check('the session is kept for when the network returns', sessionOnDisk() !== null);

console.log('\n4. the refresh token itself is refused (400)');
app = await bootExpired();
refreshScript = [400];
const refused = await app.syncNow();
check('the sync reports failed', refused === 'failed', refused);
check('the session is gone from the device', sessionOnDisk() === null);
check('it did not waste a second call', refreshCalls === 1, String(refreshCalls));

console.log('\n5. a 401 on the token is the same verdict');
app = await bootExpired();
refreshScript = [401];
await app.syncNow();
check('the session is gone', sessionOnDisk() === null);

console.log('\n6. a good refresh still renews the session');
app = await bootExpired();
refreshScript = ['ok'];
const fine = await app.syncNow();
check('the sync went through first time', fine === 'synced', fine);
check('one call was enough', refreshCalls === 1, String(refreshCalls));
check('the renewed token is stored', sessionOnDisk()?.access_token === 'renewed-token');
check('and its new refresh token too', sessionOnDisk()?.refresh_token === 'renewed-refresh');

console.log('\n7. a pull fills the gaps and never overwrites a local edit');
let served = [
  { user_id: 'user-1', key: 'bulker.profile.v1', value: { name: 'محمد', weightKg: 82.4 } },
  { user_id: 'user-1', key: 'bulker.water.v1.2026-12-28', value: { ml: 2400 } },
];
globalThis.fetch = async (url, init = {}) => {
  const u = String(url);
  if (u.includes('grant_type=refresh_token')) return jsonResponse(200, { access_token: 't', refresh_token: 'r', expires_in: 3600, user: { id: 'user-1', is_anonymous: false } });
  if (u.includes('/rest/v1/app_state')) return jsonResponse(200, served);
  return jsonResponse(404, { error: 'unexpected ' + u });
};
const jsonResponse = (status, obj) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json' } });

const fresh = async (seed) => {
  boots += 1;
  disk.clear();
  for (const [k, v] of Object.entries(seed)) disk.set(k, String(v));
  const mod = await import(bundlePath + '?pull' + boots);
  await mod.kv.ready;
  return mod;
};
const session = JSON.stringify({ access_token: 't', refresh_token: 'r', expires_at: Date.now() + 3600_000, user_id: 'user-1', permanent: true, email: 'm@example.com' });

let app2 = await fresh({ 'bulker.session.v1': session, 'bulker.profile.v1': JSON.stringify({ name: 'محمد', weightKg: 90 }) });
const fill = await app2.pullAll();
check('the missing key was filled', fill.restored === 1, String(fill.restored));
check('the local edit was left alone', JSON.parse(app2.kv.get('bulker.profile.v1')).weightKg === 90);
check('the missing key arrived', JSON.parse(app2.kv.get('bulker.water.v1.2026-12-28')).ml === 2400);

app2 = await fresh({ 'bulker.session.v1': session, 'bulker.profile.v1': JSON.stringify({ name: 'محمد', weightKg: 90 }) });
const restoreAll = await app2.pullAll({ overwrite: true });
check('a restore replaces both', restoreAll.restored === 2, String(restoreAll.restored));
check('with the server copy', JSON.parse(app2.kv.get('bulker.profile.v1')).weightKg === 82.4);

console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) {
  for (const f of failures) console.error('  ✘ ' + f);
  process.exit(1);
}
