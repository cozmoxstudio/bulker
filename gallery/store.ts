import React from 'react';
import { Profile, demoProfile, demoLogs } from './data';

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

export const logs = demoLogs;
