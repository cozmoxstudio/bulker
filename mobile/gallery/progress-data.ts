/**
 * The series behind شاشة «تقدم», one per range.
 *
 * Every series carries the same three states as the rest of the app's charts:
 * loading, a source that is not there (no Health Connect, no permission, no
 * history permission), and measured slots where a missing slot is `null` and
 * never a zero. A range with too little data to cover it says so instead of
 * drawing a chart of gaps.
 *
 * Nothing here invents a value: the steps and sleep come from Health Connect, the
 * water and the weight come from the app's own logs, and a day nobody measured is
 * left empty in both.
 */

import React from 'react';
import {
  healthStatus,
  historyStatus,
  readSleepBetween,
  readSleepGrouped,
  readStepsGrouped,
  readStepsWeek,
  readWeightGrouped,
  type HealthStatus,
} from './health';
import { lastSevenDays } from './measure';
import { t as tr } from '../lib/i18n/strings';

export type Range = 'day' | 'week' | 'month' | 'year';

export type Bucket = { label: string; value: number | null };

export type SeriesStatus = 'loading' | HealthStatus | 'history-needed' | 'thin' | 'error';

export type Series = {
  status: SeriesStatus;
  buckets: Bucket[];
  /** The calendar days behind each bucket, `YYYY-MM-DD`, oldest first inside it. */
  bucketDays: string[][];
  /** Buckets that carry a number. */
  measured: number;
  /** The smaller units behind the buckets that carry a number: days, or months. */
  unitsMeasured: number;
  unitsTotal: number;
  unit: 'day' | 'month';
  avg: number | null;
  /** The earliest month with data, `YYYY-MM`, for the «من أول استخدام» line. */
  first: string | null;
  reload: () => void;
};

const WEEKDAY_AR = ['حد', 'اتنين', 'تلات', 'أربع', 'خميس', 'جمعة', 'سبت'];
const WEEKDAY_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_AR = ['ينا', 'فبر', 'مار', 'أبر', 'ماي', 'يون', 'يول', 'أغس', 'سبت', 'أكت', 'نوف', 'ديس'];
const MONTH_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export const weekdayLabel = (lang: 'ar' | 'en', day: number) => (lang === 'ar' ? WEEKDAY_AR[day] : WEEKDAY_EN[day]);
export const monthLabel = (lang: 'ar' | 'en', month: number) => (lang === 'ar' ? MONTH_AR[month] : MONTH_EN[month]);
const FULL_MONTHS_AR = [
  'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر',
];
const FULL_MONTHS_EN = [
  'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December',
];

/* axis labels are 3 letters to fit; a sentence says the month's name */
export const monthTitle = (lang: 'ar' | 'en', month: number) => (lang === 'ar' ? FULL_MONTHS_AR[month] : FULL_MONTHS_EN[month]);

/** «2026-05» -> «مايو 2026», for the line that says when the data starts. */
export const monthName = (lang: 'ar' | 'en', key: string): string => {
  const [y, m] = key.split('-');
  const index = Number(m) - 1;
  if (!Number.isFinite(index) || index < 0 || index > 11) return key;
  const name = lang === 'ar' ? FULL_MONTHS_AR[index] : FULL_MONTHS_EN[index];
  return `${name} ${y}`;
};

const startOfDay = (d: Date) => {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
};
const endOfDay = (d: Date) => {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x;
};
const ymd = (d: Date) => `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`;
const ym = (d: Date) => `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}`;

const summarise = (
  buckets: Bucket[],
  unit: 'day' | 'month',
  units: { measured: number; total: number },
): Pick<Series, 'measured' | 'unitsMeasured' | 'unitsTotal' | 'unit' | 'avg'> => {
  const values = buckets.map((b) => b.value).filter((v): v is number => v !== null);
  return {
    measured: values.length,
    unitsMeasured: units.measured,
    unitsTotal: units.total,
    unit,
    avg: values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : null,
  };
};

/**
 * The average of the last `days` days of steps, for the goal suggestion in شخصي.
 *
 * Only days that carry a reading count: a day the phone did not measure is not a
 * zero-steps day, and averaging it in would quietly talk him into a smaller goal.
 */
