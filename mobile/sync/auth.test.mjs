/**
 * The account layer, against a stubbed GoTrue.
 *
 * What this proves: an email and a password really create an account (and upgrade
 * the anonymous one the first launch bootstrapped, keeping its rows), a wrong
 * password is refused, the session survives a restart with no network, a sign-out
 * revokes it on the server and leaves the app at the door instead of quietly
 * minting a new anonymous user, and the Google button is prepared but inert.
 *
 * What this does not prove: that the real project's GoTrue answers the same way.
 * That is the live check, run by hand against the bulker project, not this file.
 *
 * Run: node sync/auth.test.mjs
 */
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, unlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const work = mkdtempSync(join(tmpdir(), 'bulker-auth-'));

const rnStub = join(work, 'react-native.mjs');
writeFileSync(
  rnStub,
  'const l=[];export const AppState={addEventListener:(e,f)=>{l.push(f);return{remove:()=>{}}},emit:s=>l.forEach(f=>f(s))};\n',
);
/* the bundle carries the device store too: a test seeds and reads what the app uses */
const entryFile = join(here, '.test-entry.ts');
writeFileSync(entryFile, `export * from './index';\nexport * as kv from '../gallery/kv';\n`);
const bundlePath = join(work, 'auth.bundle.mjs');
try {
  execFileSync(
    'npx',
    ['--yes', 'esbuild@0.24.0', entryFile, '--bundle', '--format=esm', '--log-level=error',
      `--outfile=${bundlePath}`, `--alias:react-native=${rnStub}`,
      /* external, so the require stays a call this runner answers with its own
         store: bundling the real package makes the result depend on the machine */
      '--external:@react-native-async-storage/async-storage'],
    { stdio: 'inherit' },
  );
} finally {
  unlinkSync(entryFile);
}

// ── the device ─────────────────────────────────────────────────────────────────
const memory = new Map();
const asyncStorageStub = {
  getItem: async (k) => (memory.has(k) ? memory.get(k) : null),
  setItem: async (k, v) => {
    memory.set(k, String(v));
  },
  removeItem: async (k) => {
    memory.delete(k);
  },
  getAllKeys: async () => [...memory.keys()],
};

globalThis.require = (id) => {
  if (String(id).includes('async-storage')) return { default: asyncStorageStub };
  throw new Error('unexpected require: ' + id);
};

// ── the fake project ───────────────────────────────────────────────────────────
let calls = [];
let mode = { signup: 'ok', password: 'ok', confirm: false, upgrade: 'ok', idtoken: 'ok' };

const json = (status, obj) =>
  new Response(obj === null ? '' : JSON.stringify(obj), { status, headers: { 'content-type': 'application/json' } });

