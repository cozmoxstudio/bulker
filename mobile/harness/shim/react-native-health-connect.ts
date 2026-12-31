/**
 * Web shim for react-native-health-connect, used only by the click-through harness.
 *
 * The package is a native module; in a browser there is no Health Connect. By
 * default `initialize()` reports false and every read comes back empty, which is
 * the same path a phone without the module takes.
 *
 * For chart and summary tests the harness can put a dataset on
 * `globalThis.__BULKER_HEALTH__` before the app mounts:
 *
 *   {
 *     days: { '2026-12-22': 5120, ... },   // per-day step totals
 *     hours: [0, 120, 780, ...],           // the twelve two-hour buckets
 *     sleep: { '2026-12-22': 7.4, ... },   // hours asleep per day
 *     weights: { '2026-12-22': 64.6, ... },// one weigh-in per day
 *     history: true,                       // the ReadHealthDataHistory permission
 *     summary: { sleepHours: 7.4, heartBpm: 68, heartSamples: 42,
 *                weightKg: 64.5, workouts: { sessions: 3, minutes: 145 },
 *                waterMl: 1200, kcalBurned: 2340, kcalEaten: 1980 },
 *   }
 *
 * `days` answers per-day and multi-day step reads, `hours` the twelve two-hour
 * buckets, `sleep` and `weights` their record types, and `summary` the rest.
 * Nothing in the app reads this global; only this shim does, and it is not part
 * of a build.
 */

type Summary = {
  sleepHours?: number;
  heartBpm?: number;
  heartSamples?: number;
  weightKg?: number;
  workouts?: { sessions: number; minutes: number };
  waterMl?: number;
  kcalBurned?: number;
  kcalEaten?: number;
};

type Dataset = {
  days?: Record<string, number>;
  hours?: number[];
  sleep?: Record<string, number>;
  weights?: Record<string, number>;
  history?: boolean;
  summary?: Summary;
};

const dataset = (): Dataset | null => (globalThis as unknown as { __BULKER_HEALTH__?: Dataset }).__BULKER_HEALTH__ ?? null;

const ymd = (d: Date) => {
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
};

const ALL = [
  'Steps',
  'Hydration',
  'TotalCaloriesBurned',
  'Nutrition',
  'Weight',
  'SleepSession',
  'HeartRate',
  'ExerciseSession',
];

const permissions = () => {
  const data = dataset();
  if (!data) return [];
  const list: { accessType: string; recordType: string }[] = ALL.map((recordType) => ({ accessType: 'read', recordType }));
  /* a year needs history access, and the harness can leave it out to show the gate */
  if (data.history !== false) list.push({ accessType: 'read', recordType: 'ReadHealthDataHistory' });
  return list;
};

/** Every day key in the dataset that falls inside the window, oldest first. */
const daysIn = (map: Record<string, number> | undefined, start: Date, end: Date): string[] => {
  if (!map) return [];
  const from = ymd(start);
  const to = ymd(end);
  return Object.keys(map)
    .filter((k) => k >= from && k <= to)
    .sort();
};

const at = (key: string, hour: number) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, hour, 0, 0, 0);
};

