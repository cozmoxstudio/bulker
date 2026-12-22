/**
 * The measured series every chart in the app draws.
 *
 * A chart is a picture of an array of measurements. If there is no array, there
 * is no chart - a bar drawn from a number written in the code looks identical to
 * a bar drawn from the phone, which is exactly how a screen ends up lying. So
 * each series here has three states and the caller must draw all three:
 *
 *   loading        - nothing to say yet
 *   unavailable    - the source is not there (no Health Connect, no permission)
 *   measured       - an array of numbers, one per day, `null` where a day has no
 *                    measurement at all (a day with no record is not a zero day)
 *
 * `hasData` is false when the array is empty or every slot is null; the caller
 * then draws the empty state instead of bars.
 */

import React from 'react';
import { healthStatus, readStepsWeek, type HealthStatus } from './health';

const WEEKDAY_AR = ['حد', 'اتنين', 'تلات', 'أربع', 'خميس', 'جمعة', 'سبت'];

export type Slot = { label: string; value: number | null; isToday: boolean; date: string };

const stamp = (d: Date) => {
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
};

/** Seven days, oldest first, ending today: what «آخر 7 أيام» means on every screen. */
export function lastSevenDays(): Date[] {
  const base = new Date();
  const out: Date[] = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(base);
    d.setDate(base.getDate() - i);
    out.push(d);
  }
  return out;
}

export type SeriesStatus = 'loading' | HealthStatus;

export type Series = {
  status: SeriesStatus;
  slots: Slot[];
  /** The measurements that exist, oldest first. */
  measured: number[];
  hasData: boolean;
  best: number | null;
  avg: number | null;
  worst: number | null;
  /** Re-reads the source; the pull-to-refresh path. */
  reload: () => void;
};

const summarise = (slots: Slot[]): Omit<Series, 'status' | 'slots' | 'reload'> => {
  const measured = slots.map((s) => s.value).filter((v): v is number => v !== null && Number.isFinite(v));
  const hasData = measured.length > 0;
  return {
    measured,
    hasData,
    best: hasData ? Math.max(...measured) : null,
    avg: hasData ? Math.round(measured.reduce((a, b) => a + b, 0) / measured.length) : null,
    worst: hasData ? Math.min(...measured) : null,
  };
};

/**
 * Steps, from Health Connect, one number per day for the last seven days.
 *
 * Nothing is cached and nothing is filled in: a day the phone has no record for
 * stays `null`, and if the module or the permission is missing the whole series
 * is unavailable rather than zero.
 */
export function useStepsWeek(): Series {
  const [status, setStatus] = React.useState<SeriesStatus>('loading');
  const [values, setValues] = React.useState<(number | null)[]>([]);
  const [nonce, setNonce] = React.useState(0);

  React.useEffect(() => {
    let alive = true;
    (async () => {
      setStatus('loading');
      const st = await healthStatus();
      if (!alive) return;
      if (st !== 'granted') {
        setValues([]);
        setStatus(st);
        return;
      }
      const week = await readStepsWeek(7);
      if (!alive) return;
      setValues(week);
      setStatus(st);
    })();
    return () => {
      alive = false;
    };
  }, [nonce]);

  const slots: Slot[] = lastSevenDays().map((d, i) => ({
    label: WEEKDAY_AR[d.getDay()],
    value: status === 'granted' ? (values[i] ?? null) : null,
    isToday: i === 6,
    date: stamp(d),
  }));

  return {
    status,
    slots,
    ...summarise(slots),
    reload: () => setNonce((n) => n + 1),
  };
}

/** A series built from a day-keyed log: `{ '2026-12-22': 2.4 }`. */
export function seriesFromLog(log: Record<string, number>, decimals = 0): Series {
  const slots: Slot[] = lastSevenDays().map((d, i) => ({
    label: WEEKDAY_AR[d.getDay()],
    value: typeof log[stamp(d)] === 'number' ? log[stamp(d)] : null,
    isToday: i === 6,
    date: stamp(d),
  }));
  const base = summarise(slots);
  const round = (v: number | null) => (v === null ? null : Number(v.toFixed(decimals)));
  return {
    status: 'granted',
    slots,
    ...base,
    best: round(base.best),
    avg: round(base.avg),
    worst: round(base.worst),
    reload: () => {},
  };
}
