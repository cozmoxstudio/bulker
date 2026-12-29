/**
 * Keep the phone's own keys on the server, so a wipe is not a loss.
 *
 * The app writes everything to the device: the profile, the picked plan, the day's
 * meals, the water of the day, the logged sets, the reminder switches. None of it
 * left the phone, so an uninstall - or the one re-sign that is coming - erased it.
 *
 * This module mirrors those keys to public.app_state, one row per key, owned by the
 * session's user id. It deliberately does not reshape them: a key keeps its exact
 * JSON, so a restore puts back what was there. Keys that grow a real table later
 * (meals, water, sets) can be migrated into it without having lost anything.
 *
 * Conflict rule, kept simple on purpose: the phone is the writer. Push sends what
 * the phone has; pull only fills keys the phone does not have, unless a restore was
 * asked for, which is the one case where the server wins.
 */
import { rest, userId, ensureSession, store } from './supabase';

/** Everything the app persists starts with this. */
const PREFIX = 'bulker.';

/** Never mirrored: the session itself, and the bookkeeping of this module. */
const SKIP = new Set(['bulker.session.v1', 'bulker.sync.stamp.v1']);

const STAMP_KEY = 'bulker.sync.stamp.v1';

export type Row = { key: string; value: unknown };

const mirrored = (key: string) => key.startsWith(PREFIX) && !SKIP.has(key);

/** The JSON a key holds, or the raw string when it is not JSON. */
function decode(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    return { raw };
  }
}

const encode = (value: unknown): string => {
  if (value && typeof value === 'object' && 'raw' in (value as Record<string, unknown>)) {
    return String((value as { raw: unknown }).raw);
  }
  return JSON.stringify(value);
};

/** Every mirrored key on this device, with its value. */
export async function collectLocal(): Promise<Row[]> {
  if (!store) return [];
  const keys = (await store.keys()).filter(mirrored);
  const rows: Row[] = [];
  for (const key of keys) {
    const raw = await store.get(key);
    if (raw === null) continue;
    rows.push({ key, value: decode(raw) });
  }
  return rows;
}

export type PushResult = { ok: boolean; pushed: number; error?: string };

/** Send everything this phone holds. Safe to call often: it is one upsert. */
export async function pushAll(): Promise<PushResult> {
  const uid = await userId();
  if (!uid) return { ok: false, pushed: 0, error: 'no session' };
  const rows = await collectLocal();
  if (rows.length === 0) return { ok: true, pushed: 0 };

  const result = await rest('app_state?on_conflict=user_id,key', {
    method: 'POST',
    body: rows.map((r) => ({ user_id: uid, key: r.key, value: r.value })),
    prefer: 'resolution=merge-duplicates,return=minimal',
  });
  if (!result.ok) return { ok: false, pushed: 0, error: result.error };

  if (store) await store.set(STAMP_KEY, String(Date.now()));
  return { ok: true, pushed: rows.length };
}

export type PullResult = { ok: boolean; restored: number; error?: string };

/**
 * Bring back what the server has.
 *
 * `overwrite` is the restore path - a new phone, or the app just reinstalled -
 * and it replaces what is on the device. Without it, only keys the device is
 * missing are filled, so a normal launch can never undo a local edit.
 */
export async function pullAll({ overwrite = false }: { overwrite?: boolean } = {}): Promise<PullResult> {
  if (!store) return { ok: false, restored: 0, error: 'no store' };
  const uid = await userId();
  if (!uid) return { ok: false, restored: 0, error: 'no session' };

  const result = await rest<{ key: string; value: unknown }[]>(
    `app_state?select=key,value&user_id=eq.${uid}&order=key.asc`,
  );
  if (!result.ok) return { ok: false, restored: 0, error: result.error };

  const local = new Set((await store.keys()).filter(mirrored));
  let restored = 0;
  for (const row of result.data ?? []) {
    if (!mirrored(row.key)) continue;
    if (!overwrite && local.has(row.key)) continue;
    await store.set(row.key, encode(row.value));
    restored += 1;
  }
  return { ok: true, restored };
}

export type SyncStatus = 'off' | 'local-only' | 'synced' | 'failed';

let last: { status: SyncStatus; at: number; pushed: number; restored: number; error?: string } = {
  status: 'off',
  at: 0,
  pushed: 0,
  restored: 0,
};

export const lastSync = () => last;

/**
 * One sync: sign in if needed, send what the phone has, fill in what it lacks.
 *
 * Every failure is recorded and swallowed: a phone with no network, or a project
 * that is paused, must not break the screens. The screens keep working on the
 * device, and the next launch tries again.
 */
export async function syncNow({ restore = false }: { restore?: boolean } = {}): Promise<SyncStatus> {
  const session = await ensureSession();
  if (!session) {
    last = { status: 'local-only', at: Date.now(), pushed: 0, restored: 0 };
    return last.status;
  }
  const pulled = await pullAll({ overwrite: restore });
  const pushed = await pushAll();
  const ok = pulled.ok && pushed.ok;
  last = {
    status: ok ? 'synced' : 'failed',
    at: Date.now(),
    pushed: pushed.pushed,
    restored: pulled.restored,
    error: pulled.error ?? pushed.error,
  };
  return last.status;
}

export type PreviewResult = { ok: boolean; count: number; error?: string };

/**
 * What the server holds, without writing anything.
 *
 * The restore path overwrites the phone, so it asks first: an account with no
 * rows must not be treated as "nothing to lose" — it means the sign-in went to
 * the wrong account, and replacing the phone's data with nothing is the worst
 * outcome of a mistyped email.
 */
export async function previewRemote(): Promise<PreviewResult> {
  const uid = await userId();
  if (!uid) return { ok: false, count: 0, error: 'no session' };
  const result = await rest<{ key: string }[]>(`app_state?select=key&user_id=eq.${uid}`);
  if (!result.ok) return { ok: false, count: 0, error: result.error };
  const rows = (result.data ?? []).filter((r) => mirrored(r.key));
  return { ok: true, count: rows.length };
}

const BACKUP_KEY = 'bulker.backup.beforeRestore.v1';

/** A copy of everything this phone holds, before a restore replaces it. */
export async function backupLocal(): Promise<boolean> {
  if (!store) return false;
  try {
    const rows = await collectLocal();
    await store.set(BACKUP_KEY, JSON.stringify({ at: Date.now(), rows }));
    return true;
  } catch {
    return false;
  }
}
