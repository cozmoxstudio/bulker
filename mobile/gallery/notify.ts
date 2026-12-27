/**
 * The phone's own notifications, with no server behind them.
 *
 * Four reminders, each one a switch in حسابي: water through the day, a nudge on
 * the days the plan trains, a look at the step count before the day ends, and a
 * short summary at night. Everything is scheduled on the device with
 * expo-notifications; nothing is pushed from anywhere.
 *
 * The module is required lazily and inside a try, like Health Connect: a build that
 * does not carry it (Expo Go, an older APK, the browser harness) reports
 * "unsupported" and the switches say so instead of pretending a reminder exists.
 *
 * A reminder never invents a number. The summary and the step nudge are built from
 * the last reading the app saved on this device (`bulker.health.last.v1`), and when
 * there is none they say something true without figures.
 */
import { getProfile } from './store';
import { getLang } from './lang';

export type NotifyKind = 'water' | 'workout' | 'steps' | 'summary';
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
export const defaultNotifySettings: NotifySettings = { water: false, workout: false, steps: false, summary: false };

export const notifyKinds: NotifyKind[] = ['water', 'workout', 'steps', 'summary'];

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

/** The four bodies, built from what the app actually knows. */
function bodies(reading: LastReading | null) {
  const lang = getLang();
  const today = ymd(new Date());
  const fresh = reading && reading.day === today ? reading : null;
  const steps = fresh?.steps ?? null;
  const water = fresh?.waterMl ?? null;
  return {
    water: {
      title: ar(lang, 'مية', 'Water'),
      body: ar(lang, 'كوب مية، وسجّله في التطبيق.', 'A glass of water, and log it in the app.'),
    },
    workout: {
      title: ar(lang, 'يوم تمرين', 'Training day'),
      body: ar(lang, 'النهارده يوم تمرين في خطتك.', 'Today is a training day in your plan.'),
    },
    steps: {
      title: ar(lang, 'الخطوات', 'Steps'),
      body:
        steps === null
          ? ar(lang, 'شوف خطواتك قبل ما اليوم يخلص.', 'Check your steps before the day ends.')
          : ar(lang, `آخر قراءة: ${steps} خطوة.`, `Last reading: ${steps} steps.`),
    },
    summary: {
      title: ar(lang, 'ملخص اليوم', 'Today so far'),
      body:
        steps === null && water === null
          ? ar(lang, 'افتح التطبيق تشوف يومك.', 'Open the app to see your day.')
          : ar(
              lang,
              [steps === null ? null : `${steps} خطوة`, water === null ? null : `${water} مل مية`].filter(Boolean).join(' · '),
              [steps === null ? null : `${steps} steps`, water === null ? null : `${water} ml water`].filter(Boolean).join(' · '),
            ),
    },
  };
}

type Planned = { identifier: string; kind: NotifyKind; hour: number; minute: number; weekday?: number };

/**
 * When each reminder fires.
 *
 * Water sits in the middle of the day rather than the edges, the workout reminder
 * is on the weekday the plan actually trains, and the two that quote a number run
 * after the day has numbers to quote.
 */
export function planSchedule(settings: NotifySettings, trainingDays: number[]): Planned[] {
  const out: Planned[] = [];
  if (settings.water) {
    for (const hour of [11, 15, 19]) out.push({ identifier: `${TAG}:water-${hour}`, kind: 'water', hour, minute: 0 });
  }
  if (settings.workout) {
    for (const weekday of trainingDays) out.push({ identifier: `${TAG}:workout-${weekday}`, kind: 'workout', hour: 17, minute: 0, weekday });
  }
  if (settings.steps) out.push({ identifier: `${TAG}:steps`, kind: 'steps', hour: 20, minute: 30 });
  if (settings.summary) out.push({ identifier: `${TAG}:summary`, kind: 'summary', hour: 21, minute: 30 });
  return out;
}

export type ScheduleResult = { ok: boolean; scheduled: number; permission: PermissionState };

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
  /* A repeating reminder cannot read today's number when it fires, so it carries
     no figure: a number frozen at the moment the switch was flipped would be
     repeated every night long after it stopped being true. */
  const text = bodies(null);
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
  return { ok: scheduled === planned.length, scheduled, permission };
}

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
