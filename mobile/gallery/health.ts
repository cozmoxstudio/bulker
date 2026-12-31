/**
 * Health Connect, behind a wall.
 *
 * The native module is required lazily and inside a try. A build that carries it
 * reads real steps; a build that does not (Expo Go, an older APK) gets `null` and
 * the screen says the phone is not connected. Nothing here invents a number: if
 * the permission is missing or the read fails, the caller gets null and draws an
 * empty state.
 *
 * Why the indirection at all: `react-native-health-connect` is a native module
 * with an Expo config plugin (manifest permissions, an activity alias, and
 * compileSdk 36 through expo-build-properties). Importing it directly would make
 * the JS bundle fail to resolve in any build that does not carry it.
 */

type StepsRecord = { count: number; startTime: string; endTime: string };

type HealthConnectModule = {
  initialize: () => Promise<boolean>;
  requestPermission: (perms: { accessType: 'read'; recordType: string }[]) => Promise<{ accessType: string; recordType: string }[]>;
  getGrantedPermissions: () => Promise<{ accessType: string; recordType: string }[]>;
  readRecords: (
    type: string,
    options: {
      timeRangeFilter: { operator: 'between'; startTime: string; endTime: string };
      /** Health Connect hands back at most one page; the token asks for the next. */
      pageToken?: string;
    },
  ) => Promise<{ records: any[]; pageToken?: string }>;
};

function loadModule(): HealthConnectModule | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires, global-require
    const mod = require('react-native-health-connect');
    const hc = mod?.default ?? mod;
    if (hc?.initialize && hc?.readRecords) return hc as HealthConnectModule;
  } catch {
    // this build does not carry the native module
  }
  return null;
}

export type HealthStatus = 'unsupported' | 'needs-permission' | 'granted' | 'error';

/**
 * Every record type this app reads.
 *
 * One sheet asks for all of them, because a permission sheet that appears three
 * times reads like a phone asking the same question again. A type the person does
 * not grant is not an error: the screen that would have used it stays empty.
 */
export const HEALTH_TYPES = [
  'Steps',
  'Hydration',
  'TotalCaloriesBurned',
  'ActiveCaloriesBurned',
  'Nutrition',
  'Weight',
  'SleepSession',
  'HeartRate',
  'ExerciseSession',
] as const;

export type HealthType = (typeof HEALTH_TYPES)[number];

const PERMISSIONS = HEALTH_TYPES.map((recordType) => ({ accessType: 'read' as const, recordType }));

const STEPS = { accessType: 'read', recordType: 'Steps' } as const;

/**
 * Ask for every type, and if the phone rejects the batch, ask one at a time.
 *
 * Health Connect throws for a record type its version does not know - and it takes
 * the whole request with it, which is how a phone ended up granting Steps alone and
 * the app calling itself connected. Asking type by type costs one more sheet only
 * on the phones that need it, and a type that cannot be granted no longer decides
 * the fate of the seven that can.
 */
async function requestEach(hc: HealthConnectModule): Promise<{ accessType: string; recordType: string }[]> {
  try {
    const all = await hc.requestPermission(PERMISSIONS);
    if (Array.isArray(all) && all.length) return all;
  } catch {
    // fall through: this phone cannot take them in one sheet
  }
  const granted: { accessType: string; recordType: string }[] = [];
  for (const perm of PERMISSIONS) {
    try {
      const one = await hc.requestPermission([perm]);
      if (Array.isArray(one)) granted.push(...one);
    } catch {
      // this record type is not supported on this phone; the rest still are
    }
  }
  return granted;
}

/** Where the phone stands, without asking for anything. */
export async function healthStatus(): Promise<HealthStatus> {
  const hc = loadModule();
  if (!hc) return 'unsupported';
  try {
    const ok = await hc.initialize();
    if (!ok) return 'unsupported';
    const granted = await hc.getGrantedPermissions();
    const have = HEALTH_TYPES.filter((type) => granted.some((p) => p.recordType === type && p.accessType === 'read'));
    /* Steps is what this screen is made of: with it the screen opens, and every
       other type it lacks is named on the screen itself rather than turning the
       whole thing into a permission wall for data the screen does not need. */
    return have.includes('Steps') ? 'granted' : 'needs-permission';
  } catch {
    return 'error';
  }
}

