/**
 * The dated history the plan adapts to.
 *
 * The plan is built from a profile; adapting it needs the record behind the profile — every
 * morning weight, every logged day of food, every set with the reps in reserve actually
 * reached, every night's sleep. Those are the inputs `bulker-training-reference-dataset.json`
 * v2.2.0 names in `tracking.log` and `nutrition.adjustment_algorithm.inputs`, and the measured
 * TDEE in `nutrition.energy.tdee_back_calculation` cannot be computed without them.
 *
 * One record per day, keyed by the local calendar date, so two weeks of history is an array and
 * not a single "current value". Persisted the same way the profile is (persist.ts): AsyncStorage
 * on the phone, localStorage in the preview, and an honest session-only fallback when neither
 * exists — the caller can read `canPersist` to say so on screen.
 *
 * Nothing here decides anything. The rules that read this history are the next round.
 */

export type WeighIn = {
  /** YYYY-MM-DD, local. */
  date: string;
  kg: number;
  /** Where the number came from: typed in, or read from the phone's health store. */
  source?: 'manual' | 'health';
};

export type IntakeDay = {
  date: string;
  kcal: number;
  proteinG: number;
  /**
   * True only when the person finished logging that day. The reference averages intake over
   * 14-21 days; a half-logged day drags the average down and makes the measured TDEE read low,
   * so an incomplete day is kept but never counted.
   */
  complete: boolean;
};

export type SetEntry = {
  load: number;
  reps: number;
  /** Reps left in the tank on this set. Null when he did not say. */
  rir: number | null;
};

export type SetLog = {
  date: string;
  exercise: string;
  /** The engine's movement pattern, so a stall can be read per pattern as well as per exercise. */
  pattern?: string;
  sets: SetEntry[];
};

export type SleepNight = {
  date: string;
  hours: number;
};

export type TrainingLogs = {
  weighIns: WeighIn[];
  intake: IntakeDay[];
  setLogs: SetLog[];
  sleep: SleepNight[];
};

export const emptyLogs = (): TrainingLogs => ({ weighIns: [], intake: [], setLogs: [], sleep: [] });

/* ── dates ─────────────────────────────────────────────────────────────────── */

export const dateKey = (d: Date = new Date()): string => {
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
};

const DAY_MS = 86400000;
const at = (key: string) => new Date(`${key}T00:00:00`).getTime();
export const daysBetween = (from: string, to: string): number => Math.round((at(to) - at(from)) / DAY_MS);
const mean = (xs: number[]): number => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : NaN);

/* ── storage ───────────────────────────────────────────────────────────────── */

const KEY = 'bulker.logs.v1';

type Store = { get: (key: string) => Promise<string | null>; set: (key: string, value: string) => Promise<void> };

function nativeStore(): Store | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires, global-require
    const mod = require('@react-native-async-storage/async-storage');
    return { get: (k) => mod.getItem(k), set: (k, v) => mod.setItem(k, v) };
  } catch {
    return null;
  }
}

function webStore(): Store | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    return {
      get: async (k) => localStorage.getItem(k),
      set: async (k, v) => { localStorage.setItem(k, v); },
    };
  } catch {
    return null;
  }
}

const store = (): Store | null => nativeStore() ?? webStore();
export const canPersist = store() !== null;

let cache: TrainingLogs | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export const subscribe = (fn: () => void): (() => void) => {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
};

/** The record in memory, loaded once. Empty until `loadLogs` finishes. */
export const getLogs = (): TrainingLogs => cache ?? emptyLogs();

export async function loadLogs(): Promise<TrainingLogs> {
  const s = store();
  if (!s) return getLogs();
  try {
    const raw = await s.get(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<TrainingLogs>;
      cache = {
        weighIns: Array.isArray(parsed.weighIns) ? parsed.weighIns : [],
        intake: Array.isArray(parsed.intake) ? parsed.intake : [],
        setLogs: Array.isArray(parsed.setLogs) ? parsed.setLogs : [],
        sleep: Array.isArray(parsed.sleep) ? parsed.sleep : [],
      };
    }
  } catch {
    /* a corrupt record reads as empty, and the next write replaces it */
  }
  emit();
  return getLogs();
}

function commit(next: TrainingLogs): void {
  cache = next;
  emit();
  const s = store();
  if (s) s.set(KEY, JSON.stringify(next)).catch(() => { /* private mode: the session still holds it */ });
}

/** Replaces the day's record when one already exists, so a correction is not a second entry. */
export function addWeighIn(entry: WeighIn): void {
  const logs = getLogs();
  const rest = logs.weighIns.filter((w) => w.date !== entry.date);
  commit({ ...logs, weighIns: [...rest, entry].sort((a, b) => a.date.localeCompare(b.date)) });
}

