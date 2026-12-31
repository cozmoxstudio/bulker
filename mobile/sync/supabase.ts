/**
 * A small Supabase client: where the project lives, where the session is kept,
 * and the four HTTP calls the app needs (auth over GoTrue, data over PostgREST).
 *
 * No SDK on purpose. The build is signed by another job and adding a package to
 * package.json means a new dependency resolution on a machine we do not control
 * (react-native needs a URL polyfill for supabase-js, and a missing polyfill is a
 * runtime crash, not a build error). What the app needs from Supabase is four
 * HTTP calls, and they are all here.
 */

/**
 * Where the database lives.
 *
 * The URL and the anon key are public by design: they ship inside the APK and
 * anyone can read them out of it. What protects the rows is row-level security in
 * Postgres, not the secrecy of this file (see supabase/migrations/0001_init.sql).
 *
 * The bulker project, created 2026-12-29: org Cozmox (Free plan, no card), region
 * eu-west-1 (Ireland). EXPO_PUBLIC_* wins so a build can point somewhere else
 * without editing code.
 */
import * as kv from '../gallery/kv';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? 'https://prtrgsgqmkhgzarabcne.supabase.co';
const SUPABASE_ANON_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? 'sb_publishable_FaLMKXe3et_QccXALq5Mug_A45AeDdq';

/** True once both values are present; every sync path no-ops until then. */
export const configured = () => SUPABASE_URL.length > 0 && SUPABASE_ANON_KEY.length > 0;

/** The four calls this client makes on the device store. */
type Store = {
  get: (key: string) => Promise<string | null>;
  set: (key: string, value: string) => Promise<void>;
  keys: () => Promise<string[]>;
  remove: (key: string) => Promise<void>;
};

/**
 * The same store the rest of the app uses (gallery/kv.ts).
 *
 * This file used to carry its own copy of the browser/native choice, which meant the
 * session could be read here before the app's store had been read off the device -
 * and a session that looks absent is a brand new anonymous user. One store, one read.
 */
export const store: Store | null = kv.canPersist
  ? {
      get: async (key) => kv.get(key),
      set: async (key, value) => {
        kv.set(key, value);
      },
      keys: async () => kv.keys(),
      remove: async (key) => {
        kv.remove(key);
      },
    }
  : null;

const SESSION_KEY = 'bulker.session.v1';

/**
 * Set when he signs out on purpose.
 *
 * Without it the next launch would mint a fresh anonymous user: the app would look
 * signed in to nobody, and the door that is supposed to ask for the account would
 * never open. A refresh that fails is NOT this - that is the server's answer, not
 * his choice - so a dead session clears the session only.
 */
const SIGNED_OUT_KEY = 'bulker.signedout.v1';

export type Session = {
  access_token: string;
  refresh_token: string;
  /** Epoch ms. */
  expires_at: number;
  user_id: string;
  /** False while the user is anonymous: a wipe loses the session, see mirror.ts. */
  permanent: boolean;
  /** Set once the account was upgraded: the address a new phone signs in with. */
  email?: string;
};

let current: Session | null = null;
let loading: Promise<Session | null> | null = null;
/**
 * Set when a stored session could not be refreshed.
 *
 * Without it, the next call would quietly sign in as a brand new anonymous user and
 * start writing rows under a second identity - the old data still on the server, the
 * phone pointed at an empty account. Until the app restarts, a dead session stays
 * dead and every sync reports failed.
 */
let authDead = false;

const headers = (token?: string) => ({
  apikey: SUPABASE_ANON_KEY,
  'Content-Type': 'application/json',
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
});