/** The types this phone has not allowed yet, so the screen can name them. */
export async function missingHealthTypes(): Promise<HealthType[]> {
  const granted = await grantedHealthTypes();
  return HEALTH_TYPES.filter((t) => !granted.includes(t));
}

/** The permission sheet. Only ever called from a tap. */
export async function askForSteps(): Promise<HealthStatus> {
  const hc = loadModule();
  if (!hc) return 'unsupported';
  try {
    await hc.initialize();
    const result = await requestEach(hc);
    const have = HEALTH_TYPES.filter((type) => result.some((p) => p.recordType === type));
    /* same rule as healthStatus: Steps opens the screen, the rest is reported by
       missingHealthTypes() and shown on it */
    return have.includes('Steps') ? 'granted' : 'needs-permission';
  } catch {
    return 'error';
  }
}


/**
 * One number from many overlapping records.
 *
 * Health Connect holds a record per app, and the phone's own pedometer, Google Fit
 * and any watch all write the same walk. Summing them counts that walk three times,
 * which is where a number that does not match Google's own comes from. This splits
 * every record across 15-minute buckets, keeps the largest count any single record
 * claims for each bucket, and adds the buckets: overlap is counted once, and a
 * record is never thrown away just because another app also saw it.
 */
export type StepsReading = { raw: number; deduped: number; records: number };

const BUCKET_MS = 15 * 60 * 1000;

export function dedupeSteps(
  records: { startTime: string; endTime: string; count?: number }[],
): StepsReading {
  const raw = records.reduce((sum, r) => sum + (Number.isFinite(r.count as number) ? (r.count as number) : 0), 0);
  const perBucket = new Map<number, number>();
  for (const r of records) {
    const count = Number.isFinite(r.count as number) ? (r.count as number) : 0;
    if (count <= 0) continue;
    const start = new Date(r.startTime).getTime();
    const end = new Date(r.endTime).getTime();
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) continue;
    const span = end - start;
    const first = Math.floor(start / BUCKET_MS);
    const last = Math.floor((end - 1) / BUCKET_MS);
    for (let b = first; b <= last; b += 1) {
      const from = Math.max(start, b * BUCKET_MS);
      const to = Math.min(end, (b + 1) * BUCKET_MS);
      const share = (count * (to - from)) / span;
      const seen = perBucket.get(b) ?? 0;
      if (share > seen) perBucket.set(b, share);
    }
  }
  let deduped = 0;
  perBucket.forEach((v) => {
    deduped += v;
  });
  return { raw, deduped: Math.round(deduped), records: records.length };
}


/**
 * The last `days` daily totals, oldest first, with `null` for a day the phone has
 * no records for. Each day is merged the same way today's number is, so a day
 * cannot read one thing on Home and another on the steps screen.
 *
 * A day the phone could not read is `null`, never 0: a chart cannot draw the
 * difference between "nothing recorded" and "walked nothing", and a number on a
 * screen that says 0 when it means "unknown" is the lie this file exists to stop.
 */
export async function readStepsWeek(days: number): Promise<(number | null)[]> {
  const hc = loadModule();
  if (!hc) return [];
  try {
    const out: (number | null)[] = [];
    for (let i = days - 1; i >= 0; i -= 1) {
      const start = new Date();
      start.setDate(start.getDate() - i);
      start.setHours(0, 0, 0, 0);
      const end = new Date(start);
      end.setHours(23, 59, 59, 999);
      const records = await readPages(hc, 'Steps', {
        timeRangeFilter: { operator: 'between', startTime: start.toISOString(), endTime: end.toISOString() },
      });
      if (!Array.isArray(records) || records.length === 0) {
        out.push(null);
      } else {
        /* Every screen reads this function: Home's card, the week chart, the
           steps screen. Summing raw records here made Home show a bigger number
           for the same day than the steps screen did, because the pedometer, Fit
           and any watch all write the same walk. One merge, one number. */
        out.push(dedupeSteps(records).deduped);
      }
    }
    return out;
  } catch {
    return [];
  }
}