export function setIntakeDay(entry: IntakeDay): void {
  const logs = getLogs();
  const rest = logs.intake.filter((d) => d.date !== entry.date);
  commit({ ...logs, intake: [...rest, entry].sort((a, b) => a.date.localeCompare(b.date)) });
}

/** Appends a finished exercise to its day; the same exercise twice in a day merges its sets. */
export function appendSetLog(entry: SetLog): void {
  const logs = getLogs();
  const same = logs.setLogs.find((l) => l.date === entry.date && l.exercise === entry.exercise);
  const next = same
    ? logs.setLogs.map((l) => (l === same ? { ...l, sets: [...l.sets, ...entry.sets] } : l))
    : [...logs.setLogs, entry];
  commit({ ...logs, setLogs: next });
}

export function setSleep(entry: SleepNight): void {
  const logs = getLogs();
  const rest = logs.sleep.filter((s) => s.date !== entry.date);
  commit({ ...logs, sleep: [...rest, entry].sort((a, b) => a.date.localeCompare(b.date)) });
}

export function resetLogs(): void {
  commit(emptyLogs());
}

/* ── the measured TDEE ─────────────────────────────────────────────────────── */

/** nutrition.energy.tdee_back_calculation: one kilogram of body weight is about 1100 kcal. */
export const KCAL_PER_KG = 1100;
export const MIN_DAYS = 14;
export const PREFERRED_DAYS = 21;

export type TdeeEstimate =
  | { status: 'insufficient'; days: number; why: string }
  | {
    status: 'ok';
    tdee: number;
    days: number;
    intakeAvg: number;
    weeklyChangeKg: number;
    from: string;
    to: string;
    source: string;
  };

/**
 * nutrition.energy.tdee_back_calculation, exactly as the reference states it:
 *   TDEE ~= average_daily_intake_kcal - (weekly_weight_change_kg * 1100)
 * with at least 14 days of data and 21 preferred, and weekly averages rather than single days.
 *
 * The average weight of the last seven days against the seven before it is the reference's
 * "weekly averages"; a single morning's water weight never moves the estimate.
 */
export function tdeeFromLogs(logs: TrainingLogs, today: string = dateKey()): TdeeEstimate {
  const from = new Date(at(today) - (PREFERRED_DAYS - 1) * DAY_MS);
  const fromKey = dateKey(from);
  const intakeDays = logs.intake.filter((d) => d.complete && d.date >= fromKey && d.date <= today);
  const days = new Set(intakeDays.map((d) => d.date)).size;
  if (days < MIN_DAYS) {
    return { status: 'insufficient', days, why: `محتاجين ${MIN_DAYS} يوم مسجّل على الأقل (فيه ${days})` };
  }

  const week = (offsetDays: number): number[] => {
    const end = new Date(at(today) - offsetDays * DAY_MS);
    const start = new Date(end.getTime() - 6 * DAY_MS);
    return logs.weighIns
      .filter((w) => w.date >= dateKey(start) && w.date <= dateKey(end))
      .map((w) => w.kg);
  };
  const lastWeek = week(0);
  const priorWeek = week(7);
  if (lastWeek.length < 3 || priorWeek.length < 3) {
    return {
      status: 'insufficient',
      days,
      why: 'محتاجين وزن مسجّل ٣ أيام على الأقل في كل أسبوع من الأسبوعين',
    };
  }

  const intakeAvg = Math.round(mean(intakeDays.map((d) => d.kcal)));
  const weeklyChangeKg = Number((mean(lastWeek) - mean(priorWeek)).toFixed(2));
  const tdee = Math.round((intakeAvg - weeklyChangeKg * KCAL_PER_KG) / 10) * 10;
  return {
    status: 'ok',
    tdee,
    days,
    intakeAvg,
    weeklyChangeKg,
    from: fromKey,
    to: today,
    source: 'nutrition.energy.tdee_back_calculation',
  };
}

/** Mean weight of each seven-day window, oldest first: what a weight chart should draw. */
export function weeklyWeightMeans(logs: TrainingLogs, today: string = dateKey()): { from: string; to: string; mean: number; days: number }[] {
  const out: { from: string; to: string; mean: number; days: number }[] = [];
  for (let offset = PREFERRED_DAYS - 7; offset >= 0; offset -= 7) {
    const end = new Date(at(today) - offset * DAY_MS);
    const start = new Date(end.getTime() - 6 * DAY_MS);
    const xs = logs.weighIns.filter((w) => w.date >= dateKey(start) && w.date <= dateKey(end)).map((w) => w.kg);
    if (xs.length) out.push({ from: dateKey(start), to: dateKey(end), mean: Number(mean(xs).toFixed(2)), days: xs.length });
  }
  return out;
}