export default {
  initialize: async () => dataset() !== null,
  requestPermission: async () => permissions(),
  getGrantedPermissions: async () => permissions(),
  readRecords: async (_type: string, options: { timeRangeFilter: { startTime: string; endTime: string } }) => {
    const data = dataset();
    if (!data) return { records: [] };
    const start = new Date(options.timeRangeFilter.startTime);
    const end = new Date(options.timeRangeFilter.endTime);
    const s = data.summary;

    if (_type !== 'Steps') {
      if (_type === 'SleepSession' && data.sleep) {
        return {
          records: daysIn(data.sleep, start, end).map((key) => {
            const begin = at(key, 23);
            const hours = data.sleep?.[key] ?? 0;
            return { startTime: begin.toISOString(), endTime: new Date(begin.getTime() + hours * 3600000).toISOString() };
          }),
        };
      }
      if (_type === 'Weight' && data.weights) {
        return {
          records: daysIn(data.weights, start, end).map((key) => ({
            time: at(key, 9).toISOString(),
            startTime: at(key, 9).toISOString(),
            endTime: at(key, 9).toISOString(),
            weight: { inGrams: (data.weights?.[key] ?? 0) * 1000 },
          })),
        };
      }
      if (!s) return { records: [] };
      switch (_type) {
        case 'SleepSession':
          if (typeof s.sleepHours !== 'number') return { records: [] };
          return {
            records: [
              {
                startTime: new Date(end.getTime() - s.sleepHours * 3600000).toISOString(),
                endTime: end.toISOString(),
              },
            ],
          };
        case 'HeartRate':
          if (typeof s.heartBpm !== 'number') return { records: [] };
          return {
            records: [
              {
                startTime: start.toISOString(),
                endTime: end.toISOString(),
                samples: Array.from({ length: Math.max(1, s.heartSamples ?? 1) }, () => ({ beatsPerMinute: s.heartBpm })),
              },
            ],
          };
        case 'Weight':
          if (typeof s.weightKg !== 'number') return { records: [] };
          return {
            records: [
              { time: end.toISOString(), startTime: end.toISOString(), endTime: end.toISOString(), weight: { inGrams: s.weightKg * 1000 } },
            ],
          };
        case 'ExerciseSession': {
          if (!s.workouts) return { records: [] };
          /* `minutes` is the week's total, so it is split across the sessions */
          const each = s.workouts.minutes / Math.max(1, s.workouts.sessions);
          return {
            records: Array.from({ length: s.workouts.sessions }, (_, i) => {
              const finished = end.getTime() - i * 24 * 3600000;
              return {
                startTime: new Date(finished - each * 60000).toISOString(),
                endTime: new Date(finished).toISOString(),
              };
            }),
          };
        }
        case 'Hydration':
          if (typeof s.waterMl !== 'number') return { records: [] };
          return { records: [{ startTime: start.toISOString(), endTime: end.toISOString(), volume: { unit: 'milliliters', value: s.waterMl } }] };
        case 'TotalCaloriesBurned':
          if (typeof s.kcalBurned !== 'number') return { records: [] };
          return { records: [{ startTime: start.toISOString(), endTime: end.toISOString(), energy: { inKilocalories: s.kcalBurned } }] };
        case 'Nutrition':
          if (typeof s.kcalEaten !== 'number') return { records: [] };
          return { records: [{ startTime: start.toISOString(), endTime: end.toISOString(), energy: { inKilocalories: s.kcalEaten } }] };
        default:
          return { records: [] };
      }
    }

    // The hourly read runs from midnight to now; the day read ends at 23:59:59.999.
    const fullDay = end.getHours() === 23 && end.getMinutes() === 59;
    const sameDay = ymd(start) === ymd(end);
    if (sameDay && !fullDay && data.hours && data.hours.length === 12) {
      /*
       * A partial read of today and the day's own total have to agree: they are the
       * same steps. The buckets keep their shape but are scaled onto `days[today]`,
       * so «يوم» and «أسبوع» cannot print two numbers for one day.
       */
      const target = data.days?.[ymd(start)];
      let counts = data.hours.slice();
      if (typeof target === 'number' && target > 0) {
        const sum = counts.reduce((a, b) => a + b, 0);
        if (sum !== target) {
          counts = sum === 0 ? counts.map(() => 0) : counts.map((c) => Math.round((c / sum) * target));
          const drift = target - counts.reduce((a, b) => a + b, 0);
          const biggest = counts.indexOf(Math.max(...counts));
          counts[biggest] += drift;
        }
      }
      const records = counts
        .map((count, i) => ({
          count,
          startTime: new Date(start.getFullYear(), start.getMonth(), start.getDate(), i * 2).toISOString(),
          endTime: new Date(start.getFullYear(), start.getMonth(), start.getDate(), i * 2 + 2).toISOString(),
        }))
        .filter((r) => r.count > 0);
      return { records };
    }

    /* one record per day inside the window: a single-day read gets one record, a
       month gets one per measured day, and the app groups them itself */
    const keys = daysIn(data.days, start, end);
    return {
      records: keys.map((key) => ({
        count: data.days?.[key] ?? 0,
        startTime: at(key, 0).toISOString(),
        endTime: at(key, 23).toISOString(),
      })),
    };
  },
};