export function useStepsAverage(days: number): { avg: number | null; status: SeriesStatus } {
  const [state, setState] = React.useState<{ avg: number | null; status: SeriesStatus }>({ avg: null, status: 'loading' });
  React.useEffect(() => {
    let alive = true;
    (async () => {
      setState({ avg: null, status: 'loading' });
      const st = await healthStatus();
      if (!alive) return;
      if (st !== 'granted') {
        setState({ avg: null, status: st });
        return;
      }
      const end = endOfDay(new Date());
      const start = startOfDay(new Date());
      start.setDate(start.getDate() - (days - 1));
      const byDay = await readStepsGrouped(start, end, 'day');
      if (!alive) return;
      if (byDay === null) {
        setState({ avg: null, status: 'error' });
        return;
      }
      const values = Object.values(byDay).filter((v): v is number => typeof v === 'number' && v > 0);
      setState({
        avg: values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : null,
        status: 'granted',
      });
    })();
    return () => {
      alive = false;
    };
  }, [days]);
  return state;
}

/**
 * Steps, bucketed for the range the person picked.
 *
 * week  - seven days, one read each, the same read the steps screen does;
 * month - 28 days in one read, folded into four weeks, so a week nobody measured
 *         stays a gap instead of becoming a short bar;
 * year  - twelve months in one read, behind the history permission.
 */
export function useStepsSeries(range: Range, lang: 'ar' | 'en'): Series {
  const [status, setStatus] = React.useState<SeriesStatus>('loading');
  const [buckets, setBuckets] = React.useState<Bucket[]>([]);
  const [bucketDays, setBucketDays] = React.useState<string[][]>([]);
  const [units, setUnits] = React.useState({ measured: 0, total: 0 });
  const [first, setFirst] = React.useState<string | null>(null);
  const [nonce, setNonce] = React.useState(0);

  React.useEffect(() => {
    let alive = true;
    (async () => {
      setStatus('loading');
      /* the day range reads the same week; its numbers come from useTodayNumbers */
      const scope: Range = range === 'day' ? 'week' : range;
      const st = await healthStatus();
      if (!alive) return;
      if (st !== 'granted') {
        setBuckets([]);
        setUnits({ measured: 0, total: 0 });
        setStatus(st);
        return;
      }

      if (scope === 'week') {
        const week = await readStepsWeek(7);
        if (!alive) return;
        const days = lastSevenDays();
        const out = days.map((d, i) => ({
          label: weekdayLabel(lang, d.getDay()),
          value: typeof week[i] === 'number' ? (week[i] as number) : null,
        }));
        setBuckets(out);
        setBucketDays(days.map((d) => [ymd(d)]));
        setUnits({ measured: out.filter((b) => b.value !== null).length, total: 7 });
        setFirst(null);
        setStatus('granted');
        return;
      }

      if (scope === 'month') {
        /* the calendar month, not a rolling 28 days: «شهر» means the month he is in,
           so the first bar is the 1st, the last bar is the week he is standing in,
           and the counter counts the days of this month that have passed */
        const now = new Date();
        const end = endOfDay(now);
        const start = startOfDay(now);
        start.setDate(1);
        const elapsed = now.getDate();
        const byDay = await readStepsGrouped(start, end, 'day');
        if (!alive) return;
        if (byDay === null) {
          setBuckets([]);
          setStatus('error');
          return;
        }
        const out: Bucket[] = [];
        const days: string[][] = [];
        let daysMeasured = 0;
        for (let offset = 0; offset < elapsed; offset += 7) {
          let sum = 0;
          let n = 0;
          let label = '';
          const keys: string[] = [];
          const stop = Math.min(offset + 7, elapsed);
          for (let i = offset; i < stop; i += 1) {
            const d = new Date(start);
            d.setDate(1 + i);
            /* «أسبوع 25» and not a bare «25»: a number alone under a bar reads as a
               day of the month, and these bars are weeks */
            if (i === offset) label = tr(lang, 'progress.weekOf', { n: `${d.getDate()}` });
            const key = ymd(d);
            keys.push(key);
            const v = byDay[key];
            if (typeof v === 'number') {
              sum += v;
              n += 1;
            }
          }
          daysMeasured += n;
          days.push(keys);
          /* the mean day of that week, not the week's total: the week range draws
             one day per bar, so a month of weekly totals would be a different unit
             in the same chart slot and the two screens could never be compared */
          out.push({ label, value: n ? Math.round(sum / n) : null });
        }
        setBuckets(out);
        setBucketDays(days);
        setUnits({ measured: daysMeasured, total: elapsed });
        setFirst(null);
        setStatus('granted');
        return;
      }

      /* year: steps older than 30 days need the history permission */
      const hs = await historyStatus();
      if (!alive) return;
      if (hs !== 'granted') {
        setBuckets([]);
        setStatus(hs === 'unsupported' ? 'unsupported' : 'history-needed');
        return;
      }
      const end = endOfDay(new Date());
      const start = startOfDay(new Date());
      start.setDate(1);
      start.setMonth(start.getMonth() - 11);
      const byMonth = await readStepsGrouped(start, end, 'month');
      if (!alive) return;
      if (byMonth === null) {
        setBuckets([]);
        setStatus('error');
        return;
      }
      const out: Bucket[] = [];
      let firstKey: string | null = null;
      for (let i = 0; i < 12; i += 1) {
        const d = new Date(start);
        d.setMonth(start.getMonth() + i);
        const key = ym(d);
        const v = byMonth[key];
        if (typeof v === 'number' && !firstKey) firstKey = key;
        out.push({ label: monthLabel(lang, d.getMonth()), value: typeof v === 'number' ? v : null });
      }
      setBuckets(out);
      setBucketDays([]);
      setUnits({ measured: out.filter((b) => b.value !== null).length, total: 12 });
      setFirst(firstKey);
      /* three months is the least that covers a year enough to be worth drawing */
      setStatus(out.filter((b) => b.value !== null).length >= 3 ? 'granted' : 'thin');
    })();
    return () => {
      alive = false;
    };
  }, [range, lang, nonce]);

  return {
    status,
    buckets,
    bucketDays,
    ...summarise(buckets, range === 'year' ? 'month' : 'day', units),
    first,
    reload: () => setNonce((n) => n + 1),
  };
}

