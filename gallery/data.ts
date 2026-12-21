/** Shared screen data. One source of truth per fact across the five screens. */

export type DayState = 'done' | 'missed' | 'today' | 'rest' | 'upcoming';
export type DayKind = 'training' | 'rest';

/** Arabic weekday, indexed by Date.getDay() (0 = Sunday). */
const WEEKDAY = ['حد', 'اتنين', 'تلات', 'أربع', 'خميس', 'جمعة', 'سبت'];

/** The device clock, not a hard-coded day: every "today" on every screen reads this. */
export const now = new Date();
export const todayLabel = WEEKDAY[now.getDay()];

/** The Saturday-first week the strip is drawn in, as Date.getDay() values. */
const WEEK = [6, 0, 1, 2, 3, 4, 5];
const KIND: DayKind[] = ['training', 'training', 'rest', 'training', 'training', 'rest', 'rest'];

export const todayIndex = WEEK.indexOf(now.getDay());
export const trainingCount = KIND.filter((k) => k === 'training').length;
export const restCount = KIND.length - trainingCount;

export const weekDays: { label: string; kind: DayKind; state: DayState }[] = WEEK.map((jsDay, i) => ({
  label: WEEKDAY[jsDay],
  kind: KIND[i],
  state: i === todayIndex ? 'today' : i < todayIndex ? (KIND[i] === 'rest' ? 'rest' : 'done') : 'upcoming',
}));

/** The trailing seven days, oldest first, ending today: what «آخر 7 أيام» means. */
export const lastSeven: string[] = Array.from({ length: 7 }, (_, k) => {
  const d = new Date(now);
  d.setDate(now.getDate() - (6 - k));
  return WEEKDAY[d.getDay()];
});

/** Today's activity, one row per tracked habit. */
export const activity = {
  workout: { done: 3, total: 3 },
  calories: { eaten: 2180, target: 2600 },
  water: { ml: 1500, target: 2500 },
  steps: { count: 7420, target: 10000 },
};

/** Steps per day, oldest → today. Last entry is the 7,420 on the card. */
export const stepsWeek = [6200, 7800, 4100, 9000, 5500, 4300, 7420];

/** Litres per day, oldest → today; today's slot is the live total. */
export const waterWeek: (number | null)[] = [1.8, 2.2, 1.4, 2.5, 1.5, 1.2, null];

/** The day's water, shared by Home's card and the log behind it, so a glass
 * added on Home is the same glass the log lists. 2.5 L is ten 250 ml glasses. */
export type WaterEntry = { time: string; amount: number; kind: string };

export const waterLog: WaterEntry[] = [
  { time: '07:40', amount: 250, kind: 'كوب' },
  { time: '09:15', amount: 250, kind: 'كوب' },
  { time: '11:50', amount: 750, kind: 'زجاجة' },
  { time: '13:20', amount: 250, kind: 'كوب' },
];

export const waterTotalMl = () => waterLog.reduce((sum, e) => sum + e.amount, 0);

export const weight = {
  now: 82.4,
  start: 78,
  goal: 88,
  week: [81.2, 81.4, 81.3, 81.6, 81.9, 82.1, 82.4],
};
