/**
 * The last weight and reps he actually did for an exercise.
 *
 * This is the one number a gym tracker must not make him re-enter every session:
 * whatever he lifted last time is the row's starting point, so the weight field is
 * never empty from the second session on. It is his own recorded number, not a
 * target and not an estimate.
 *
 * Where there is no history the row starts from the empty implement for that
 * equipment — a barbell is 20 kg before anyone loads it, a machine's stack starts at
 * its lowest plate — which he can move immediately. Nothing labels it as a target.
 */

export type LastSet = { weight: number; reps: number };

const KEY = 'bulker.exlog.v1';

type Table = Record<string, LastSet>;

function readAll(): Table {
  try {
    if (typeof localStorage === 'undefined') return {};
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Table) : {};
  } catch {
    return {};
  }
}

/** The last recorded set for this exercise, or null on the first ever session. */
export function lastSet(mediaId: string): LastSet | null {
  const row = readAll()[mediaId];
  return row && Number.isFinite(row.weight) && Number.isFinite(row.reps) ? row : null;
}

export function saveLastSet(mediaId: string, set: LastSet) {
  try {
    const all = readAll();
    all[mediaId] = set;
    if (typeof localStorage !== 'undefined') localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // a session-only value is better than a crash
  }
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires, global-require
    const mod = require('@react-native-async-storage/async-storage');
    const store = mod?.default ?? mod;
    const all = readAll();
    all[mediaId] = set;
    store?.setItem?.(KEY, JSON.stringify(all));
  } catch {
    // not in this build
  }
}

/**
 * The empty implement, per equipment. A starting point he can move, never a target:
 * 20 kg is what a barbell weighs, 5 kg is the smallest dumbbell on the rack, and a
 * bodyweight movement carries no load at all.
 */
export function defaultWeight(equipment: string): number {
  const e = (equipment || '').toLowerCase();
  if (e.includes('body')) return 0;
  if (e.includes('barbell') || e.includes('smith') || e.includes('trap')) return 20;
  if (e.includes('dumbbell')) return 5;
  return 10; // cable, leverage machine, sled
}
