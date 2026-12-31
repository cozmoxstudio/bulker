/**
 * The targets the app keeps for him.
 *
 * Health Connect has no goals API - it stores readings, not intentions - so a daily
 * step target can only live here, as a setting with a default. Nothing on a screen
 * may print a target that this module did not return, and nothing here is invented
 * per render: the value is stored once and read back.
 */
import React from 'react';
import * as kv from './kv';

const STEPS_KEY = 'bulker.goal.steps.v1';
/** The design's number, and the default until he changes it in شخصي. */
export const DEFAULT_STEPS_GOAL = 10000;

let stepsGoal = DEFAULT_STEPS_GOAL;
const listeners = new Set<() => void>();

function readSync(): number | null {
  try {
    const raw = kv.get(STEPS_KEY);
    if (!raw) return null;
    const n = Number(raw);
    return Number.isFinite(n) && n > 0 ? Math.round(n) : null;
  } catch {
    return null;
  }
}

export const getStepsGoal = (): number => stepsGoal;

export function setStepsGoal(value: number): void {
  if (!Number.isFinite(value) || value <= 0) return;
  stepsGoal = Math.round(value);
  try {
    kv.set(STEPS_KEY, String(stepsGoal));
  } catch {
    /* a store that cannot write keeps the value for this session and says so elsewhere */
  }
  listeners.forEach((l) => l());
}

export function loadStepsGoal(): void {
  const stored = readSync();
  const next = stored ?? DEFAULT_STEPS_GOAL;
  if (next === stepsGoal) return;
  stepsGoal = next;
  listeners.forEach((l) => l());
}

/* the phone's store is read once at launch: pick the stored goal up when it lands */
kv.afterHydrate(loadStepsGoal);

export function useStepsGoal(): number {
  const [value, set] = React.useState(stepsGoal);
  React.useEffect(() => {
    const fn = () => set(stepsGoal);
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  }, []);
  return value;
}
