/**
 * When a water reminder fires, per person.
 *
 * A reminder is one glass of that person's own day. The day's need comes from the
 * engine (37.5 ml/kg + 750 ml for every training hour — S2 ص2 / S3), and that need
 * sits inside the reference dataset's own fluid range
 * (plan-reference/bulker-training-reference-dataset.json, rules.nutrition.macros.fluids:
 * men 3.0–3.7 L, women 2.2–2.7 L per day, evidence moderate, source Sawka 2005,
 * PMID 16028570). The number of reminders is what is left of that need divided by
 * the glass the app already counts in (240 ml, `waterCupMl` in data.ts), and the
 * times are those glasses spread across the day. A heavier person on a training
 * day therefore gets more reminders, later into the day, than a lighter person on
 * a rest day — and neither is a fixed hour in the code.
 *
 * The one number here the reference does not give is the window a reminder may
 * fire in; see WATER_REMINDER_WINDOW.
 *
 * Nothing in this file reads a clock, a store or React: it takes the day and the
 * numbers and returns instants, so the schedule can be tested on its own
 * (water-reminders.test.mjs).
 */

/** The hours a reminder may fire in, in minutes after midnight. */
export type ReminderWindow = { startMinute: number; endMinute: number };

/**
 * The hours a reminder may fire in.
 *
 * This is the only number in this file the reference does not supply: the dataset
 * gives the daily fluid total, not when to be reminded. 08:00–22:00 is a product
 * choice — a nudge at 03:00 is noise, not coaching — kept here alone so it changes
 * in one line when a reference says otherwise.
 */
export const WATER_REMINDER_WINDOW: ReminderWindow = { startMinute: 8 * 60, endMinute: 22 * 60 };

/** Never two reminders closer together than this: two at once is one reminder, not two. */
export const MIN_REMINDER_GAP_MINUTES = 60;

/** A reminder scheduled for a minute already gone never fires; leave the clock a little room. */
export const MIN_LEAD_MINUTES = 5;

/**
 * The day's edges, when the phone knows when he slept.
 *
 * The window above is the default; a person whose phone records sleep has a better
 * one: an hour after he woke, to an hour before he went to bed. Those two hours are
 * the direction محمد gave for this ("بعد ما يصحى بساعة، وقفلها قبل ما ينام بساعة"),
 * not a figure from the reference. A window shorter than four hours, or one that
 * does not make sense (bedtime before waking, a night shift), falls back to the
 * default rather than squeezing eight glasses into an hour.
 */
export const SLEEP_WAKE_BUFFER_MINUTES = 60;
export const SLEEP_BED_BUFFER_MINUTES = 60;
export const MIN_WINDOW_MINUTES = 240;
export const EARLIEST_WINDOW_START = 5 * 60;
export const LATEST_WINDOW_END = 23 * 60 + 30;

export type DayWindow = ReminderWindow & { source: 'sleep' | 'default' };

/** When he last woke and last went to bed, as minutes after midnight. */
export type LastSleep = { wakeMinute: number; bedMinute: number } | null;

/** The default window, or his own day if the phone recorded the night. */
export function windowFromSleep(last: LastSleep): DayWindow {
  const fallback: DayWindow = { ...WATER_REMINDER_WINDOW, source: 'default' };
  if (!last) return fallback;
  const { wakeMinute, bedMinute } = last;
  if (!Number.isFinite(wakeMinute) || !Number.isFinite(bedMinute)) return fallback;
  const start = Math.max(EARLIEST_WINDOW_START, Math.round(wakeMinute) + SLEEP_WAKE_BUFFER_MINUTES);
  const end = Math.min(LATEST_WINDOW_END, Math.round(bedMinute) - SLEEP_BED_BUFFER_MINUTES);
  if (end - start < MIN_WINDOW_MINUTES) return fallback;
  return { startMinute: start, endMinute: end, source: 'sleep' };
}

/** A window as a person reads it: 8ص · 10م on the phone's own clock. */
export const windowClock = (minute: number) => `${pad(Math.floor((minute % 1440) / 60))}:${pad(minute % 60)}`;

export type WaterReminder = {
  /** The instant it should fire. */
  at: Date;
  /** Which of the rotating bodies it carries. */
  textIndex: number;
  /** The day it belongs to, YYYY-MM-DD, so one day's reminders can be cancelled alone. */
  day: string;
};

