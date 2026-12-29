/**
 * The phone's own notifications, with no server behind them.
 *
 * Four reminders, each one a switch in حسابي: water through the day, a nudge on
 * the days the plan trains, a look at the step count before the day ends, and a
 * short summary at night. Everything is scheduled on the device with
 * expo-notifications; nothing is pushed from anywhere.
 *
 * Water is the one that is not a fixed hour. Its times are the person's own need
 * divided into glasses and spread over their day (water-reminders.ts), and they are
 * scheduled as dated one-offs so that reaching the day's need can take the rest of
 * today's away and leave tomorrow's alone. A new day starts from zero, and the
 * reminders come back with it.
 *
 * The module is required lazily and inside a try, like Health Connect: a build that
 * does not carry it (Expo Go, an older APK, the browser harness) reports
 * "unsupported" and the switches say so instead of pretending a reminder exists.
 *
 * A reminder never invents a number. The summary and the step nudge are built from
 * the last reading the app saved on this device (`bulker.health.last.v1`), and when
 * there is none they say something true without figures.
 */
import { getProfile, getWaterLog, getWeightHistory, subscribeWater, trainingMinutesToday, waterMlTotal, waterTargetMl } from './store';
import { getLang } from './lang';
import { countUnit } from '../lib/i18n/format';
import { waterCupMl } from './data';
import { WATER_REMINDER_WINDOW, clockLabel, planWaterReminders, windowFromSleep, type DayWindow, type WaterDayState, type WaterPlan } from './water-reminders';
import { readLastSleep } from './sleep-window';
import { waterReminderBodies, waterReminderTitle } from '../lib/i18n/water-strings';
import { weightReminderBodies, weightReminderTitle } from '../lib/i18n/weight-strings';

export type NotifyKind = 'water' | 'workout' | 'steps' | 'weight' | 'summary';
export type NotifySettings = Record<NotifyKind, boolean>;

export type LastReading = {
  /** The day the reading is from, as YYYY-MM-DD. */
  day: string;
  steps: number | null;
  waterMl: number | null;
};

const SETTINGS_KEY = 'bulker.notify.v1';
const READING_KEY = 'bulker.health.last.v1';
const TAG = 'bulker';

/** Off until he turns one on: a reminder he did not ask for is a bug. */
export const defaultNotifySettings: NotifySettings = { water: false, workout: false, steps: false, weight: false, summary: false };

export const notifyKinds: NotifyKind[] = ['water', 'workout', 'steps', 'weight', 'summary'];

type KV = { get: (k: string) => Promise<string | null>; set: (k: string, v: string) => Promise<void> };

function kv(): KV | null {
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
        set: async (k, v) => {
          localStorage.setItem(k, v);
        },
      };
    }
  } catch {
    // no storage at all: the switches last the session
  }
  return null;
}

const store = kv();

/** The handler is set once per process, not once per call. */
let handlerSet = false;

type NotifyModule = {
  setNotificationHandler: (h: unknown) => void;
  getPermissionsAsync: () => Promise<{ status: string; granted?: boolean }>;
  requestPermissionsAsync: () => Promise<{ status: string; granted?: boolean }>;
  setNotificationChannelAsync: (id: string, channel: unknown) => Promise<unknown>;
  getAllScheduledNotificationsAsync: () => Promise<{ identifier: string; content?: { data?: { tag?: string } } }[]>;
  cancelScheduledNotificationAsync: (id: string) => Promise<unknown>;
  scheduleNotificationAsync: (req: unknown) => Promise<string>;
};

function loadNotify(): NotifyModule | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires, global-require
    const mod = require('expo-notifications');
    const n = mod?.default ?? mod;
    if (n?.scheduleNotificationAsync && n?.requestPermissionsAsync) {
      /* Without a handler a notification that arrives while the app is open is not
         shown at all, so one switched on could fire in his hand and stay invisible. */
      if (!handlerSet) {
        handlerSet = true;
        try {
          n.setNotificationHandler?.({
            handleNotification: async () => ({ shouldShowAlert: true, shouldPlaySound: false, shouldSetBadge: false }),
          });
        } catch {
          // an older module without a handler still schedules
        }
      }
      return n as NotifyModule;
    }
  } catch {
    // this build does not carry the notifications module
  }
  return null;
}