async function readSession(): Promise<Session | null> {
  if (!store) return null;
  try {
    const raw = await store.get(SESSION_KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Session;
    if (!s?.access_token || !s?.refresh_token) return null;
    return s;
  } catch {
    return null;
  }
}

async function writeSession(s: Session | null): Promise<void> {
  current = s;
  if (!store) return;
  if (!s) {
    await store.remove(SESSION_KEY);
    return;
  }
  await store.set(SESSION_KEY, JSON.stringify(s));
}

async function markSignedOut(): Promise<void> {
  if (!store) return;
  try {
    await store.set(SIGNED_OUT_KEY, '1');
  } catch {
    // a store that cannot write simply forgets the decision; the session is gone
  }
}

async function clearSignedOut(): Promise<void> {
  if (!store) return;
  try {
    await store.remove(SIGNED_OUT_KEY);
  } catch {
    // same: the next successful sign-in rewrites the session anyway
  }
}

/** Did he sign out of this phone on purpose? */
export async function wasSignedOut(): Promise<boolean> {
  if (!store) return false;
  try {
    return (await store.get(SIGNED_OUT_KEY)) === '1';
  } catch {
    return false;
  }
}

/**
 * What this phone already holds, answered from the device alone.
 *
 * The launch gate asks this, so it must not touch the network: a stored account
 * opens the app, an explicit sign-out opens the door in sign-in mode, and anything
 * else is a first run and asks him to create the account.
 */
export async function storedAccount(): Promise<{ signedIn: boolean; email: string | null; signedOut: boolean }> {
  const session = await readSession();
  if (session?.permanent) return { signedIn: true, email: session.email ?? null, signedOut: false };
  return { signedIn: false, email: null, signedOut: await wasSignedOut() };
}

type TokenResponse = {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  user: { id: string; is_anonymous?: boolean };
};

const toSession = (t: TokenResponse): Session => ({
  access_token: t.access_token,
  refresh_token: t.refresh_token,
  expires_at: Date.now() + (t.expires_in ?? 3600) * 1000,
  user_id: t.user.id,
  permanent: t.user.is_anonymous === false,
});

/**
 * Turn this device's anonymous user into one an email and password can reach.
 *
 * The id does not change, so every row already written under it stays attached -
 * there is no migration step and nothing to reconcile. With email confirmation
 * off in the project, this returns a confirmed user and sends no mail at all.
 */
export async function upgradeToEmailPassword(
  email: string,
  password: string,
): Promise<{ ok: boolean; error?: string }> {
  if (!configured()) return { ok: false, error: 'offline' };
  const token = await accessToken();
  if (!token) return { ok: false, error: 'no session' };
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
      method: 'PUT',
      headers: { ...headers(token), Authorization: `Bearer ${token}` },
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      const body = await res.text();
      if (/already|exists|registered/i.test(body)) return { ok: false, error: 'taken' };
      if (/password/i.test(body)) return { ok: false, error: 'weak' };
      return { ok: false, error: body.slice(0, 200) };
    }
    const json = (await res.json()) as { user?: { id: string } } & TokenResponse;
    const session = await ensureSession();
    if (session) {
      authDead = false;
      await writeSession({ ...session, permanent: true, email });
      await clearSignedOut();
    }
    void json;
    return { ok: true };
  } catch {
    return { ok: false, error: 'offline' };
  }
}

/** Sign in on a device that has nothing: the same rows come back with the email. */
export async function signInWithPassword(email: string, password: string): Promise<{ ok: boolean; error?: string }> {
  if (!configured()) return { ok: false, error: 'offline' };
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ email, password }),
    });
    if (!res.ok) {
      const body = await res.text();
      if (/invalid_credentials|Invalid login/i.test(body)) return { ok: false, error: 'bad' };
      return { ok: false, error: body.slice(0, 200) };
    }
    const json = (await res.json()) as TokenResponse;
    if (!json?.access_token) return { ok: false, error: 'no session' };
    authDead = false;
    await writeSession({ ...toSession(json), permanent: true, email });
    await clearSignedOut();
    return { ok: true };
  } catch {
    return { ok: false, error: 'offline' };
  }
}

/**
 * Create an account with an email and a password.
 *
 * Two shapes, because the phone may already hold an identity:
 *  - an anonymous session (the first launch bootstrapped one): the address is
 *    attached to it, the user id does not change, and every row already written
 *    stays attached - nothing to migrate;
 *  - no session at all (after a sign-out, or a phone that never reached the
 *    server): a real GoTrue signup, which is a new user.
 *
 * Email confirmation is off on this project, so both come back with a session.
 */
export async function signUpWithPassword(email: string, password: string): Promise<{ ok: boolean; error?: string }> {
  if (!configured()) return { ok: false, error: 'offline' };
  const session = await ensureSession();
  if (session && !session.permanent) {
    const upgraded = await upgradeToEmailPassword(email, password);
    if (upgraded.ok) await clearSignedOut();
    return upgraded;
  }
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ email, password, data: { app: 'bulker' } }),
    });
    const text = await res.text();
    if (!res.ok) {
      if (/already|exists|registered/i.test(text)) return { ok: false, error: 'taken' };
      if (/weak|password/i.test(text)) return { ok: false, error: 'weak' };
      if (res.status === 429) return { ok: false, error: 'rate' };
      return { ok: false, error: text.slice(0, 200) };
    }
    const json = JSON.parse(text || '{}') as TokenResponse & { user?: { id: string } };
    if (!json?.access_token) {
      // confirmation is on in the project: no session until the link is opened
      return { ok: false, error: 'confirm' };
    }
    authDead = false;
    await writeSession({ ...toSession(json), permanent: true, email });
    await clearSignedOut();
    return { ok: true };
  } catch {
    return { ok: false, error: 'offline' };
  }
}

