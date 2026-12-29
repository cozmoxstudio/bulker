import React from 'react';
import { Profile, Logs, demoProfile, computeWater, waterCupMl, waterBottleMl, trainsToday } from './data';
import {
  addWeighIn, setIntakeDay, getLogs, loadLogs, subscribe as subscribeLogs, dateKey, type TrainingLogs,
} from './logs';

/**
 * The one profile the app is running on.
 *
 * Every coaching number on every screen is computed from this object by the
 * engine in data.ts — nothing on screen holds a target of its own. حسابي edits
 * it, and every screen that reads it re-renders.
 *
 * It is a module-level store rather than a context so that each screen in the
 * gallery, which is mounted on its own, still sees the same profile.
 */

let current: Profile = { ...demoProfile };
const listeners = new Set<() => void>();

export const getProfile = () => current;

export function updateProfile(patch: Partial<Profile>) {
  const weightChanged = typeof patch.weightKg === 'number' && patch.weightKg !== current.weightKg;
  current = { ...current, ...patch };
  if (weightChanged && typeof patch.weightKg === 'number') recordWeight(patch.weightKg);
  listeners.forEach((l) => l());
}

export function resetProfile() {
  current = { ...demoProfile };
  listeners.forEach((l) => l());
}

/** Read the profile and the setter for it; a screen re-renders on every edit. */
export function useProfile(): [Profile, (patch: Partial<Profile>) => void] {
  const [snapshot, setSnapshot] = React.useState(current);
  React.useEffect(() => {
    const listener = () => setSnapshot(current);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  }, []);
  return [snapshot, updateProfile];
}

/** Today's water target: the base plus the training hour, when today trains. */
export const trainingMinutesToday = (isTrainingDay: boolean) => (isTrainingDay ? 60 : 0);

/**
 * Whether today is a training day, from the week the plan itself draws.
 *
 * Every screen that computes a water target asks this one question, so Home, the
 * water screen and الحساب cannot show three different litres for the same day.
 */
export const isTrainingToday = (profile?: Profile) => trainsToday(profile?.trainingDays ?? current.trainingDays);

/** The day's water target, in ml. One function, so there is one number. */
export const waterTargetFor = (profile: Profile) => waterTargetMl(profile, trainingMinutesToday(isTrainingToday(profile)));

/**
 * The water target, rounded once to a tenth of a litre and used as-is everywhere.
 *
 * Every screen and every sum reads this number, so the target, the remaining
 * figure and the glass count can never disagree with each other.
 */
export const waterTargetMl = (profile: Profile, trainingMinutes: number) =>
  Math.floor((computeWater(profile, trainingMinutes) / 1000) * 10) * 100;

/**
 * His logs, which start empty.
 *
 * The app used to open on a week of sample weights, a day of sample meals and
 * 1,440 ml of water that he never logged. Numbers he did not produce are the one
 * thing he has rejected twice, so the honest starting state is nothing at all —
 * every screen shows its empty state until he logs something.
 */
export const logs: Logs = { weightLog: [], meals: [], waterMl: 0, sleepHours: null, sessions: [], startedOn: null };

/* ────────────────────────────────────────────────────────────────────────────
 * Today's meals.
 *
 * The five-meal day in the source is a starting template, not the app's list:
 * every row can be edited, replaced or deleted, and he can add his own. What
 * the screens show as eaten is the sum of whatever is actually here, so the
 * rails, the ring and the coach read his day, not the sample one.
 *
 * Kept in localStorage so an edit survives a reload.
 * ──────────────────────────────────────────────────────────────────────────── */

export type Meal = {
  id: string;
  name: string;
  detail: string;
  kcal: number;
  protein: number | null;
  /** True while the row is still the source's own meal, untouched. */
  fromTemplate: boolean;
};

/** Nothing pre-filled: the first meal on التغذية is one he adds. */
const templateMeals = (): Meal[] => [];

/** YYYY-MM-DD for today, so every day-keyed store rolls over together. */
const dayStamp = () => {
  const d = new Date();
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
};

/** One day's meals, keyed by the day: tomorrow starts empty on its own. */
const dayKey = () => `bulker.meals.v2.${dayStamp()}`;

