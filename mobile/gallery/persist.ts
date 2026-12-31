/**
 * Where the profile survives a restart.
 *
 * The app is used from a phone with no account and no server, so the only honest
 * place for "who I am" is the device. AsyncStorage is the native store; the
 * gallery preview and the harness run in a browser, where localStorage is the
 * same idea. If neither exists the value lives for the session and the screen
 * says so, rather than pretending it was saved.
 *
 * The device itself is kv.ts: AsyncStorage on a phone, localStorage in the browser,
 * and a session-only map in a build that carries neither.
 */
import * as kv from './kv';

export type PersistedProfile = {
  name: string;
  age: number;
  heightCm: number;
  weightKg: number;
  /** His own answers from أول تشغيل; absent on a profile saved before they were asked. */
  activity?: string;
  daysAvailable?: number;
  trainingExperienceMonths?: number;
  sex?: string;
  trainingDays?: number[];
  /** Absent or null when he did not set a goal. */
  goalWeightKg?: number | null;
  /** His weight on the day he set the goal: the bar is measured from here, not from today. */
  startWeightKg?: number | null;
  onboarded: boolean;
};

const KEY = 'bulker.profile.v1';

/**
 * «كمّل من غير حساب» — a decision, not an error.
 *
 * The account screen comes before the tabs on a fresh install. If the server is
 * unreachable, or he simply does not want an account yet, the app must not lock
 * him out of his own data: he says so once, it is remembered on the device, and
 * حسابي keeps the door open for later.
 */
const ACCOUNT_KEY = 'bulker.account.v1';

type Store = {
  get: (key: string) => Promise<string | null>;
  set: (key: string, value: string) => Promise<void>;
  remove: (key: string) => Promise<void>;
};

/**
 * The device store, one implementation for the phone and the browser (kv.ts).
 *
 * This file used to pick AsyncStorage itself and had no way to remove a key, which
 * is how `clearAccountSkipped` ended up calling a function the store did not have.
 * One store, one shape.
 */
const store: Store | null = kv.canPersist
  ? {
      get: async (key) => kv.get(key),
      set: async (key, value) => {
        kv.set(key, value);
      },
      remove: async (key) => {
        kv.remove(key);
      },
    }
  : null;

/** True when a restart will still find the profile. */
export const canPersist = store !== null;

export async function loadProfile(): Promise<PersistedProfile | null> {
  if (!store) return null;
  try {
    const raw = await store.get(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedProfile>;
    if (typeof parsed?.age !== 'number' || typeof parsed?.heightCm !== 'number' || typeof parsed?.weightKg !== 'number') {
      return null;
    }
    return {
      name: String(parsed.name ?? ''),
      age: parsed.age,
      heightCm: parsed.heightCm,
      weightKg: parsed.weightKg,
      activity: typeof parsed.activity === 'string' ? parsed.activity : undefined,
      daysAvailable: typeof parsed.daysAvailable === 'number' ? parsed.daysAvailable : undefined,
      trainingExperienceMonths: typeof parsed.trainingExperienceMonths === 'number' ? parsed.trainingExperienceMonths : undefined,
      sex: parsed.sex === 'male' || parsed.sex === 'female' ? parsed.sex : undefined,
      trainingDays: Array.isArray(parsed.trainingDays) ? parsed.trainingDays.filter((d: unknown) => typeof d === 'number') : undefined,
      goalWeightKg: typeof parsed.goalWeightKg === 'number' ? parsed.goalWeightKg : null,
      startWeightKg: typeof parsed.startWeightKg === 'number' ? parsed.startWeightKg : null,
      onboarded: Boolean(parsed.onboarded),
    };
  } catch {
    return null;
  }
}

export async function saveProfile(next: PersistedProfile): Promise<void> {
  if (!store) return;
  try {
    await store.set(KEY, JSON.stringify(next));
  } catch {
    // a full disk is not worth crashing the app over
  }
}

export async function loadAccountSkipped(): Promise<boolean> {
  if (!store) return false;
  try {
    return (await store.get(ACCOUNT_KEY)) === 'skipped';
  } catch {
    return false;
  }
}

/** Undo the "continue without an account" answer: signing in or out both clear it. */
export async function clearAccountSkipped(): Promise<void> {
  if (!store) return;
  try {
    await store.remove(ACCOUNT_KEY);
  } catch {
    // the flag only has to survive a restart; a full disk is not worth a crash
  }
}

export async function saveAccountSkipped(): Promise<void> {
  if (!store) return;
  try {
    await store.set(ACCOUNT_KEY, 'skipped');
  } catch {
    // the flag only has to survive a restart; a full disk is not worth a crash
  }
}
