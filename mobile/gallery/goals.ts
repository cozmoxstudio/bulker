/**
 * The targets the app keeps for him.
 *
 * Health Connect has no goals API - it stores readings, not intentions - so a daily
 * step target can only live here, as a setting. It starts closed: the app has no
 * opinion about his day until he opens it, and the only number it ever offers is one
 * computed from his own readings, shown to him before anything is stored.
 */
import React from 'react';
import * as kv from './kv';

const STEPS_KEY = 'bulker.goal.steps.v2';

export type StepsGoal = { enabled: boolean; value: number | null };

/** Closed until he opens it, and nothing is invented while it is closed. */
const CLOSED: StepsGoal = { enabled: false, value: null };

let stepsGoal: StepsGoal = CLOSED;
const listeners = new Set<() => void>();

function parse(raw: string | null): StepsGoal {
  if (!raw) return CLOSED;
  try {
    const parsed = JSON.parse(raw) as Partial<StepsGoal>;
    const value = typeof parsed?.value === 'number' && Number.isFinite(parsed.value) && parsed.value > 0 ? Math.round(parsed.value) : null;
    return { enabled: Boolean(parsed?.enabled) && value !== null, value };
  } catch {
    return CLOSED;
  }
}

export const getStepsGoal = (): StepsGoal => stepsGoal;

/** Open the goal with a number, or close it again with null. */
export function setStepsGoal(next: StepsGoal | null): void {
  if (next === null) {
    stepsGoal = CLOSED;
  } else {
    const value = Number.isFinite(next.value) && (next.value as number) > 0 ? Math.round(next.value as number) : null;
    stepsGoal = { enabled: Boolean(next.enabled) && value !== null, value };
  }
  try {
    kv.set(STEPS_KEY, JSON.stringify(stepsGoal));
  } catch {
    /* a store that cannot write keeps the value for this session and says so elsewhere */
  }
  listeners.forEach((l) => l());
}

export function loadStepsGoal(): void {
  const next = parse(kv.get(STEPS_KEY));
  if (next.enabled === stepsGoal.enabled && next.value === stepsGoal.value) return;
  stepsGoal = next;
  listeners.forEach((l) => l());
}

/* the phone's store is read once at launch: pick the stored goal up when it lands */
kv.afterHydrate(loadStepsGoal);

export function useStepsGoal(): StepsGoal {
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

/**
 * The suggestion: his own last 30 days plus a tenth, rounded to a hundred.
 *
 * No data means no suggestion - a number pulled out of the air would be the same
 * invented target this whole screen exists to avoid.
 */
export function suggestStepsGoal(avg: number | null): number | null {
  if (avg === null || !Number.isFinite(avg) || avg <= 0) return null;
  return Math.round((avg * 1.1) / 100) * 100;
}