globalThis.fetch = async (url, init = {}) => {
  const body = init.body ? JSON.parse(init.body) : null;
  const u = String(url);
  calls.push({ url: u, method: init.method ?? 'GET', body, headers: init.headers ?? {} });

  // anonymous bootstrap: no email in the body
  if (u.endsWith('/auth/v1/signup') && !body?.email) {
    if (mode.signup !== 'ok') return json(422, { msg: 'anonymous sign-ins are disabled' });
    return json(200, {
      access_token: 'anon-token',
      refresh_token: 'anon-refresh',
      expires_in: 3600,
      user: { id: 'user-anon', is_anonymous: true },
    });
  }

  // real signup with an email and a password
  if (u.endsWith('/auth/v1/signup') && body?.email) {
    if (mode.signup === 'taken') return json(422, { code: 422, error_code: 'user_already_exists', msg: 'User already registered' });
    if (mode.signup === 'weak') return json(422, { code: 422, error_code: 'weak_password', msg: 'Password should be at least 6 characters' });
    if (mode.signup === 'rate') return json(429, { code: 429, error_code: 'over_email_send_rate_limit', msg: 'Email rate limit exceeded' });
    if (mode.confirm) return json(200, { id: 'user-new', email: body.email, confirmation_sent_at: '2026-12-30T00:00:00Z' });
    return json(200, {
      access_token: 'new-token',
      refresh_token: 'new-refresh',
      expires_in: 3600,
      user: { id: 'user-new', email: body.email, is_anonymous: false },
    });
  }

  // upgrade the anonymous user: the id does not change
  if (u.endsWith('/auth/v1/user') && init.method === 'PUT') {
    if (mode.upgrade === 'taken') return json(422, { code: 422, error_code: 'email_exists', msg: 'Email address already registered by another user' });
    return json(200, { id: 'user-anon', email: body?.email, is_anonymous: false });
  }

  if (u.includes('/auth/v1/token?grant_type=password')) {
    if (mode.password !== 'ok') return json(400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
    return json(200, {
      access_token: 'pw-token',
      refresh_token: 'pw-refresh',
      expires_in: 3600,
      user: { id: 'user-1', email: body?.email, is_anonymous: false },
    });
  }

  if (u.includes('/auth/v1/token?grant_type=id_token')) {
    if (mode.idtoken !== 'ok') return json(400, { error_code: 'invalid_id_token', msg: 'Invalid id_token' });
    return json(200, {
      access_token: 'g-token',
      refresh_token: 'g-refresh',
      expires_in: 3600,
      user: { id: 'user-g', email: 'm@gmail.com', is_anonymous: false },
    });
  }

  if (u.includes('/auth/v1/token?grant_type=refresh_token')) {
    return json(200, {
      access_token: 'fresh-token',
      refresh_token: 'fresh-refresh',
      expires_in: 3600,
      user: { id: 'user-1', is_anonymous: false },
    });
  }

  if (u.endsWith('/auth/v1/logout')) {
    const auth = init.headers?.Authorization ?? '';
    if (!auth.startsWith('Bearer ')) return json(401, { msg: 'no jwt' });
    return json(204, null);
  }

  if (u.includes('/rest/v1/app_state')) {
    if (init.method === 'POST') return json(201, null);
    return json(200, []);
  }

  return json(404, { error: 'unexpected ' + u });
};

// ── runner ─────────────────────────────────────────────────────────────────────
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

const signupCalls = () => calls.filter((c) => c.url.endsWith('/auth/v1/signup'));
const realSignups = () => signupCalls().filter((c) => c.body?.email);

process.env.EXPO_PUBLIC_SUPABASE_URL = 'https://proj.supabase.co';
process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY = 'anon-key';

/*
 * The app keeps its data in one store (gallery/kv.ts): a memory map in front of the
 * device, read once at launch. A test therefore does what a phone does - puts what it
 * wants on the disk *before* the app starts - and reads back through the store, not
 * through the disk, which lags a write by a turn.
 */
let sync;
let boots = 0;
const read = (k) => sync.kv.get(k);
const has = (k) => sync.kv.get(k) !== null;

const reset = async (diskSeed = {}) => {
  if (sync) await sync.kv.flush();
  if (sync) await sync.kv.wipe();
  calls = [];
  memory.clear();
  mode = { signup: 'ok', password: 'ok', confirm: false, upgrade: 'ok', idtoken: 'ok' };
  for (const [k, v] of Object.entries(diskSeed)) memory.set(k, String(v));
  boots += 1;
  sync = await import(bundlePath + '?boot' + boots);
  await sync.kv.ready;
};

console.log('\n1. a new email and password create a real account');
// a fresh phone has no session; the sync bootstrap would have made one, so this is
// the "no session at all" state, which is what a sign-out leaves behind
await reset({ 'bulker.signedout.v1': '1' });
const created = await sync.signUpWithPassword('m@example.com', 'password123');
check('signup reported ok', created.ok === true, created.error);
check('it posted a real signup with the address', realSignups().length === 1 && realSignups()[0].body.email === 'm@example.com');
check('the password went with it', realSignups()[0]?.body.password === 'password123');
check('no anonymous user was created first', signupCalls().filter((c) => !c.body?.email).length === 0);
const stored = JSON.parse(read('bulker.session.v1'));
check('the session is on the device', stored?.access_token === 'new-token');
check('it is marked permanent', stored?.permanent === true);
check('it remembers the address', stored?.email === 'm@example.com');
check('the sign-out marker was cleared', !has('bulker.signedout.v1'));

console.log('\n2. signing up on a phone that already has an anonymous user keeps its id');
await reset();
const anonId = await sync.userId();
check('the bootstrap made an anonymous user', anonId === 'user-anon', String(anonId));
calls = [];
const upgraded = await sync.signUpWithPassword('m@example.com', 'password123');
check('the upgrade reported ok', upgraded.ok === true, upgraded.error);
check('it used the upgrade endpoint, not a second signup', calls.some((c) => c.url.endsWith('/auth/v1/user') && c.method === 'PUT'));
check('no second identity was created', realSignups().length === 0);
const afterUpgrade = JSON.parse(read('bulker.session.v1'));
check('the user id did not change', afterUpgrade.user_id === 'user-anon', afterUpgrade.user_id);
check('the session is now permanent', afterUpgrade.permanent === true);
check('the address is recorded', afterUpgrade.email === 'm@example.com');

console.log('\n3. the answers the screen has to explain');
await reset({ 'bulker.signedout.v1': '1' });
mode.signup = 'taken';
check('a used email reads as taken', (await sync.signUpWithPassword('m@example.com', 'password123')).error === 'taken');
mode.signup = 'weak';
check('a weak password reads as weak', (await sync.signUpWithPassword('m@example.com', 'password123')).error === 'weak');
mode.signup = 'rate';
check('too many attempts reads as rate', (await sync.signUpWithPassword('m@example.com', 'password123')).error === 'rate');
mode.signup = 'ok';
mode.confirm = true;
const confirming = await sync.signUpWithPassword('m@example.com', 'password123');
check('confirmation on means no session yet', confirming.ok === false && confirming.error === 'confirm', JSON.stringify(confirming));
check('and nothing was stored', !has('bulker.session.v1'));

console.log('\n4. signing in with the same email and password');
await reset({ 'bulker.signedout.v1': '1' });
mode.password = 'bad';
const wrong = await sync.signInWithPassword('m@example.com', 'nope-nope');
check('a wrong password reads as bad', wrong.ok === false && wrong.error === 'bad', JSON.stringify(wrong));
check('and stores nothing', !has('bulker.session.v1'));
mode.password = 'ok';
const signedIn = await sync.signInWithPassword('m@example.com', 'password123');
check('the sign-in reported ok', signedIn.ok === true, signedIn.error);
check('it went to the password grant', calls.some((c) => c.url.includes('grant_type=password')));
const pwSession = JSON.parse(read('bulker.session.v1'));
check('the session is stored', pwSession?.access_token === 'pw-token');
check('it is permanent and carries the address', pwSession.permanent === true && pwSession.email === 'm@example.com');
check('the sign-out marker was cleared', !has('bulker.signedout.v1'));

console.log('\n5. the session survives closing and reopening the app');
await reset({
  'bulker.session.v1': JSON.stringify({ access_token: 'kept', refresh_token: 'kept-r', expires_at: Date.now() + 3600_000, user_id: 'user-1', permanent: true, email: 'm@example.com' }),
});
const reopened = await import(bundlePath + '?reopen');
await reopened.kv.ready;
const account = await reopened.storedAccount();
check('the gate sees a signed-in phone', account.signedIn === true, JSON.stringify(account));
check('with the address it was saved to', account.email === 'm@example.com');
check('reading the gate made no network call', calls.length === 0, JSON.stringify(calls.map((c) => c.url)));
check('and the token is still the same one', (await reopened.userId()) === 'user-1');

console.log('\n6. signing out revokes the session and lands on the door');
await reset({
  'bulker.session.v1': JSON.stringify({ access_token: 'pw-token', refresh_token: 'pw-refresh', expires_at: Date.now() + 3600_000, user_id: 'user-1', permanent: true, email: 'm@example.com' }),
  'bulker.account.v1': 'skipped',
});
await sync.userId(); // the module now holds the session in memory
calls = [];
await sync.signOut();
check('the server was told', calls.some((c) => c.url.endsWith('/auth/v1/logout') && c.headers?.Authorization === 'Bearer pw-token'));
check('the session is gone from the device', !has('bulker.session.v1'));
check('the phone records the decision', read('bulker.signedout.v1') === '1');
check('the gate now asks for a sign-in', (await sync.storedAccount()).signedOut === true);
calls = [];
check('and no session is invented afterwards', (await sync.ensureSession()) === null);
check('specifically: no new anonymous user', signupCalls().length === 0, JSON.stringify(signupCalls().map((c) => c.body)));

console.log('\n7. signing back in after a sign-out');
await reset({ 'bulker.signedout.v1': '1' });
const back = await sync.signInWithPassword('m@example.com', 'password123');
check('the sign-in worked', back.ok === true, back.error);
check('the door is closed again', !has('bulker.signedout.v1'));
check('the gate opens the app', (await sync.storedAccount()).signedIn === true);

console.log('\n8. Google: prepared, switched off');
await reset({ 'bulker.signedout.v1': '1' });
calls = [];
const google = await sync.signInWithGoogle();
check('the button answers "not live yet"', google.ok === false && google.error === 'unavailable', JSON.stringify(google));
check('and calls nothing', calls.length === 0);
const exchanged = await sync.signInWithGoogleIdToken('id-token-from-google');
check('the prepared exchange is finished', exchanged.ok === true, exchanged.error);
check('it posts the id_token grant', calls.some((c) => c.url.includes('grant_type=id_token') && c.body?.provider === 'google'));
const gSession = JSON.parse(read('bulker.session.v1'));
check('a Google session is stored the same way', gSession?.permanent === true && gSession.email === 'm@gmail.com');

console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) {
  for (const f of failures) console.error('  ✘ ' + f);
}
/* the store keeps a queue: end the process rather than wait on idle handles */
process.exit(failures.length ? 1 : 0);
