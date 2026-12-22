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
  requestPermission: (perms: { accessType: 'read'; recordType: 'Steps' }[]) => Promise<{ accessType: string; recordType: string }[]>;
  getGrantedPermissions: () => Promise<{ accessType: string; recordType: string }[]>;
  readRecords: (
    type: 'Steps',
    options: { timeRangeFilter: { operator: 'between'; startTime: string; endTime: string } },
  ) => Promise<{ records: StepsRecord[] }>;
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

const STEPS = { accessType: 'read', recordType: 'Steps' } as const;

/** Where the phone stands, without asking for anything. */
export async function healthStatus(): Promise<HealthStatus> {
  const hc = loadModule();
  if (!hc) return 'unsupported';
  try {
    const ok = await hc.initialize();
    if (!ok) return 'unsupported';
    const granted = await hc.getGrantedPermissions();
    return granted.some((p) => p.recordType === 'Steps' && p.accessType === 'read') ? 'granted' : 'needs-permission';
  } catch {
    return 'error';
  }
}

/** The permission sheet. Only ever called from a tap. */
export async function askForSteps(): Promise<HealthStatus> {
  const hc = loadModule();
  if (!hc) return 'unsupported';
  try {
    await hc.initialize();
    const result = await hc.requestPermission([STEPS]);
    return result.some((p) => p.recordType === 'Steps') ? 'granted' : 'needs-permission';
  } catch {
    return 'error';
  }
}

/** The last `days` daily totals, oldest first. Empty when the read fails. */
export async function readStepsDays(days: number): Promise<number[]> {
  const hc = loadModule();
  if (!hc) return [];
  try {
    const out: number[] = [];
    for (let i = days - 1; i >= 0; i -= 1) {
      const start = new Date();
      start.setDate(start.getDate() - i);
      start.setHours(0, 0, 0, 0);
      const end = new Date(start);
      end.setHours(23, 59, 59, 999);
      const { records } = await hc.readRecords('Steps', {
        timeRangeFilter: { operator: 'between', startTime: start.toISOString(), endTime: end.toISOString() },
      });
      out.push(Array.isArray(records) ? records.reduce((sum, r) => sum + (Number.isFinite(r.count) ? r.count : 0), 0) : 0);
    }
    return out;
  } catch {
    return [];
  }
}

/** Today's step total, or null when there is nothing honest to show. */
export async function readTodaySteps(): Promise<number | null> {
  const hc = loadModule();
  if (!hc) return null;
  try {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const { records } = await hc.readRecords('Steps', {
      timeRangeFilter: { operator: 'between', startTime: start.toISOString(), endTime: new Date().toISOString() },
    });
    if (!Array.isArray(records) || records.length === 0) return 0;
    return records.reduce((sum, r) => sum + (Number.isFinite(r.count) ? r.count : 0), 0);
  } catch {
    return null;
  }
}

/**
 * The last `days` daily totals, oldest first, with `null` for a day the phone has
 * no records for.
 *
 * `readStepsDays` above answers with 0 for a day it could not read, which is
 * indistinguishable from a day he walked nothing - and a chart cannot draw the
 * difference. This one keeps the distinction: `null` means no measurement.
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
      const { records } = await hc.readRecords('Steps', {
        timeRangeFilter: { operator: 'between', startTime: start.toISOString(), endTime: end.toISOString() },
      });
      if (!Array.isArray(records) || records.length === 0) {
        out.push(null);
      } else {
        out.push(records.reduce((sum, r) => sum + (Number.isFinite(r.count) ? r.count : 0), 0));
      }
    }
    return out;
  } catch {
    return [];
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
    const { records } = await hc.readRecords('Steps', {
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
