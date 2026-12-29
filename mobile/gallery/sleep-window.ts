/**
 * When he last slept, as the phone recorded it.
 *
 * Health Connect keeps sleep sessions with a start and an end, which is what the
 * water window needs: reminders begin an hour after he woke and stop an hour before
 * he went to bed. The duration alone (what `readHealthSummary` reports) cannot place
 * the window, so this reads the two timestamps itself.
 *
 * Nothing here is required for the app to work: a build without Health Connect, a
 * phone that records no sleep, or a refused permission all return null, and the
 * caller falls back to the default 08:00–22:00 window.
 *
 * The read is cached for ten minutes: a reschedule happens on every glass of water,
 * and a Health Connect query per glass is waste.
 */

export type LastSleep = { wakeMinute: number; bedMinute: number } | null;

type HealthConnect = {
  getGrantedPermissions: () => Promise<{ recordType?: string; accessType?: string }[]>;
  readRecords: (type: string, options: unknown) => Promise<{ records?: unknown[] }>;
};

function loadModule(): HealthConnect | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires, global-require
    const mod = require('react-native-health-connect');
    const hc = mod?.default ?? mod;
    if (hc?.readRecords && hc?.getGrantedPermissions) return hc as HealthConnect;
  } catch {
    // this build does not carry Health Connect
  }
  return null;
}

const CACHE_MS = 10 * 60 * 1000;
let cached: { at: number; value: LastSleep } | null = null;

const minutesOfDay = (ms: number) => {
  const d = new Date(ms);
  return d.getHours() * 60 + d.getMinutes();
};

/**
 * The night that just ended: the latest session that finished in the last two days.
 * Its end is when he woke; its start is when he went to bed.
 */
export async function readLastSleep(): Promise<LastSleep> {
  if (cached && Date.now() - cached.at < CACHE_MS) return cached.value;
  const hc = loadModule();
  if (!hc) return null;
  try {
    const granted = await hc.getGrantedPermissions();
    const canRead = Array.isArray(granted) && granted.some((p) => p?.recordType === 'SleepSession' && p?.accessType === 'read');
    if (!canRead) {
      cached = { at: Date.now(), value: null };
      return null;
    }
    const now = new Date();
    const from = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);
    const { records } = await hc.readRecords('SleepSession', {
      timeRangeFilter: { operator: 'between', startTime: from.toISOString(), endTime: now.toISOString() },
    });
    const latest = (Array.isArray(records) ? records : [])
      .map((r) => {
        const rec = r as { startTime?: string; endTime?: string };
        return { start: new Date(rec?.startTime ?? 0).getTime(), end: new Date(rec?.endTime ?? 0).getTime() };
      })
      .filter((r) => Number.isFinite(r.start) && Number.isFinite(r.end) && r.end > r.start)
      .sort((a, b) => b.end - a.end)[0];
    const value: LastSleep = latest ? { wakeMinute: minutesOfDay(latest.end), bedMinute: minutesOfDay(latest.start) } : null;
    cached = { at: Date.now(), value };
    return value;
  } catch {
    cached = { at: Date.now(), value: null };
    return null;
  }
}