/** The address this device is already saved to, if it is. No network: the gate asks this on launch. */
export async function linkedEmail(): Promise<string | null> {
  const account = await storedAccount();
  return account.signedIn ? account.email : null;
}

/** The signed-in session, signing in anonymously on first run. */
export async function ensureSession(): Promise<Session | null> {
  if (!configured() || !store) return null;
  /*
   * On a phone the store is read once at launch. Reading a session before that read
   * finishes looks exactly like a phone with no session - which would sign in a new
   * anonymous user and leave the real rows on the server. Wait for the read.
   */
  await kv.ready;
  if (authDead) return null;
  if (current) return current;
  if (loading) return loading;
  loading = (async () => {
    const stored = await readSession();
    if (stored) {
      current = stored;
      return stored;
    }
    // An explicit sign-out is a decision. Minting an anonymous user here would put
    // the app behind the login screen while already holding an identity nobody asked
    // for, so the door stays shut until he signs in.
    if (await wasSignedOut()) return null;
    // First run: an anonymous user. It owns the rows from this moment, and the
    // email upgrade in حسابي makes it permanent without ever setting a password.
    const res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ data: { app: 'bulker' }, gotrue_meta_security: {} }),
    });
    if (!res.ok) return null;
    const json = (await res.json()) as TokenResponse;
    if (!json?.access_token) return null;
    const session = toSession(json);
    await writeSession(session);
    return session;
  })();
  const result = await loading;
  loading = null;
  return result;
}

/**
 * How long to wait before asking a busy server again.
 *
 * A refresh is a background call nobody is watching, so a short wait costs nothing
 * and a 429 usually clears in under a second.
 */
const retryDelayMs = (res: Response): number => {
  const header = Number(res.headers.get('retry-after'));
  if (Number.isFinite(header) && header > 0) return Math.min(header * 1000, 2000);
  return 500;
};

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * A new access token, or null.
 *
 * The rule this function exists for: a failed refresh is not the same as a rejected
 * refresh token. 400/401 means the session is gone and the device should say so;
 * 429 and 5xx mean the project is busy or down, and deleting the session then would
 * sign him out for the server's bad afternoon. Those keep the session, wait, and try
 * once more; a network failure keeps it too.
 */
async function refresh(session: Session): Promise<Session | null> {
  for (let attempt = 0; attempt < 2; attempt += 1) {
    let res: Response;
    try {
      res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({ refresh_token: session.refresh_token }),
      });
    } catch {
      // offline: not a verdict on the token, so the session stays for the next try
      if (attempt === 0) {
        await sleep(500);
        continue;
      }
      return null;
    }
    if (res.ok) {
      const next = toSession((await res.json()) as TokenResponse);
      /*
       * A refresh answers with tokens, not with the account. Rebuilding the session
       * from it alone lost the address and the "permanent" flag - so after the first
       * hour the app forgot which account it was signed in to and asked again. The
       * device already knows; the response only replaces what it actually carries.
       */
      const merged: Session = {
        ...next,
        user_id: next.user_id || session.user_id,
        permanent: next.permanent || session.permanent,
        email: next.email ?? session.email,
      };
      await writeSession(merged);
      return merged;
    }
    const transient = res.status === 429 || res.status >= 500;
    if (transient) {
      if (attempt === 0) {
        await sleep(retryDelayMs(res));
        continue;
      }
      // the project is still busy: keep the session, report no token this time
      return null;
    }
    // 400/401/403: the refresh token itself is refused. That is the one case to forget it.
    authDead = true;
    await writeSession(null);
    return null;
  }
  return null;
}

/** A valid access token, refreshed when it is within a minute of expiring. */
export async function accessToken(): Promise<string | null> {
  let session = await ensureSession();
  if (!session) return null;
  if (session.expires_at - 60_000 < Date.now()) session = await refresh(session);
  return session?.access_token ?? null;
}