/** Whether this build can schedule anything at all. */
export const notificationsSupported = (): boolean => loadNotify() !== null;

export async function loadNotifySettings(): Promise<NotifySettings> {
  if (!store) return { ...defaultNotifySettings };
  try {
    const raw = await store.get(SETTINGS_KEY);
    if (!raw) return { ...defaultNotifySettings };
    const parsed = JSON.parse(raw) as Partial<NotifySettings>;
    return {
      water: Boolean(parsed.water),
      workout: Boolean(parsed.workout),
      steps: Boolean(parsed.steps),
      weight: Boolean(parsed.weight),
      summary: Boolean(parsed.summary),
    };
  } catch {
    return { ...defaultNotifySettings };
  }
}

async function saveNotifySettings(next: NotifySettings): Promise<void> {
  if (!store) return;
  try {
    await store.set(SETTINGS_KEY, JSON.stringify(next));
  } catch {
    // a full disk is not worth crashing the app over
  }
}

export async function loadLastReading(): Promise<LastReading | null> {
  if (!store) return null;
  try {
    const raw = await store.get(READING_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LastReading>;
    if (typeof parsed?.day !== 'string') return null;
    return {
      day: parsed.day,
      steps: typeof parsed.steps === 'number' ? parsed.steps : null,
      waterMl: typeof parsed.waterMl === 'number' ? parsed.waterMl : null,
    };
  } catch {
    return null;
  }
}

/** Called by the steps screen after a real read, so a reminder can quote it. */
export async function saveLastReading(reading: LastReading): Promise<void> {
  if (!store) return;
  try {
    await store.set(READING_KEY, JSON.stringify(reading));
  } catch {
    // nothing to do
  }
}

export type PermissionState = 'granted' | 'denied' | 'undetermined' | 'unsupported';

export async function permissionState(): Promise<PermissionState> {
  const n = loadNotify();
  if (!n) return 'unsupported';
  try {
    const p = await n.getPermissionsAsync();
    if (p.granted || p.status === 'granted') return 'granted';
    return p.status === 'denied' ? 'denied' : 'undetermined';
  } catch {
    return 'unsupported';
  }
}

async function askPermission(): Promise<PermissionState> {
  const n = loadNotify();
  if (!n) return 'unsupported';
  try {
    const p = await n.requestPermissionsAsync();
    if (p.granted || p.status === 'granted') return 'granted';
    return p.status === 'denied' ? 'denied' : 'undetermined';
  } catch {
    return 'unsupported';
  }
}

const ymd = (d: Date) => `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`;

const ar = (lang: string, a: string, e: string) => (lang === 'ar' ? a : e);

/** The three bodies built from what the app knows; water has its own seven, in water-strings.ts. */
function bodies(reading: LastReading | null) {
  const lang = getLang();
  const today = ymd(new Date());
  const fresh = reading && reading.day === today ? reading : null;
  const steps = fresh?.steps ?? null;
  const water = fresh?.waterMl ?? null;
  return {
    workout: {
      title: ar(lang, 'يوم تمرين', 'Training day'),
      body: ar(lang, 'النهارده يوم تمرين في خطتك.', 'Today is a training day in your plan.'),
    },
    steps: {
      title: ar(lang, 'الخطوات', 'Steps'),
      body:
        steps === null
          ? ar(lang, 'شوف خطواتك قبل ما اليوم يخلص.', 'Check your steps before the day ends.')
          : ar(lang, `آخر قراءة: ${steps} ${countUnit(lang, steps, 'steps')}.`, `Last reading: ${steps} ${countUnit(lang, steps, 'steps')}.`),
    },
    summary: {
      title: ar(lang, 'ملخص اليوم', 'Today so far'),
      body:
        steps === null && water === null
          ? ar(lang, 'افتح التطبيق تشوف يومك.', 'Open the app to see your day.')
          : ar(
              lang,
              [steps === null ? null : `${steps} ${countUnit(lang, steps, 'steps')}`, water === null ? null : `${water} مل مية`].filter(Boolean).join(' · '),
              [steps === null ? null : `${steps} ${countUnit(lang, steps, 'steps')}`, water === null ? null : `${water} ml water`].filter(Boolean).join(' · '),
            ),
    },
  };
}

/* Water is not among them: its times are dated one-offs, not a repeating hour. */
type Planned = { identifier: string; kind: Exclude<NotifyKind, 'water'>; hour: number; minute: number; weekday?: number };

/**
 * When the repeating reminders fire.
 *
 * Water is not here: its times are per person and per day (water-reminders.ts), so
 * they are scheduled as dated one-offs by reschedule() instead of a fixed hour.
 * The workout reminder is on the weekday the plan actually trains, and the two that
 * quote a number run after the day has numbers to quote.
 */
export function planSchedule(settings: NotifySettings, trainingDays: number[]): Planned[] {
  const out: Planned[] = [];
  if (settings.workout) {
    for (const weekday of trainingDays) out.push({ identifier: `${TAG}:workout-${weekday}`, kind: 'workout', hour: 17, minute: 0, weekday });
  }
  if (settings.steps) out.push({ identifier: `${TAG}:steps`, kind: 'steps', hour: 20, minute: 30 });
  if (settings.summary) out.push({ identifier: `${TAG}:summary`, kind: 'summary', hour: 21, minute: 30 });
  return out;
}

export type ScheduleResult = { ok: boolean; scheduled: number; permission: PermissionState };

/** How many days of water reminders are kept on the phone at once. */
export const WATER_DAYS_AHEAD = 7;

/**
 * The hours reminders may fire in, for this person.
 *
 * 08:00–22:00 until the phone says otherwise; when Health Connect has last night's
 * sleep, it is an hour after he woke to an hour before he went to bed. Read once by
 * refreshWaterSchedule() and used by every plan built after it.
 */
let waterWindow: DayWindow = { ...WATER_REMINDER_WINDOW, source: 'default' };

/** The window the day's times were built in, so the screen can show it. */
export const waterWindowNow = (): DayWindow => waterWindow;

/**
 * Today's water plan for the person this app is running on.
 *
 * The need is the engine's own number (37.5 ml/kg + 750 ml per training hour), the
 * glass is the app's own cup, and the reminders are what is left of that need
 * spread over the rest of the day — so the times follow the person and the hour,
 * not a fixed 11:00/15:00/19:00. A training day asks for more water, so it gets
 * more reminders; a rest day asks for less.
 */
export function waterPlanNow(now: Date = new Date()): WaterPlan {
  const profile = getProfile();
  const trainingDays = profile.trainingDays?.length ? profile.trainingDays : [];
  return planWaterReminders({
    now,
    window: waterWindow,
    cupMl: waterCupMl,
    drunkMl: waterMlTotal(getWaterLog()),
    days: WATER_DAYS_AHEAD,
    texts: waterReminderBodies.length,
    targetForDay: (day) => waterTargetMl(profile, trainingMinutesToday(trainingDays.includes(day.getDay()))),
  });
}

/** Today alone, for the panel in حسابي: how much is left and when the nudges are. */
export const todayWaterPlan = (now: Date = new Date()): WaterDayState => waterPlanNow(now).today;

/** The day's times as HH:MM, for the same panel. */
export const waterPlanClock = clockLabel;

/** Every this many days without a weight, the app asks once. */
export const WEIGHT_REMINDER_DAYS = 14;

const dayStampOf = (d: Date) => `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`;

/**
 * When to ask about his weight, from the weight log the screens already read.
 *
 * The rule is the one محمد gave: 14 days exactly, nothing said while a weight is on
 * record inside those 14 days, nothing at all when he has no weight goal, and nothing
 * before he has ever weighed himself (there is no "last time" to ask about). A log
 * that is already overdue is asked tomorrow evening, once, rather than in the past.
 */
export function weightReminderAt(now: Date = new Date()): Date | null {
  const profile = getProfile();
  if (profile.goalWeightKg === null || profile.goalWeightKg === undefined) return null;
  const log = getWeightHistory();
  const days = Object.keys(log).sort();
  if (!days.length) return null;
  const last = days[days.length - 1];
  const parts = last.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;
  const due = new Date(parts[0], parts[1] - 1, parts[2]);
  due.setDate(due.getDate() + WEIGHT_REMINDER_DAYS);
  due.setHours(20, 0, 0, 0);
  const earliest = new Date(now.getTime() + 60 * 60 * 1000);
  if (due.getTime() <= earliest.getTime()) {
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(20, 0, 0, 0);
    return tomorrow;
  }
  return due;
}

/** The day the weight reminder is due, as YYYY-MM-DD, or null when none is owed. */
export const weightReminderDay = (now: Date = new Date()): string | null => {
  const at = weightReminderAt(now);
  return at ? dayStampOf(at) : null;
};

/** Rewrite the phone's schedule from the switches. Safe to call as often as we like. */
export async function reschedule(settings: NotifySettings, opts: { ask?: boolean } = {}): Promise<ScheduleResult> {
  const n = loadNotify();
  if (!n) return { ok: false, scheduled: 0, permission: 'unsupported' };
  let permission = await permissionState();
  const wants = notifyKinds.some((k) => settings[k]);
  if (wants && permission !== 'granted' && opts.ask) permission = await askPermission();
  if (permission !== 'granted') {
    if (wants) return { ok: false, scheduled: 0, permission };
    return { ok: true, scheduled: 0, permission };
  }
  try {
    await n.setNotificationChannelAsync('default', {
      name: 'Bulker',
      importance: 4,
      vibrationPattern: [0, 200, 120, 200],
      lightColor: '#E06D1F',
    });
  } catch {
    // older Android: no channels
  }
  try {
    const all = await n.getAllScheduledNotificationsAsync();
    for (const item of all ?? []) {
      const ours = item?.content?.data?.tag === TAG || String(item?.identifier ?? '').startsWith(`${TAG}:`);
      if (ours) await n.cancelScheduledNotificationAsync(item.identifier);
    }
  } catch {
    // nothing scheduled, or the platform refused; the reschedule below still runs
  }
  const profile = getProfile();
  const days = profile.trainingDays?.length ? profile.trainingDays : [];
  const planned = planSchedule(settings, days);
  /* The water reminders are dated one-offs, not a repeating hour: today's are built
     from what is left of the need, and a day that is already complete gets none. */
  const water = settings.water ? waterPlanNow() : null;
  const waterTimes = water?.reminders ?? [];
  /* A repeating reminder cannot read today's number when it fires, so it carries
     no figure: a number frozen at the moment the switch was flipped would be
     repeated every night long after it stopped being true. */
  const text = bodies(null);
  const lang = getLang();
  let scheduled = 0;
  for (const item of planned) {
    const content = text[item.kind];
    try {
      await n.scheduleNotificationAsync({
        identifier: item.identifier,
        content: { title: content.title, body: content.body, data: { tag: TAG, kind: item.kind } },
        trigger:
          item.weekday === undefined
            ? { type: 'daily', hour: item.hour, minute: item.minute }
            : { type: 'weekly', weekday: item.weekday + 1, hour: item.hour, minute: item.minute },
      });
      scheduled += 1;
    } catch {
      // one refused reminder must not take the other three with it
    }
  }
  /* One dated notification per glass left in the need, on the hour the plan gave it.
     Dated, not repeating, because reaching the goal has to be able to take the rest
     of today's reminders away. */
  for (const item of waterTimes) {
    const body = waterReminderBodies[item.textIndex % waterReminderBodies.length][lang];
    const hhmm = `${`${item.at.getHours()}`.padStart(2, '0')}${`${item.at.getMinutes()}`.padStart(2, '0')}`;
    try {
      await n.scheduleNotificationAsync({
        identifier: `${TAG}:water-${item.day}-${hhmm}`,
        content: { title: waterReminderTitle[lang], body, data: { tag: TAG, kind: 'water', day: item.day } },
        trigger: { type: 'date', date: item.at },
      });
      scheduled += 1;
    } catch {
      // a refused water reminder must not take the others with it
    }
  }
  /* One question, dated 14 days after the last weight on record. Dated rather than
     repeating: logging a weight has to move it, and a repeating reminder would ask
     again the next day. */
  let weightDue = false;
  if (settings.weight) {
    const at = weightReminderAt();
    if (at) {
      weightDue = true;
      const body = weightReminderBodies[weightReminderBodies.length - 1][lang];
      try {
        await n.scheduleNotificationAsync({
          identifier: `${TAG}:weight-${dayStampOf(at)}`,
          content: { title: weightReminderTitle[lang], body, data: { tag: TAG, kind: 'weight', day: dayStampOf(at) } },
          trigger: { type: 'date', date: at },
        });
        scheduled += 1;
      } catch {
        // a refused weight reminder is not worth losing the others over
      }
    }
  }
  return { ok: scheduled === planned.length + waterTimes.length + (weightDue ? 1 : 0), scheduled, permission };
}

/**
 * The plan is rebuilt whenever the day's water moves.
 *
 * This is what makes the goal stop the reminders: the log reaching the target means
 * today's plan comes back empty, so reschedule() cancels today's remaining nudges and
 * keeps the days after today. Undoing a glass below the target brings them back.
 */
async function refreshWaterSchedule(): Promise<void> {
  const settings = await loadNotifySettings();
  if (!settings.water) return;
  /* His own day first: a phone that recorded the night moves the window, and a plan
     built on the old window would put a reminder at 07:00 for someone still asleep. */
  try {
    waterWindow = windowFromSleep(await readLastSleep());
  } catch {
    waterWindow = { ...WATER_REMINDER_WINDOW, source: 'default' };
  }
  await reschedule(settings);
}

let watching = false;

/**
 * Start watching, once per process.
 *
 * The switch is what the phone's schedule follows, and the log is what the water
 * schedule follows, so both are wired here instead of on one screen: a glass logged
 * from Home or from سجل المياه has to move the reminders without حسابي being open.
 */
export function watchWaterReminders(): void {
  if (watching) return;
  watching = true;
  subscribeWater(() => {
    void refreshWaterSchedule();
  });
}

/* A phone that was closed for a while still has the days ahead scheduled; this
   rebuilds them on the day the app opens, and starts the watch. */
watchWaterReminders();
void refreshWaterSchedule();

/** Flip one switch: save it, then make the phone match. */
export async function setNotifySetting(kind: NotifyKind, on: boolean): Promise<ScheduleResult & { settings: NotifySettings }> {
  const current = await loadNotifySettings();
  const next = { ...current, [kind]: on };
  await saveNotifySettings(next);
  const result = await reschedule(next, { ask: on });
  /* Nothing was scheduled, so the switch must not stay on: it would claim a
     reminder that will never fire. Put the saved setting back where it was. */
  if (on && !result.ok) {
    await saveNotifySettings(current);
    return { ...result, settings: current };
  }
  return { ...result, settings: next };
}

/** Ask for the permission without turning anything on, so the panel can report it. */
export async function requestNotifyPermission(): Promise<PermissionState> {
  return askPermission();
}
