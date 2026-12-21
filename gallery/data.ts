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
  water: { ml: 1500, target: 2500 },
  steps: { count: 7420, target: 10000 },
};

// One entry per day in weekDays order (سبت first). Wednesday (أربع) is today,
// so its value is the same 7,420 the steps card shows.
export const stepsWeek = [6200, 7800, 4100, 9000, 7420, 5500, 4300];

export const weight = {
  now: 82.4,
  start: 78,
  goal: 88,
  week: [81.2, 81.4, 81.3, 81.6, 81.9, 82.1, 82.4],
};