const readMeals = (): Meal[] => {
  try {
    const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(dayKey());
    if (!raw) return [];
    const parsed = JSON.parse(raw) as Meal[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

let mealList: Meal[] = readMeals();
const mealListeners = new Set<() => void>();

const commitMeals = () => {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(dayKey(), JSON.stringify(mealList));
  } catch {
    /* private mode: the edit still holds for this session */
  }
  syncIntakeDay();
  mealListeners.forEach((l) => l());
};

export const getMeals = () => mealList;

export function addMeal(meal: { name: string; detail: string; kcal: number; protein: number | null }) {
  mealList = [...mealList, { ...meal, id: `m${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`, fromTemplate: false }];
  commitMeals();
}

export function updateMeal(id: string, patch: Partial<Omit<Meal, 'id'>>) {
  // once he edits a template meal it is his, not the source's
  mealList = mealList.map((m) => (m.id === id ? { ...m, ...patch, fromTemplate: false } : m));
  commitMeals();
}

export function removeMeal(id: string) {
  mealList = mealList.filter((m) => m.id !== id);
  commitMeals();
}

export function resetMeals() {
  mealList = templateMeals();
  commitMeals();
}

/** What the day adds up to: the only source of the eaten half of every rail. */
export const mealTotals = (ms: Meal[]) => ({
  kcal: ms.reduce((sum, m) => sum + m.kcal, 0),
  protein: ms.reduce((sum, m) => sum + (m.protein ?? 0), 0),
});

export function useMeals(): Meal[] {
  const [snapshot, setSnapshot] = React.useState(mealList);
  React.useEffect(() => {
    const listener = () => setSnapshot(mealList);
    mealListeners.add(listener);
    return () => {
      mealListeners.delete(listener);
    };
  }, []);
  return snapshot;
}

/* ────────────────────────────────────────────────────────────────────────────
 * Today's water.
 *
 * The same shape as the meals store: one list per day, kept in localStorage,
 * starting empty. Before this, water was a module-level sample array of four
 * entries, so every screen opened on 1.44 L of water he never drank, التغذية
 * read a frozen copy of that number, and the two screens could not agree.
 *
 * Every water surface (Home's card, التغذية, سجل المياه) reads and writes here,
 * so a glass added anywhere is the same glass everywhere, and tomorrow starts
 * at zero.
 * ──────────────────────────────────────────────────────────────────────────── */

export type WaterEntry = { time: string; amount: number; kind: string };

const waterKey = () => `bulker.water.v1.${dayStamp()}`;

const readWater = (): WaterEntry[] => {
  try {
    const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(waterKey());
    if (!raw) return [];
    const parsed = JSON.parse(raw) as WaterEntry[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

let waterList: WaterEntry[] = readWater();
const waterListeners = new Set<() => void>();

/** The day the list in memory belongs to. */
let waterDay = dayStamp();

/**
 * Midnight on a phone that stayed open.
 *
 * The list is read once when the module loads; without this an app left open past
 * midnight would keep yesterday's glasses, so the day would never go back to zero
 * and the reminders would think the goal was already met. Every read and every
 * write asks first whether the day has moved, and if it has, reloads that day's
 * key — which starts empty.
 */
const ensureWaterDay = () => {
  const today = dayStamp();
  if (today === waterDay) return;
  waterDay = today;
  waterList = readWater();
};

/** Listen to the day's water, so the reminder plan can follow it. */
export function subscribeWater(listener: () => void): () => void {
  waterListeners.add(listener);
  return () => {
    waterListeners.delete(listener);
  };
}

const commitWater = () => {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(waterKey(), JSON.stringify(waterList));
  } catch {
    /* private mode: the entry still holds for this session */
  }
  recordWaterTotal(waterMlTotal());
  waterListeners.forEach((l) => l());
};

export const getWaterLog = () => {
  ensureWaterDay();
  return waterList;
};

/** What the day adds up to: the only source of the drunk half of every water figure. */
export const waterMlTotal = (list: WaterEntry[] = waterList) => {
  ensureWaterDay();
  return list.reduce((sum, e) => sum + e.amount, 0);
};

export function logWater(amount: number, kind: string) {
  ensureWaterDay();
  const now = new Date();
  const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  waterList = [...waterList, { time, amount, kind }];
  commitWater();
}

/** Take the last entry back. Nothing to undo is a no-op, not an error. */
/**
 * Set the day's total in one move, for the water gauge's drag.
 *
 * Dragging raises the level continuously, so this cannot be a logWater per frame:
 * going up adds one entry for the difference, and going down takes the water back
 * off the newest entries, trimming the one it lands inside rather than deleting a
 * whole glass that was only partly overshot.
 */
export function setWaterTotal(ml: number) {
  ensureWaterDay();
  const target = Math.max(0, Math.round(ml));
  let total = waterMlTotal();
  if (total === target) return;
  if (total < target) {
    logWater(target - total, 'سحب');
    return;
  }
  const next = [...waterList];
  while (next.length > 0 && total > target) {
    const last = next[next.length - 1];
    const over = total - target;
    if (last.amount <= over) {
      next.pop();
      total -= last.amount;
    } else {
      next[next.length - 1] = { ...last, amount: last.amount - over };
      total -= over;
    }
  }
  waterList = next;
  commitWater();
}

export function undoWater() {
  ensureWaterDay();
  if (waterList.length === 0) return;
  waterList = waterList.slice(0, -1);
  commitWater();
}

/* ────────────────────────────────────────────────────────────────────────────
 * The quick-add buttons on the water screen.
 *
 * His cup is not the app's cup: the two buttons are a name and an amount he sets,
 * kept in localStorage beside the day's water rather than in Profile, because
 * Profile is the coaching engine's input (see data.ts) and this is UI state.
 * ──────────────────────────────────────────────────────────────────────────── */

export type WaterPreset = { label: string; amount: number };

const presetKey = 'bulker.water.presets.v1';
const defaultPresets = (): WaterPreset[] => [
  { label: 'كوب', amount: waterCupMl },
  { label: 'زجاجة', amount: waterBottleMl },
];

const readPresets = (): WaterPreset[] => {
  try {
    const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(presetKey);
    if (!raw) return defaultPresets();
    const parsed = JSON.parse(raw) as WaterPreset[];
    if (!Array.isArray(parsed) || parsed.length === 0) return defaultPresets();
    return parsed.map((p, i) => ({
      label: typeof p?.label === 'string' && p.label.trim() ? p.label : defaultPresets()[i]?.label ?? 'كمية',
      amount: Number.isFinite(p?.amount) ? Math.max(10, Math.round(p.amount)) : defaultPresets()[i]?.amount ?? 250,
    }));
  } catch {
    return defaultPresets();
  }
};

let presetList: WaterPreset[] = readPresets();
const presetListeners = new Set<() => void>();

const commitPresets = () => {
  if (typeof localStorage !== 'undefined') localStorage.setItem(presetKey, JSON.stringify(presetList));
  presetListeners.forEach((l) => l());
};

/** Edit one button. Written as it is typed, so there is no save step to forget. */
export function setWaterPreset(index: number, patch: Partial<WaterPreset>) {
  presetList = presetList.map((p, i) => {
    if (i !== index) return p;
    const label = patch.label === undefined ? p.label : patch.label;
    const amount = patch.amount === undefined ? p.amount : Math.max(10, Math.min(2000, Math.round(patch.amount)));
    return { label, amount };
  });
  commitPresets();
}

export function useWaterPresets(): WaterPreset[] {
  const [snapshot, setSnapshot] = React.useState(presetList);
  React.useEffect(() => {
    const listener = () => setSnapshot(presetList);
    presetListeners.add(listener);
    return () => {
      presetListeners.delete(listener);
    };
  }, []);
  return snapshot;
}

export function useWater(): WaterEntry[] {
  const [snapshot, setSnapshot] = React.useState(waterList);
  React.useEffect(() => {
    const listener = () => setSnapshot(waterList);
    waterListeners.add(listener);
    return () => {
      waterListeners.delete(listener);
    };
  }, []);
  return snapshot;
}

/* ────────────────────────────────────────────────────────────────────────────
 * The logs a chart can be drawn from.
 *
 * Every chart on the screens draws one of these, and nothing else. A series is
 * written only when the thing it measures actually happens: a day gets a water
 * total when water is logged, a weight when he saves a weight, a set count when
 * he taps a set. A day with no entry stays absent, which the chart draws as an
 * empty slot rather than a zero.
 * ──────────────────────────────────────────────────────────────────────────── */

type History = { water: Record<string, number>; weight: Record<string, number>; sets: Record<string, number> };

const historyKey = 'bulker.history.v1';

const readHistory = (): History => {
  try {
    const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(historyKey);
    const parsed = raw ? (JSON.parse(raw) as Partial<History>) : {};
    return { water: parsed.water ?? {}, weight: parsed.weight ?? {}, sets: parsed.sets ?? {} };
  } catch {
    return { water: {}, weight: {}, sets: {} };
  }
};

let history: History = readHistory();
const historyListeners = new Set<() => void>();

const commitHistory = () => {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(historyKey, JSON.stringify(history));
  } catch {
    /* private mode: the series still holds for this session */
  }
  historyListeners.forEach((l) => l());
};

/** Today's water total, as the day's point in the water chart. */
export function recordWaterTotal(ml: number) {
  const day = dayStamp();
  if (history.water[day] === ml) return;
  history = { ...history, water: { ...history.water, [day]: ml } };
  commitHistory();
}

/**
 * A weight he saved, as the day's point on the weight line — and as the dated weigh-in the plan
 * adapts to. Weight is the first input the reference's adjustment rules read
 * (nutrition.adjustment_algorithm.inputs), so it goes to both: the chart's day series and logs.ts.
 */
export function recordWeight(kg: number) {
  const day = dayStamp();
  addWeighIn({ date: day, kg, source: 'manual' });
  if (history.weight[day] === kg) return;
  history = { ...history, weight: { ...history.weight, [day]: kg } };
  commitHistory();
}

/**
 * The day's intake as the reference needs it: one entry per day, with whether the day was finished.
 * A day with nothing logged is not written at all, so the average is taken over the days he actually
 * logged rather than over zeros.
 */
function syncIntakeDay() {
  const total = mealTotals(mealList);
  if (total.kcal <= 0 && total.protein <= 0) return;
  setIntakeDay({ date: dayStamp(), kcal: total.kcal, proteinG: total.protein, complete: true });
}

/**
 * Yesterday's meals, read once at startup and written to the dated log.
 *
 * The app keeps one storage key per day, so a day that is over is a key nobody writes to again:
 * that is what "complete" means here. It is the app's own convention — the reference says nothing
 * about how a day is known to be finished, only that intake is averaged over 14-21 days.
 */
function finalizePreviousDay() {
  try {
    if (typeof localStorage === 'undefined') return;
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const raw = localStorage.getItem(`bulker.meals.v2.${dateKey(yesterday)}`);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Meal[];
    if (!Array.isArray(parsed) || !parsed.length) return;
    const kcal = parsed.reduce((sum, m) => sum + (m.kcal ?? 0), 0);
    const proteinG = parsed.reduce((sum, m) => sum + (m.protein ?? 0), 0);
    if (kcal <= 0) return;
    setIntakeDay({ date: dateKey(yesterday), kcal, proteinG, complete: true });
  } catch {
    /* a missing or unreadable day is simply not finalized */
  }
}

/** Sets he tapped today, as the day's point in the training chart. */
export function recordSets(done: number) {
  const day = dayStamp();
  if (history.sets[day] === done) return;
  history = { ...history, sets: { ...history.sets, [day]: done } };
  commitHistory();
}

function useHistorySnapshot(): History {
  const [snapshot, setSnapshot] = React.useState(history);
  React.useEffect(() => {
    const listener = () => setSnapshot(history);
    historyListeners.add(listener);
    return () => {
      historyListeners.delete(listener);
    };
  }, []);
  return snapshot;
}

/** Water per day, ml, keyed `YYYY-MM-DD`; today is always the live log. */
export function useWaterHistory(): Record<string, number> {
  const snapshot = useHistorySnapshot();
  const log = useWater();
  return { ...snapshot.water, [dayStamp()]: waterMlTotal(log) };
}

/**
 * The weight log itself, for anything outside a screen: the 14-day reminder reads
 * the same record the weight chart draws, so "he logged his weight" means the same
 * thing in both places.
 */
export function getWeightHistory(): Record<string, number> {
  return history.weight;
}

/** Weight per day, kg, keyed `YYYY-MM-DD`. */
export function useWeightHistory(): Record<string, number> {
  return useHistorySnapshot().weight;
}

/** Sets per day, keyed `YYYY-MM-DD`. */
export function useSetsHistory(): Record<string, number> {
  return useHistorySnapshot().sets;
}

/* ────────────────────────────────────────────────────────────────────────────
 * Today's session progress.
 *
 * The workout screen used to keep its set count in component state, so leaving
 * the screen reset it and Home had no way to read the same number. One store for
 * both: the screen writes here on every tap, Home reads it, and a day's count is
 * also the point the training chart draws.
 * ──────────────────────────────────────────────────────────────────────────── */

const setsKey = () => `bulker.sets.v1.${dayStamp()}`;

const readSets = (): Record<string, number> => {
  try {
    const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(setsKey());
    const parsed = raw ? (JSON.parse(raw) as Record<string, number>) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
};

let setsToday: Record<string, number> = readSets();
const setsListeners = new Set<() => void>();

const commitSets = () => {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(setsKey(), JSON.stringify(setsToday));
  } catch {
    /* private mode: the count still holds for this session */
  }
  recordSets(Object.values(setsToday).reduce((a, b) => a + b, 0));
  setsListeners.forEach((l) => l());
};

export const setsDoneTotal = (sets: Record<string, number> = setsToday) => Object.values(sets).reduce((a, b) => a + b, 0);

export function setExerciseSets(key: string, count: number) {
  setsToday = { ...setsToday, [key]: Math.max(0, count) };
  commitSets();
}

export function useSetsToday(): Record<string, number> {
  const [snapshot, setSnapshot] = React.useState(setsToday);
  React.useEffect(() => {
    const listener = () => setSnapshot(setsToday);
    setsListeners.add(listener);
    return () => {
      setsListeners.delete(listener);
    };
  }, []);
  return snapshot;
}

/* ────────────────────────────────────────────────────────────────────────────
 * The plan he chose.
 *
 * The app can recommend a plan from his inputs, but a recommendation is not his
 * plan: until he picks one, no screen names a session or counts its sets. `null`
 * is the honest state, and it is where a new install starts.
 * ──────────────────────────────────────────────────────────────────────────── */

export type PlanChoice = 'upperLower' | 'fullBody' | 'ppl' | null;

const planKey = 'bulker.plan.choice.v1';

const readPlanChoice = (): PlanChoice => {
  try {
    const raw = typeof localStorage === 'undefined' ? null : localStorage.getItem(planKey);
    return raw === 'upperLower' || raw === 'fullBody' || raw === 'ppl' ? raw : null;
  } catch {
    return null;
  }
};

let planChoice: PlanChoice = readPlanChoice();
const planListeners = new Set<() => void>();

export function getPlanChoice(): PlanChoice {
  return planChoice;
}

export function choosePlan(choice: PlanChoice) {
  planChoice = choice;
  try {
    if (typeof localStorage !== 'undefined') {
      if (choice) localStorage.setItem(planKey, choice);
      else localStorage.removeItem(planKey);
    }
  } catch {
    /* private mode: the choice still holds for this session */
  }
  planListeners.forEach((l) => l());
}

export function usePlanChoice(): PlanChoice {
  const [snapshot, setSnapshot] = React.useState(planChoice);
  React.useEffect(() => {
    const listener = () => setSnapshot(planChoice);
    planListeners.add(listener);
    return () => {
      planListeners.delete(listener);
    };
  }, []);
  return snapshot;
}

/**
 * The dated record the plan adapts to, for a screen.
 *
 * `loadLogs` reads the store once; every write after that re-renders. A screen that shows a measured
 * number reads this instead of a module-level sample, so what it draws is what was logged.
 */
export function useTrainingLogs(): TrainingLogs {
  const [snapshot, setSnapshot] = React.useState<TrainingLogs>(getLogs());
  React.useEffect(() => {
    let alive = true;
    loadLogs().then((loaded) => { if (alive) setSnapshot(loaded); });
    const unsubscribe = subscribeLogs(() => setSnapshot(getLogs()));
    return () => {
      alive = false;
      unsubscribe();
    };
  }, []);
  return snapshot;
}

/* the day before this one is closed, so its intake counts in the measured TDEE */
finalizePreviousDay();
