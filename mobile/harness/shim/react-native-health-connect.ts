/**
 * Web shim for react-native-health-connect, used only by the click-through harness.
 *
 * The package is a native module; in a browser there is no Health Connect. By
 * default `initialize()` reports false and every read comes back empty, which is
 * the same path a phone without the module takes.
 *
 * For chart tests the harness can put a dataset on `globalThis.__BULKER_HEALTH__`
 * before the app mounts:
 *
 *   { days: { '2026-12-22': 5120, ... }, hours: [0, 120, 780, ...] }
 *
 * `days` answers per-day reads and `hours` answers the twelve two-hour buckets.
 * Nothing in the app reads this global; only this shim does, and it is not part of
 * a build.
 */

type Dataset = { days?: Record<string, number>; hours?: number[] };

const dataset = (): Dataset | null => (globalThis as unknown as { __BULKER_HEALTH__?: Dataset }).__BULKER_HEALTH__ ?? null;

const ymd = (d: Date) => {
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
};

export default {
  initialize: async () => dataset() !== null,
  requestPermission: async () => (dataset() ? [{ accessType: 'read', recordType: 'Steps' }] : []),
  getGrantedPermissions: async () => (dataset() ? [{ accessType: 'read', recordType: 'Steps' }] : []),
  readRecords: async (_type: string, options: { timeRangeFilter: { startTime: string; endTime: string } }) => {
    const data = dataset();
    if (!data) return { records: [] };
    const start = new Date(options.timeRangeFilter.startTime);
    const end = new Date(options.timeRangeFilter.endTime);

    // The hourly read runs from midnight to now; the day read ends at 23:59:59.999.
    const fullDay = end.getHours() === 23 && end.getMinutes() === 59;
    const sameDay = ymd(start) === ymd(end);
    if (sameDay && !fullDay && data.hours && data.hours.length === 12) {
      const records = data.hours
        .map((count, i) => ({
          count,
          startTime: new Date(start.getFullYear(), start.getMonth(), start.getDate(), i * 2).toISOString(),
          endTime: new Date(start.getFullYear(), start.getMonth(), start.getDate(), i * 2 + 2).toISOString(),
        }))
        .filter((r) => r.count > 0);
      return { records };
    }

    const count = data.days?.[ymd(start)];
    if (typeof count !== 'number') return { records: [] };
    return { records: [{ count, startTime: start.toISOString(), endTime: end.toISOString() }] };
  },
};
