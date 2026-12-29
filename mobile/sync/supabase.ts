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
const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? 'https://prtrgsgqmkhgzarabcne.supabase.co';
const SUPABASE_ANON_KEY =
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? 'sb_publishable_FaLMKXe3et_QccXALq5Mug_A45AeDdq';

/** True once both values are present; every sync path no-ops until then. */
export const configured = () => SUPABASE_URL.length > 0 && SUPABASE_ANON_KEY.length > 0;

/**
 * The same two stores the rest of the app uses.
 *
 * AsyncStorage on a phone, localStorage in the browser harness, and nothing at
 * all in a build that does not carry the native module. A missing store must not
 * crash the app; it only means the session cannot be kept.
 */
type Store = {
  get: (key: string) => Promise<string | null>;
  set: (key: string, value: string) => Promise<void>;
  keys: () => Promise<string[]>;
  remove: (key: string) => Promise<void>;
};

function nativeStore(): Store | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires, global-require
    const mod = require('@react-native-async-storage/async-storage');
    const s = mod?.default ?? mod;
    if (s?.getItem && s?.setItem) {
      return {
        get: (k) => s.getItem(k),
        set: (k, v) => s.setItem(k, v),
        keys: async () => (await s.getAllKeys()) ?? [],
        remove: (k) => s.removeItem(k),
      };
    }
  } catch {
    // not in this build
  }
  return null;
}

function webStore(): Store | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return {
      get: async (k) => localStorage.getItem(k),
      set: async (k, v) => {
        localStorage.setItem(k, v);
      },
      keys: async () => Object.keys(localStorage),
      remove: async (k) => {
        localStorage.removeItem(k);
      },
    };
  } catch {
    return null;
  }
}

export const store: Store | null = nativeStore() ?? webStore();

const SESSION_KEY = 'bulker.session.v1';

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
    return { ok: true };
  } catch {
    return { ok: false, error: 'offline' };
  }
}

/** The address this device is already saved to, if it is. */
export async function linkedEmail(): Promise<string | null> {
  const session = await ensureSession();
  return session?.permanent ? session.email ?? null : null;
}

/** The signed-in session, signing in anonymously on first run. */
export async function ensureSession(): Promise<Session | null> {
  if (!configured() || !store) return null;
  if (authDead) return null;
  if (current) return current;
  if (loading) return loading;
  loading = (async () => {
    const stored = await readSession();
    if (stored) {
      current = stored;
      return stored;
    }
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

async function refresh(session: Session): Promise<Session | null> {
  const res = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
    method: 'POST',
    headers: headers(),
    body: JSON.stringify({ refresh_token: session.refresh_token }),
  });
  if (!res.ok) {
    authDead = true;
    await writeSession(null);
    return null;
  }
  const next = toSession((await res.json()) as TokenResponse);
  await writeSession(next);
  return next;
}

/** A valid access token, refreshed when it is within a minute of expiring. */
export async function accessToken(): Promise<string | null> {
  let session = await ensureSession();
  if (!session) return null;
  if (session.expires_at - 60_000 < Date.now()) session = await refresh(session);
  return session?.access_token ?? null;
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

/** Forget the session (not the rows). */
export const signOut = async () => {
  authDead = false;
  await writeSession(null);
};