/**
 * Today, twice: the sum of every record, and the same records merged by overlap.
 *
 * Both are shown side by side. They should agree on a phone with one source and
 * differ where several apps write the same walk; whichever is right, the app does
 * not silently pick one and call it the truth.
 */
export async function readTodayStepsBoth(): Promise<StepsReading | null> {
  const hc = loadModule();
  if (!hc) return null;
  try {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const records = await readPages(hc, 'Steps', {
      timeRangeFilter: { operator: 'between', startTime: start.toISOString(), endTime: new Date().toISOString() },
    });
    if (!Array.isArray(records)) return null;
    return dedupeSteps(records);
  } catch {
    return null;
  }
}

/**
 * Today's steps in twelve two-hour buckets, 06:00 → 06:00 next day.
 *
 * `null` when there is no module or the read fails; a bucket with no record is 0,
 * because inside a day the absence of a record for a two-hour window does mean no
 * steps were counted then. The bucket index is the hour the record starts in.
 */
export async function readTodayBuckets(): Promise<number[] | null> {
  const hc = loadModule();
  if (!hc) return null;
  try {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const records = await readPages(hc, 'Steps', {
      timeRangeFilter: { operator: 'between', startTime: start.toISOString(), endTime: new Date().toISOString() },
    });
    if (!Array.isArray(records)) return null;
    const out = new Array(12).fill(0);
    for (const r of records) {
      const at = new Date(r.startTime);
      const hour = at.getHours();
      const bucket = Math.floor(hour / 2);
      if (bucket >= 0 && bucket < 12) out[bucket] += Number.isFinite(r.count) ? r.count : 0;
    }
    return out;
  } catch {
    return null;
  }
}

/**
 * The types this phone has actually allowed.
 *
 * Health Connect grants per type, so this is the honest list to read from: asking
 * for Hydration when only Steps was allowed throws, and the summary would then be
 * empty for the wrong reason.
 */
export async function grantedHealthTypes(): Promise<HealthType[]> {
  const hc = loadModule();
  if (!hc) return [];
  try {
    const granted = await hc.getGrantedPermissions();
    return HEALTH_TYPES.filter((type) => granted.some((p) => p.recordType === type && p.accessType === 'read'));
  } catch {
    return [];
  }
}

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

const daysAgo = (days: number) => {
  const d = startOfToday();
  d.setDate(d.getDate() - days);
  return d;
};

/** One read can come back truncated: Health Connect returns a page and a token for the rest. */
const MAX_PAGES = 50;

/**
 * Every record for one type, page by page.
 *
 * Health Connect answers with one page and a `pageToken` when there is more. Reading
 * the first page and stopping is why a long day of steps, a month of weigh-ins or a
 * night of heart-rate samples came back short: the numbers were real, they were just
 * the first thousand records of a longer list.
 */
async function readPages(
  hc: HealthConnectModule,
  type: HealthType,
  options: { timeRangeFilter: { operator: 'between'; startTime: string; endTime: string } },
): Promise<any[]> {
  const out: any[] = [];
  let token: string | undefined;
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const result = await hc.readRecords(type, token ? { ...options, pageToken: token } : options);
    const records = Array.isArray(result?.records) ? result.records : [];
    out.push(...records);
    token = result?.pageToken;
    if (!token || records.length === 0) break;
  }
  return out;
}

/** Raw records for one type, or null when the read could not happen. */
async function readRaw(type: HealthType, start: Date, end: Date = new Date()): Promise<any[] | null> {
  const hc = loadModule();
  if (!hc) return null;
  try {
    return await readPages(hc, type, {
      timeRangeFilter: { operator: 'between', startTime: start.toISOString(), endTime: end.toISOString() },
    });
  } catch {
    return null;
  }
}