export type WaterDayState = {
  day: string;
  targetMl: number;
  /** What is left of today's target. Zero once he has had his need. */
  remainingMl: number;
  /** True when today's log has reached today's target: reminders stop until tomorrow. */
  reachedGoal: boolean;
  times: Date[];
};

export type WaterPlanInput = {
  /** The moment the plan is built from; nothing is scheduled before it. */
  now: Date;
  /** The glass the app counts in, ml. */
  cupMl: number;
  /** Drunk today, ml. Only today has a log: a new day starts at zero. */
  drunkMl: number;
  /** How many days to plan ahead, today included. */
  days: number;
  /** The day's target for a given calendar day: a training day needs more than a rest day. */
  targetForDay: (day: Date) => number;
  window?: ReminderWindow;
  /** How many rotating bodies exist, so the plan can cycle through all of them. */
  texts?: number;
};

export type WaterPlan = {
  reminders: WaterReminder[];
  today: WaterDayState;
};

const pad = (n: number) => `${n}`.padStart(2, '0');

/** YYYY-MM-DD for a day, the same stamp the water log is keyed by. */
export const waterDayStamp = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const minutesOfDay = (d: Date) => d.getHours() * 60 + d.getMinutes();

/** Has today's log reached today's target? The one question that stops the reminders. */
export const waterGoalReached = (targetMl: number, drunkMl: number) => targetMl > 0 && drunkMl >= targetMl;

/**
 * The day's reminder times, as minutes after midnight.
 *
 * One time per glass still owed, spread evenly across what is left of the window:
 * the middle of each slot, so the first reminder is not on the stroke of the
 * window's start. A need bigger than the hours available falls back to one an
 * hour (MIN_REMINDER_GAP_MINUTES) rather than stacking two in the same minute.
 */
function dayTimes(remainingMl: number, cupMl: number, window: ReminderWindow, earliestMinute: number): number[] {
  if (!(remainingMl > 0) || !(cupMl > 0)) return [];
  const glasses = Math.ceil(remainingMl / cupMl);
  const from = Math.max(window.startMinute, earliestMinute);
  const span = window.endMinute - from;
  if (span < MIN_REMINDER_GAP_MINUTES) return [];
  const slots = Math.min(glasses, Math.floor(span / MIN_REMINDER_GAP_MINUTES));
  if (slots <= 0) return [];
  const step = span / slots;
  return Array.from({ length: slots }, (_, i) => Math.round(from + (i + 0.5) * step));
}

/**
 * The plan: today's state and the reminders for the days ahead.
 *
 * Today is built from what is left of the need, so a glass logged at noon moves
 * the afternoon's reminders; the days after today are built from their own full
 * target, because nobody has drunk tomorrow yet.
 */
export function planWaterReminders(input: WaterPlanInput): WaterPlan {
  const { now, cupMl, drunkMl, targetForDay } = input;
  const window = input.window ?? WATER_REMINDER_WINDOW;
  const texts = Math.max(1, Math.floor(input.texts ?? 7));
  const dayCount = Math.max(1, Math.floor(input.days));
  const base = startOfDay(now);
  const reminders: WaterReminder[] = [];
  let today: WaterDayState | null = null;

  for (let k = 0; k < dayCount; k++) {
    const day = addDays(base, k);
    const dayStamp = waterDayStamp(day);
    const targetMl = Math.max(0, Math.round(targetForDay(day)));
    const drunk = k === 0 ? Math.max(0, Math.round(drunkMl)) : 0;
    const remainingMl = Math.max(0, targetMl - drunk);
    const reachedGoal = waterGoalReached(targetMl, drunk);
    const earliest = k === 0 ? minutesOfDay(now) + MIN_LEAD_MINUTES : 0;
    const minutes = reachedGoal ? [] : dayTimes(remainingMl, cupMl, window, earliest);
    const times = minutes.map((m) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), Math.floor(m / 60), m % 60, 0, 0));
    times.forEach((at, i) => {
      reminders.push({ at, textIndex: (k + i) % texts, day: dayStamp });
    });
    if (k === 0) today = { day: dayStamp, targetMl, remainingMl, reachedGoal, times };
  }

  return { reminders, today: today as WaterDayState };
}

/** HH:MM in the phone's own clock, for the panel that shows the day's times. */
export const clockLabel = (at: Date) => `${pad(at.getHours())}:${pad(at.getMinutes())}`;