/**
 * Google sign-in: prepared, switched off.
 *
 * Turning it on needs three things that are not in this repo: a Google Cloud OAuth
 * client for the Android package com.bulker.app (console, on محمد's account), its
 * client id in app.json under expo.extra.googleClientId, and the Google provider
 * enabled in the Supabase project. The exchange below is finished and tested - what
 * this build does not carry is the native module that produces the id_token, so the
 * button answers "not live yet" and the email door stays open.
 */
export const googleClientId = () => process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID ?? '';

/** True once a client id exists; the button's behaviour is still gated on the module. */
export const googleConfigured = () => googleClientId().length > 0;

/** Exchange a Google id_token for a Supabase session. The half that is already real. */
export async function signInWithGoogleIdToken(idToken: string): Promise<{ ok: boolean; error?: string }> {
  if (!configured()) return { ok: false, error: 'offline' };
  try {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=id_token`, {
      method: 'POST',
      headers: headers(),
      body: JSON.stringify({ provider: 'google', id_token: idToken }),
    });
    const text = await res.text();
    if (!res.ok) {
      if (/invalid|token|credential/i.test(text)) return { ok: false, error: 'bad' };
      return { ok: false, error: text.slice(0, 200) };
    }
    const json = JSON.parse(text) as TokenResponse & { user?: { email?: string } };
    if (!json?.access_token) return { ok: false, error: 'no session' };
    authDead = false;
    await writeSession({ ...toSession(json), permanent: true, email: json.user?.email });
    await clearSignedOut();
    return { ok: true };
  } catch {
    return { ok: false, error: 'offline' };
  }
}

/** What the Google button calls. Off until the provider and the native module exist. */
export async function signInWithGoogle(): Promise<{ ok: boolean; error?: string }> {
  return { ok: false, error: 'unavailable' };
}

export type RestResult<T> = { ok: true; data: T } | { ok: false; status: number; error: string };

/** One PostgREST call. `path` is a table name plus an optional query string. */
export async function rest<T = unknown>(
  path: string,
  init: { method?: string; body?: unknown; prefer?: string } = {},
): Promise<RestResult<T>> {
  const token = await accessToken();
  if (!token) return { ok: false, status: 0, error: 'no session' };
  const send = (t: string) =>
    fetch(`${SUPABASE_URL}/rest/v1/${path}`, {
      method: init.method ?? 'GET',
      headers: {
        ...headers(t),
        ...(init.prefer ? { Prefer: init.prefer } : {}),
      },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });

  let res = await send(token);
  if (res.status === 401) {
    const session = await ensureSession();
    const next = session ? await refresh(session) : null;
    if (!next) return { ok: false, status: 401, error: 'unauthorized' };
    res = await send(next.access_token);
  }
  const text = await res.text();
  if (!res.ok) return { ok: false, status: res.status, error: text.slice(0, 400) };
  return { ok: true, data: (text ? JSON.parse(text) : null) as T };
}

/** Call a Postgres function in the public schema. */
export async function rpc<T = unknown>(fn: string, args: Record<string, unknown> = {}) {
  const token = await accessToken();
  if (!token) return { ok: false as const, status: 0, error: 'no session' };
  const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${fn}`, {
    method: 'POST',
    headers: headers(token),
    body: JSON.stringify(args),
  });
  const text = await res.text();
  if (!res.ok) return { ok: false as const, status: res.status, error: text.slice(0, 400) };
  return { ok: true as const, data: (text ? JSON.parse(text) : null) as T };
}

/** The id every row is scoped to. */
export async function userId(): Promise<string | null> {
  const s = await ensureSession();
  return s?.user_id ?? null;
}

export const isPermanent = async () => (await ensureSession())?.permanent ?? false;

/**
 * Sign out: revoke the session on the server, forget it on this phone, and leave the
 * app at the door. The rows stay - they belong to the account, not to the device.
 *
 * The revoke is best effort: with no network the local session still goes, which is
 * what he asked for, and the refresh token dies on its own expiry.
 */
export const signOut = async () => {
  const session = current ?? (await readSession());
  if (session?.access_token) {
    try {
      await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
        method: 'POST',
        headers: headers(session.access_token),
      });
    } catch {
      // offline: the device side of the sign-out still happens
    }
  }
  authDead = false;
  loading = null;
  current = null;
  await writeSession(null);
  await markSignedOut();
};