/**
 * Millilitres out of a Health Connect volume.
 *
 * A volume record carries every unit of the same amount at once
 * (`inMilliliters`, `inLiters`, `inFluidOuncesUS`, `inCups`), not one value with a
 * unit name. Reading `volume.value` off that shape gave NaN, which this returned as
 * 0 - so today's water was always zero however much was logged. Millilitres first,
 * then the other units, and a `{unit, value}` shape last for anything that sends one.
 */
function millilitres(volume: any): number {
  if (!volume || typeof volume !== 'object') return 0;
  const ml = Number(volume.inMilliliters);
  if (Number.isFinite(ml)) return ml;
  const liters = Number(volume.inLiters);
  if (Number.isFinite(liters)) return liters * 1000;
  const ounces = Number(volume.inFluidOuncesUS ?? volume.inFluidOunces);
  if (Number.isFinite(ounces)) return ounces * 29.5735;
  const cups = Number(volume.inCups);
  if (Number.isFinite(cups)) return cups * 240;
  const value = Number(volume.value);
  if (!Number.isFinite(value)) return 0;
  switch (volume.unit) {
    case 'liters':
      return value * 1000;
    case 'fluidOunces':
      return value * 29.5735;
    case 'cups':
      return value * 240;
    default:
      return value;
  }
}

/** Kilocalories out of an energy object, whichever key the record used. */
function kilocalories(energy: { inKilocalories?: number; inCalories?: number } | undefined): number {
  const kcal = Number(energy?.inKilocalories);
  if (Number.isFinite(kcal)) return kcal;
  const cal = Number(energy?.inCalories);
  return Number.isFinite(cal) ? cal / 1000 : 0;
}

export type HealthSummary = {
  /** Last night's sleep, in hours: every session that overlaps the night, merged. */
  sleepHours: number | null;
  /** The median heart rate today, and how many samples it came from. */
  heartBpm: number | null;
  heartSamples: number;
  /** The most recent weight on record. */
  weightKg: number | null;
  /** Sessions and minutes over the last seven days. */
  workouts: { sessions: number; minutes: number } | null;
  /** Today's water, from one source, so two apps cannot count the same glass twice. */
  waterMl: number | null;
  /** Today's active calories (movement only). */
  kcalActive: number | null;
  /** Today's total calories, which include the body's resting burn. */
  kcalTotal: number | null;
  kcalEaten: number | null;
};

/**
 * Which app wrote a record.
 *
 * Health Connect holds every app's records side by side, so the same glass of water
 * or the same half hour of movement can be in here twice. Steps already merge by
 * overlap; for the totals that carry no overlap information (energy, volume) the
 * honest move is to read one source rather than add two.
 */
const originOf = (record: any): string => String(record?.metadata?.dataOrigin ?? 'unknown');

/** The records from the single app that wrote the most of them. */
function oneSource<T extends any>(records: T[]): T[] {
  const byOrigin = new Map<string, T[]>();
  for (const r of records) {
    const key = originOf(r);
    const list = byOrigin.get(key) ?? [];
    list.push(r);
    byOrigin.set(key, list);
  }
  let best: T[] = [];
  byOrigin.forEach((list) => {
    if (list.length > best.length) best = list;
  });
  return best;
}

