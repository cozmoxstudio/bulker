import React from 'react';
import { Profile, demoProfile, demoLogs, meals as mealTemplate, computeWater, waterCupMl, waterBottleMl } from './data';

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
  current = { ...current, ...patch };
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
 * The water target, rounded once to a tenth of a litre and used as-is everywhere.
 *
 * Every screen and every sum reads this number, so the target, the remaining
 * figure and the glass count can never disagree with each other.
 */
export const waterTargetMl = (profile: Profile, trainingMinutes: number) =>
  Math.floor((computeWater(profile, trainingMinutes) / 1000) * 10) * 100;

export const logs = demoLogs;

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

const templateMeals = (): Meal[] =>
  mealTemplate.map((m, i) => ({ id: `t${i + 1}`, name: m.name, detail: m.detail, kcal: m.kcal, protein: m.protein, fromTemplate: true }));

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

const commitWater = () => {
  try {
    if (typeof localStorage !== 'undefined') localStorage.setItem(waterKey(), JSON.stringify(waterList));
  } catch {
    /* private mode: the entry still holds for this session */
  }
  waterListeners.forEach((l) => l());
};

export const getWaterLog = () => waterList;

/** What the day adds up to: the only source of the drunk half of every water figure. */
export const waterMlTotal = (list: WaterEntry[] = waterList) => list.reduce((sum, e) => sum + e.amount, 0);

export function logWater(amount: number, kind: string) {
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
