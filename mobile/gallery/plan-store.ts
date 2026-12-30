import * as kv from './kv';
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
const STARTED_KEY = 'bulker.plan.started.v1';
let current: Plan | null = null;
const listeners = new Set<() => void>();

/* one device store for the phone and the browser (kv.ts) */
const store = kv.canPersist
  ? {
      get: async (k: string) => kv.get(k),
      set: async (k: string, v: string) => {
        kv.set(k, v);
      },
    }
  : null;

export const getPlan = () => current;

export function savePlan(plan: Plan) {
  /* A new plan starts with no review history: the old review's changes die with the old plan. */
  resetReviewState();
  current = plan;
  listeners.forEach((l) => l());
  store?.set(KEY, JSON.stringify(plan)).catch(() => undefined);
  /*
   * The date the plan started, kept beside it. Without it every session looks like
   * week one, because there is no other way to know how far into the plan he is.
   */
  if (kv.get(STARTED_KEY) === null) kv.set(STARTED_KEY, String(Date.now()));
}

/** Epoch ms the current plan started, or null when there is none on this phone. */
export function planStartedAt(): number | null {
  const raw = kv.get(STARTED_KEY);
  const n = raw === null ? NaN : Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/**
 * Which week of the plan this is, counting the first seven days as week one.
 *
 * No plan on the phone means week one: that is the calibration week, and the
 * conservative reading is the one to show rather than a number nobody set.
 */
export function planWeek(now: number = Date.now()): number {
  const started = planStartedAt();
  if (started === null) return 1;
  const days = Math.floor((now - started) / 86_400_000);
  return Math.max(1, Math.floor(days / 7) + 1);
}

export function clearPlan() {
  current = null;
  listeners.forEach((l) => l());
  store?.set(KEY, '').catch(() => undefined);
  kv.remove(STARTED_KEY);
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