/** The middle value, which one high reading cannot drag. */
function median(values: number[]): number | null {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Everything the app reads from the phone, in one pass.
 *
 * Each field is `null` when that type was not granted or has no records, which is
 * what lets a screen draw only the rows it can back up. Nothing here fills a gap
 * with a zero: no record is not the same as a measured zero.
 */
export async function readHealthSummary(): Promise<HealthSummary> {
  const empty: HealthSummary = {
    sleepHours: null,
    heartBpm: null,
    heartSamples: 0,
    weightKg: null,
    workouts: null,
    waterMl: null,
    kcalActive: null,
    kcalTotal: null,
    kcalEaten: null,
  };
  const granted = await grantedHealthTypes();
  if (!granted.length) return empty;
  const has = (t: HealthType) => granted.includes(t);

  const out: HealthSummary = { ...empty };

  if (has('SleepSession')) {
    /*
     * The night that just ended, as one number.
     *
     * A watch writes sleep in sessions - and sometimes one per stage. Taking the
     * latest session showed the last stage (or an afternoon nap) as "last night".
     * This takes every session that overlaps 18:00 yesterday -> 12:00 today,
     * merges the ones that overlap each other, and adds the rest.
     */
    const from = startOfToday();
    from.setDate(from.getDate() - 1);
    from.setHours(18, 0, 0, 0);
    const to = startOfToday();
    to.setHours(12, 0, 0, 0);
    const records = await readRaw('SleepSession', from, to);
    if (records && records.length) {
      const spans = records
        .map((r) => ({ start: new Date(r?.startTime).getTime(), end: new Date(r?.endTime).getTime() }))
        .filter((r) => Number.isFinite(r.start) && Number.isFinite(r.end) && r.end > r.start)
        .map((r) => ({ start: Math.max(r.start, from.getTime()), end: Math.min(r.end, to.getTime()) }))
        .filter((r) => r.end > r.start)
        .sort((a, b) => a.start - b.start);
      let total = 0;
      let cursor: { start: number; end: number } | null = null;
      for (const span of spans) {
        if (!cursor) {
          cursor = { ...span };
        } else if (span.start <= cursor.end) {
          cursor.end = Math.max(cursor.end, span.end);
        } else {
          total += cursor.end - cursor.start;
          cursor = { ...span };
        }
      }
      if (cursor) total += cursor.end - cursor.start;
      if (total > 0) out.sleepHours = total / 3600000;
    }
  }

  if (has('HeartRate')) {
    const records = await readRaw('HeartRate', startOfToday());
    if (records) {
      const samples: number[] = [];
      for (const r of records) {
        const list = Array.isArray(r?.samples) ? r.samples : [];
        for (const sample of list) {
          const bpm = Number(sample?.beatsPerMinute);
          if (Number.isFinite(bpm) && bpm > 0) samples.push(bpm);
        }
      }
      const mid = median(samples);
      if (mid !== null) {
        out.heartSamples = samples.length;
        out.heartBpm = Math.round(mid);
      }
    }
  }

  if (has('Weight')) {
    const records = await readRaw('Weight', daysAgo(90));
    if (records && records.length) {
      const latest = records
        .map((r) => ({ at: new Date(r?.time ?? r?.endTime ?? r?.startTime).getTime(), grams: Number(r?.weight?.inGrams) }))
        .filter((r) => Number.isFinite(r.at) && Number.isFinite(r.grams) && r.grams > 0)
        .sort((a, b) => b.at - a.at)[0];
      if (latest) out.weightKg = latest.grams / 1000;
    }
  }

  if (has('ExerciseSession')) {
    const records = await readRaw('ExerciseSession', daysAgo(7));
    if (records) {
      let minutes = 0;
      for (const r of records) {
        const start = new Date(r?.startTime).getTime();
        const end = new Date(r?.endTime).getTime();
        if (Number.isFinite(start) && Number.isFinite(end) && end > start) minutes += (end - start) / 60000;
      }
      out.workouts = { sessions: records.length, minutes: Math.round(minutes) };
    }
  }

  if (has('Hydration')) {
    const records = await readRaw('Hydration', startOfToday());
    if (records && records.length) {
      const source = oneSource(records);
      out.waterMl = Math.round(source.reduce((sum, r) => sum + millilitres(r?.volume), 0));
    }
  }

  /*
   * Calories burned, two numbers, never mixed.
   *
   * ActiveCaloriesBurned is the movement; TotalCaloriesBurned also carries the
   * body's resting burn, so on a quiet day it reads ~2,000 while the movement is
   * near zero. Reading the total and calling it "burned" is what made the number
   * look wrong next to Google's own. The active figure is the one shown; the total
   * is kept separately, for a label that says what it is.
   */
  const activeGranted = granted.includes('ActiveCaloriesBurned' as HealthType);
  if (activeGranted) {
    const records = await readRaw('ActiveCaloriesBurned' as HealthType, startOfToday());
    if (records && records.length) {
      const source = oneSource(records);
      out.kcalActive = Math.round(source.reduce((sum, r) => sum + kilocalories(r?.energy), 0));
    }
  }
  if (has('TotalCaloriesBurned')) {
    const records = await readRaw('TotalCaloriesBurned', startOfToday());
    if (records && records.length) {
      const source = oneSource(records);
      out.kcalTotal = Math.round(source.reduce((sum, r) => sum + kilocalories(r?.energy), 0));
    }
  }

  if (has('Nutrition')) {
    const records = await readRaw('Nutrition', startOfToday());
    if (records && records.length) {
      const source = oneSource(records);
      out.kcalEaten = Math.round(source.reduce((sum, r) => sum + kilocalories(r?.energy), 0));
    }
  }

  return out;
}

/* ---------------------------------------------------------------- progress */

/**
 * Reading further back than 30 days is its own permission.
 *
 * Health Connect keeps 30 days of history by default and asks the person before an
 * app may read anything older. Without it a year view would draw the 30 days it can
 * see and call the rest empty, so the year range asks for it and, when it is
 * refused, says so instead of drawing a chart it cannot fill.
 */
export type HistoryStatus = 'granted' | 'needs-permission' | 'unsupported';

const HISTORY_PERMISSION = { accessType: 'read', recordType: 'ReadHealthDataHistory' };

export async function historyStatus(): Promise<HistoryStatus> {
  const hc = loadModule();
  if (!hc) return 'unsupported';
  try {
    if (!(await hc.initialize())) return 'unsupported';
    const granted = await hc.getGrantedPermissions();
    const has = (granted ?? []).some((p: any) => String(p?.recordType) === 'ReadHealthDataHistory');
    return has ? 'granted' : 'needs-permission';
  } catch {
    return 'unsupported';
  }
}

/** The history sheet. Only ever called from a tap. */
export async function askForHistory(): Promise<HistoryStatus> {
  const hc = loadModule();
  if (!hc) return 'unsupported';
  try {
    await hc.initialize();
    await hc.requestPermission([HISTORY_PERMISSION as any]);
  } catch {
    return 'unsupported';
  }
  return historyStatus();
}

const ymd = (d: Date) => `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`;
const ym = (d: Date) => `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}`;

export type Group = 'day' | 'month';

const groupKey = (d: Date, group: Group) => (group === 'month' ? ym(d) : ymd(d));

/**
 * Steps for a whole window, grouped into days or months, in one read.
 *
 * Each group keeps the same overlap merge as the day screen, so a month's number is
 * the number its days add up to rather than three apps' records of one walk. A group
 * with no record at all is absent from the result: the caller turns that into a null
 * slot, and never into a zero.
 */
export async function readStepsGrouped(start: Date, end: Date, group: Group): Promise<Record<string, number> | null> {
  const hc = loadModule();
  if (!hc) return null;
  try {
    const records = await readPages(hc, 'Steps', {
      timeRangeFilter: { operator: 'between', startTime: start.toISOString(), endTime: end.toISOString() },
    });
    if (!Array.isArray(records)) return null;
    const byGroup = new Map<string, any[]>();
    for (const r of records) {
      const at = new Date(r?.startTime ?? r?.endTime ?? start);
      if (!Number.isFinite(at.getTime())) continue;
      const key = groupKey(at, group);
      const list = byGroup.get(key) ?? [];
      list.push(r);
      byGroup.set(key, list);
    }
    const out: Record<string, number> = {};
    byGroup.forEach((list, key) => {
      out[key] = dedupeSteps(list).deduped;
    });
    return out;
  } catch {
    return null;
  }
}

/**
 * Hours asleep inside a window, overlapping sessions merged.
 *
 * A watch writes a night in sessions - and sometimes one per stage - so adding the
 * sessions counts one night twice. This keeps the union of the intervals instead.
 */
function hoursIn(records: any[], from: number, to: number): number {
  const spans = records
    .map((r) => [Date.parse(r?.startTime), Date.parse(r?.endTime)] as [number, number])
    .filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b) && b > a)
    .sort((x, y) => x[0] - y[0]);
  let total = 0;
  let curStart = NaN;
  let curEnd = NaN;
  for (const [a0, b0] of spans) {
    const a = Math.max(a0, from);
    const b = Math.min(b0, to);
    if (!(b > a)) continue;
    if (Number.isNaN(curStart)) {
      curStart = a;
      curEnd = b;
    } else if (a <= curEnd) {
      curEnd = Math.max(curEnd, b);
    } else {
      total += curEnd - curStart;
      curStart = a;
      curEnd = b;
    }
  }
  if (!Number.isNaN(curStart)) total += curEnd - curStart;
  return total / 3600000;
}

