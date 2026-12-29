import React from 'react';
import type { Plan } from './plan-engine';
import { resetReviewState } from './logs';

/**
 * The generated plan, held for the session.
 *
 * The plan is a pure function of the answers, so it can always be rebuilt; what
 * is worth keeping is the answers themselves, and those live with the profile.
 * This store keeps the result so every tab shows the same plan, and writes it to
 * the device store best-effort so a restart does not lose it.
 */

const KEY = 'bulker.plan.v1';
let current: Plan | null = null;
const listeners = new Set<() => void>();

function device(): { get: (k: string) => Promise<string | null>; set: (k: string, v: string) => Promise<void> } | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires, global-require
    const mod = require('@react-native-async-storage/async-storage');
    const store = mod?.default ?? mod;
    if (store?.getItem && store?.setItem) return { get: (k) => store.getItem(k), set: (k, v) => store.setItem(k, v) };
  } catch {
    // not in this build
  }
  try {
    if (typeof localStorage !== 'undefined') {
      return {
        get: async (k) => localStorage.getItem(k),
        set: async (k, v) => { localStorage.setItem(k, v); },
      };
    }
  } catch {
    // no storage
  }
  return null;
}
const store = device();

export const getPlan = () => current;

export function savePlan(plan: Plan) {
  /* A new plan starts with no review history: the old review's changes die with the old plan. */
  resetReviewState();
  current = plan;
  listeners.forEach((l) => l());
  store?.set(KEY, JSON.stringify(plan)).catch(() => undefined);
}

export function clearPlan() {
  current = null;
  listeners.forEach((l) => l());
  store?.set(KEY, '').catch(() => undefined);
}

export function useGeneratedPlan(): Plan | null {
  const [snapshot, setSnapshot] = React.useState(current);
  React.useEffect(() => {
    const listener = () => setSnapshot(current);
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  }, []);
  return snapshot;
}

export async function loadPlan() {
  if (!store) return;
  try {
    const raw = await store.get(KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as Plan;
    if (parsed && parsed.status === 'ok' && Array.isArray(parsed.days)) {
      current = parsed;
      listeners.forEach((l) => l());
    }
  } catch {
    // a corrupt saved plan is not worth a crash: the answers can rebuild it
  }
}