export type YearExtras = {
  /** Mean hours per night, over the nights that have a session. */
  sleepAvg: number | null;
  sleepNights: number;
  /** Mean night per month, oldest first, and each bucket's month index. */
  sleepSeries: (number | null)[];
  sleepMonths: number[];
  weightFrom: number | null;
  weightTo: number | null;
  weightFromMonth: string | null;
  weightToMonth: string | null;
};

/**
 * The other two things Health Connect knows over a year: sleep and weight.
 *
 * One read each, grouped by month. Sleep is the mean of the months that have a
 * night on record, and weight is the first and last month that has a reading, so
 * a year of no weigh-ins shows nothing rather than a flat line at a guess.
 */
export function useYearExtras(enabled: boolean): YearExtras {
  const [extras, setExtras] = React.useState<YearExtras>({
    sleepAvg: null,
    sleepNights: 0,
    sleepSeries: [],
    sleepMonths: [],
    weightFrom: null,
    weightTo: null,
    weightFromMonth: null,
    weightToMonth: null,
  });

  React.useEffect(() => {
    if (!enabled) return;
    let alive = true;
    (async () => {
      const end = endOfDay(new Date());
      const start = startOfDay(new Date());
      start.setDate(1);
      start.setMonth(start.getMonth() - 11);
      /* sleep is averaged per night, so it is grouped by night and not by month:
         the mean of monthly totals would read as one impossible night */
      const [sleep, weight] = await Promise.all([
        readSleepGrouped(start, end, 'day'),
        readWeightGrouped(start, end, 'month'),
      ]);
      if (!alive) return;
      const sleepValues = sleep ? Object.values(sleep) : [];
      const weightKeys = weight ? Object.keys(weight).sort() : [];
      /* the chart is the same 12 months as the steps card: each month's mean night */
      const months: number[] = [];
      const sleepSeries: (number | null)[] = [];
      const cursor = new Date(start.getFullYear(), start.getMonth(), 1);
      for (let i = 0; i < 12; i += 1) {
        const key = `${cursor.getFullYear()}-${`${cursor.getMonth() + 1}`.padStart(2, '0')}`;
        const nights = Object.keys(sleep ?? {}).filter((d) => d.startsWith(key));
        const values = nights.map((d) => (sleep as Record<string, number>)[d]);
        months.push(cursor.getMonth());
        sleepSeries.push(values.length ? values.reduce((a, b) => a + b, 0) / values.length : null);
        cursor.setMonth(cursor.getMonth() + 1);
      }
      setExtras({
        sleepAvg: sleepValues.length ? sleepValues.reduce((a, b) => a + b, 0) / sleepValues.length : null,
        sleepNights: sleepValues.length,
        sleepSeries,
        sleepMonths: months,
        weightFrom: weight && weightKeys.length ? weight[weightKeys[0]] : null,
        weightTo: weight && weightKeys.length ? weight[weightKeys[weightKeys.length - 1]] : null,
        weightFromMonth: weightKeys.length ? weightKeys[0] : null,
        weightToMonth: weightKeys.length ? weightKeys[weightKeys.length - 1] : null,
      });
    })();
    return () => {
      alive = false;
    };
  }, [enabled]);

  return extras;
}