/** Sleep hours per day or month. A group with no session is absent, not zero. */
export async function readSleepGrouped(start: Date, end: Date, group: Group): Promise<Record<string, number> | null> {
  const hc = loadModule();
  if (!hc) return null;
  try {
    const records = await readPages(hc, 'SleepSession', {
      timeRangeFilter: { operator: 'between', startTime: start.toISOString(), endTime: end.toISOString() },
    });
    if (!Array.isArray(records)) return null;
    const byGroup = new Map<string, any[]>();
    for (const r of records) {
      const at = new Date(r?.startTime ?? r?.endTime ?? start);
      if (!Number.isFinite(at.getTime())) continue;
      const key = groupKey(at, group);
      const list = byGroup.get(key) ?? [];
      list.push(r);
      byGroup.set(key, list);
    }
    const out: Record<string, number> = {};
    byGroup.forEach((list, key) => {
      const hours = hoursIn(list, 0, Number.MAX_SAFE_INTEGER);
      if (hours > 0) out[key] = hours;
    });
    return out;
  } catch {
    return null;
  }
}

/** Hours asleep between two instants; null when nothing was recorded in the window. */
export async function readSleepBetween(start: Date, end: Date): Promise<number | null> {
  const hc = loadModule();
  if (!hc) return null;
  try {
    const records = await readPages(hc, 'SleepSession', {
      timeRangeFilter: { operator: 'between', startTime: start.toISOString(), endTime: end.toISOString() },
    });
    if (!Array.isArray(records) || records.length === 0) return null;
    const hours = hoursIn(records, start.getTime(), end.getTime());
    return hours > 0 ? hours : null;
  } catch {
    return null;
  }
}

/** The last weight on record in each day or month. */
export async function readWeightGrouped(start: Date, end: Date, group: Group): Promise<Record<string, number> | null> {
  const hc = loadModule();
  if (!hc) return null;
  try {
    const records = await readPages(hc, 'Weight', {
      timeRangeFilter: { operator: 'between', startTime: start.toISOString(), endTime: end.toISOString() },
    });
    if (!Array.isArray(records)) return null;
    const latest = new Map<string, { at: number; kg: number }>();
    for (const r of records) {
      const at = Date.parse(r?.time ?? r?.startTime ?? '');
      const grams = Number(r?.weight?.inGrams ?? r?.weight?.inKilograms);
      const kg = Number.isFinite(grams) ? (r?.weight?.inGrams !== undefined ? grams / 1000 : grams) : NaN;
      if (!Number.isFinite(at) || !Number.isFinite(kg) || kg <= 0) continue;
      const key = groupKey(new Date(at), group);
      const seen = latest.get(key);
      if (!seen || at > seen.at) latest.set(key, { at, kg });
    }
    const out: Record<string, number> = {};
    latest.forEach((v, key) => {
      out[key] = v.kg;
    });
    return out;
  } catch {
    return null;
  }
}
