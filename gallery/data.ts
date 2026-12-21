/** Shared screen data. One source of truth per fact across the five screens. */

export type DayState = 'done' | 'missed' | 'today' | 'rest';

export const weekDays: { label: string; state: DayState }[] = [
  { label: 'سبت', state: 'done' },
  { label: 'حد', state: 'done' },
  { label: 'اتنين', state: 'rest' },
  { label: 'تلات', state: 'done' },
  { label: 'أربع', state: 'today' },
  { label: 'خميس', state: 'rest' },
  { label: 'جمعة', state: 'rest' },
];

/** Today's activity, one row per tracked habit. */
export const activity = {
  workout: { done: 3, total: 3 },
  calories: { eaten: 2180, target: 2600 },
  water: { ml: 1600, target: 2500 },
  steps: { count: 7420, target: 10000 },
};

export const stepsWeek = [6200, 7800, 4100, 9000, 7400, 5500, 7420];

export const weight = {
  now: 82.4,
  start: 78,
  goal: 88,
  week: [81.2, 81.4, 81.3, 81.6, 81.9, 82.1, 82.4],
};