export type TodayNumbers = {
  status: SeriesStatus;
  /** Today's steps, or null when the phone has no record for today. */
  steps: number | null;
  /** Last night, in hours, or null when no sleep session overlaps it. */
  sleep: number | null;
};

/** Today's two measured numbers: the day range's only Health Connect reads. */
export function useTodayNumbers(): TodayNumbers {
  const [state, setState] = React.useState<TodayNumbers>({ status: 'loading', steps: null, sleep: null });

  React.useEffect(() => {
    let alive = true;
    (async () => {
      const st = await healthStatus();
      if (!alive) return;
      if (st !== 'granted') {
        setState({ status: st, steps: null, sleep: null });
        return;
      }
      const today = startOfDay(new Date());
      const yesterdayEvening = new Date(today);
      yesterdayEvening.setHours(yesterdayEvening.getHours() - 18);
      const [byDay, sleep] = await Promise.all([
        readStepsGrouped(today, new Date(), 'day'),
        readSleepBetween(yesterdayEvening, new Date()),
      ]);
      if (!alive) return;
      const steps = byDay && typeof byDay[ymd(today)] === 'number' ? byDay[ymd(today)] : null;
      setState({ status: 'granted', steps, sleep });
    })();
    return () => {
      alive = false;
    };
  }, []);

  return state;
}

/**
 * The last N nights, one read.
 *
 * Sleep is the second Health Connect series here: the night just gone is a figure,
 * the week behind it is a small chart, and the mean is over the nights that have a
 * session - a night nobody wore a watch does not pull it down.
 */
export function useSleepSeries(days: number, lang: 'ar' | 'en'): {
  status: SeriesStatus;
  values: (number | null)[];
  labels: string[];
  /** The calendar day behind each night, `YYYY-MM-DD`, so a week bucket can find its own. */
  keys: string[];
  avg: number | null;
  measured: number;
} {
  const [state, setState] = React.useState<{
    status: SeriesStatus;
    values: (number | null)[];
    labels: string[];
    keys: string[];
    avg: number | null;
    measured: number;
  }>({ status: 'loading', values: [], labels: [], keys: [], avg: null, measured: 0 });

  React.useEffect(() => {
    let alive = true;
    (async () => {
      const st = await healthStatus();
      if (!alive) return;
      const list: Date[] = [];
      for (let i = days - 1; i >= 0; i -= 1) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        list.push(d);
      }
      const labels = list.map((d) => weekdayLabel(lang, d.getDay()));
      const keys = list.map((d) => ymd(d));
      if (st !== 'granted') {
        setState({ status: st, values: list.map(() => null), labels, keys, avg: null, measured: 0 });
        return;
      }
      const start = startOfDay(list[0]);
      const byDay = await readSleepGrouped(start, new Date(), 'day');
      if (!alive) return;
      const values = list.map((d) => {
        const v = byDay?.[ymd(d)];
        return typeof v === 'number' ? v : null;
      });
      const measured = values.filter((v): v is number => v !== null);
      setState({
        status: 'granted',
        values,
        labels,
        keys,
        avg: measured.length ? measured.reduce((a, b) => a + b, 0) / measured.length : null,
        measured: measured.length,
      });
    })();
    return () => {
      alive = false;
    };
  }, [days, lang]);

  return state;
}

/** The last seven nights: the day cards' series. */
export const useSleepWeek = (lang: 'ar' | 'en') => useSleepSeries(7, lang);
