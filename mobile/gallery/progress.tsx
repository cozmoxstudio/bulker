/**
 * تقدم — the range screen.
 *
 * The switch that used to sit on Home lives here: يوم / أسبوع / شهر / سنة, with
 * اليوم as the default. Home answers one question (today) and this screen answers
 * the rest, which is why the switch moved instead of being duplicated.
 *
 * Two rules decide every number on this screen:
 *
 *   missing is not zero   A day the phone has no record for, a meal nobody logged
 *                         and a week with no weigh-in are drawn as gaps, never as
 *                         a bar or a figure that measured nothing.
 *   no chart without data A range that has too little to cover it says so. Year
 *                         needs the history permission and three months of data
 *                         before it draws anything at all.
 */

import React from 'react';
import { Linking, ScrollView, View, Text, Pressable, useWindowDimensions } from 'react-native';
import { useTokens } from '../lib/theme/ThemeProvider';
import { useTabBarInset } from '../lib/theme/insets';
import { num, formatInt } from '../lib/i18n/format';
import { BarStrip, SleepLine, OutlineButton, PrimaryButton, Num } from '../lib/index';
import { askForHistory, askForSteps } from './health';
import { useLang } from './lang';
import { t as tr } from '../lib/i18n/strings';
import {
  useMeals, mealTotals, useWater, waterMlTotal, useWeightHistory, useSetsToday, setsDoneTotal,
  useProfile, useWaterHistory, useSetsHistory, useTrainingLogs, waterTargetFor,
} from './store';
import { useSleepSeries, useSleepWeek, useStepsSeries, useTodayNumbers, useYearExtras, monthLabel, monthName, type Range } from './progress-data';
import { lastSevenDays } from './measure';
import type { ScreenName } from './home';

const int = (v: number) => formatInt(v);
const dec = (v: number, d = 1) => num(v.toFixed(d));


function Card({ children, style, testID }: { children?: React.ReactNode; style?: any; testID?: string }) {
  const t = useTokens();
  return (
    <View
      testID={testID}
      style={[
        {
          backgroundColor: t.color.surface,
          borderRadius: t.radius.lg,
          padding: t.space.xl,
          borderTopWidth: 1,
          borderTopColor: 'rgba(244, 242, 239, 0.14)',
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

function CardTitle({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  const t = useTokens();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
      <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.body, color: t.color.text }}>{children}</Text>
      <View style={{ flex: 1 }} />
      {aside}
    </View>
  );
}

/**
 * Where the numbers on this screen came from.
 *
 * One line at the bottom, the same on all four ranges. It used to be a caption
 * inside some cards and a line under the cards in «يوم», and the year's own note
 * sat at the card's edge instead of under the card's text, so the same sentence had
 * three shapes on one screen.
 */
function SourceLine({ children }: { children: React.ReactNode }) {
  const t = useTokens();
  return (
    <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim, textAlign: 'right', paddingHorizontal: t.space.xl, lineHeight: t.type.micro * t.leading.normal, marginTop: t.space.lg }}>
      {children}
    </Text>
  );
}

function Caption({ children }: { children: React.ReactNode }) {
  const t = useTokens();
  return (
    <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim, textAlign: 'right' }}>{children}</Text>
  );
}

/** One line of the day: a label, a figure, and «مفيش قياس» when there is none. */
function Row({ label, value, unit, testID }: { label: string; value: string | null; unit?: string; testID?: string }) {
  const t = useTokens();
  const lang = useLang();
  return (
    <View testID={testID} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 30 }}>
      <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>{label}</Text>
      <View style={{ flex: 1 }} />
      {value === null ? (
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{tr(lang, 'progress.none')}</Text>
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
          <Num size={t.type.bodyLg}>{value}</Num>
          {unit ? <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{unit}</Text> : null}
        </View>
      )}
    </View>
  );
}

/** يوم / أسبوع / شهر / سنة. */
function RangeSwitch({ value, onChange }: { value: Range; onChange: (r: Range) => void }) {
  const t = useTokens();
  const lang = useLang();
  const items: { key: Range; label: string }[] = [
    { key: 'day', label: tr(lang, 'range.day') },
    { key: 'week', label: tr(lang, 'range.week') },
    { key: 'month', label: tr(lang, 'range.month') },
    { key: 'year', label: tr(lang, 'range.year') },
  ];
  return (
    <View
      testID="progress-range"
      style={{ flexDirection: 'row', alignItems: 'center', borderRadius: t.radius.pill, backgroundColor: t.color.surface, padding: 4 }}
    >
      {items.map((item, i) => {
        const active = item.key === value;
        return (
          <React.Fragment key={item.key}>
            {i > 0 ? <View style={{ width: 1, height: 18, backgroundColor: t.color.line }} /> : null}
            <Pressable
              testID={`progress-range-${item.key}`}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => onChange(item.key)}
              style={{
                flex: 1,
                height: 34,
                alignItems: 'center',
                justifyContent: 'center',
                borderRadius: t.radius.pill,
                backgroundColor: active ? t.color.accent : 'transparent',
              }}
            >
              <Text
                style={{
                  fontFamily: active ? t.fonts.bodySemibold : t.fonts.body,
                  fontSize: t.type.caption,
                  color: active ? t.color.textInverse : t.color.textDim,
                }}
              >
                {item.label}
              </Text>
            </Pressable>
          </React.Fragment>
        );
      })}
    </View>
  );
}

/** The bars plus the line that says how much of the range was actually measured. */
function Coverage({
  measured,
  total,
  unit,
  avg,
  avgKey,
}: {
  measured: number;
  total: number;
  unit: 'day' | 'month';
  avg: number | null;
  avgKey: 'progress.avgDay' | 'progress.avgWeek' | 'progress.avgMonth';
}) {
  const lang = useLang();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Caption>
        {tr(lang, unit === 'month' ? 'progress.coveredMonths' : 'progress.coveredDays', { a: int(measured), b: int(total) })}
      </Caption>
      <View style={{ flex: 1 }} />
      {avg !== null ? <Caption>{`${tr(lang, avgKey)} ${int(avg)}`}</Caption> : null}
    </View>
  );
}

function StepsCard({
  buckets,
  labels,
  missing,
  measured,
  unitsMeasured,
  unitsTotal,
  unit,
  avg,
  avgKey,
  accentIndex,
  printToday,
  printAll,
  aboveAll,
  aboveRotate,
  aboveSize,
  chartHeight = 112,
}: {
  buckets: number[];
  labels: string[];
  missing: boolean[];
  measured: number;
  unitsMeasured: number;
  unitsTotal: number;
  unit: 'day' | 'month';
  avg: number | null;
  avgKey: 'progress.avgDay' | 'progress.avgWeek' | 'progress.avgMonth';
  accentIndex?: number | null;
  printToday?: boolean;
  printAll?: boolean;
  aboveAll?: boolean;
  aboveRotate?: boolean;
  aboveSize?: number;
  chartHeight?: number;
}) {
  const t = useTokens();
  const lang = useLang();
  return (
    <Card testID="progress-steps">
      <View style={{ gap: 10 }}>
        <CardTitle>{tr(lang, 'progress.steps')}</CardTitle>
        {measured === 0 ? (
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim, textAlign: 'right' }}>
            {tr(lang, 'progress.noData')}
          </Text>
        ) : (
          <>
            <BarStrip
              values={buckets}
              labels={labels}
              missing={missing}
              height={chartHeight}
              accentIndex={accentIndex}
              printToday={printToday}
              printAll={printAll}
              aboveAll={aboveAll}
              aboveRotate={aboveRotate}
              aboveSize={aboveSize}
            />
            <Coverage measured={unitsMeasured} total={unitsTotal} unit={unit} avg={avg} avgKey={avgKey} />
          </>
        )}
      </View>
    </Card>
  );
}

const ymd = (d: Date) => `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`;

/**
 * The plot draws the array's last slot at the left edge, so an Arabic chart gets
 * its series oldest-first: the oldest day sits at the right and today ends at the
 * left, the same way the reference dashboard reads. Kept as a named step so no
 * call site is tempted to reverse it back.
 */
const inOrder = <T,>(list: T[]): T[] => list;

const measuredNote = (values: (number | null)[], total: number) => {
  const n = values.filter((v) => v !== null).length;
  return { n, total };
};

/**
 * One measurement as its own card: the figure, the week behind it, and what the
 * week is missing. Tapping it goes to where that number is logged.
 */
function Tile({
  label,
  value,
  unit,
  series,
  total,
  onPress,
  testID,
  lang,
}: {
  label: string;
  value: string | null;
  unit?: string;
  series: (number | null)[];
  total: number;
  onPress?: () => void;
  testID?: string;
  lang: 'ar' | 'en';
}) {
  const t = useTokens();
  const measured = measuredNote(series, total);
  const empty = measured.n === 0;
  const values = series.map((v) => v ?? 0);
  const missing = series.map((v) => v === null);
  return (
    <Pressable testID={testID} accessibilityRole="button" onPress={onPress} style={{ flexBasis: '47%', flexGrow: 1 }}>
      <Card style={{ flexGrow: 1, padding: 12, justifyContent: 'space-between' }}>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted, textAlign: 'right' }}>{label}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
          {value === null ? (
            /* a measurement with no reading is a small line with a mark, not the
               figure's own size: it used to shout «مفيش قياس» at 20 pt over 129 px of
               empty card, louder than the numbers that do exist */
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{tr(lang, 'progress.none')}</Text>
          ) : (
            <>
              <Num size={t.type.title}>{value}</Num>
              {unit ? <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{unit}</Text> : null}
            </>
          )}
        </View>
        {/* a week with nothing measured is not a chart of dashes: it is one quiet line */}
        {empty ? null : <BarStrip values={values} missing={missing} height={30} accentIndex={null} printToday={false} />}
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim, textAlign: 'right' }}>
          {empty
            ? value === null
              ? tr(lang, 'progress.tapToLog')
              : tr(lang, 'progress.fromProfile')
            : tr(lang, 'progress.coveredDays', { a: int(measured.n), b: int(total) })}
        </Text>
      </Card>
    </Pressable>
  );
}

/** يوم: six measurements, each its own card with the week behind it. */
function DayView({ onOpen }: { onOpen?: (screen: ScreenName) => void }) {
  const t = useTokens();
  const lang = useLang();
  const inset = useTabBarInset();
  const { height: windowHeight } = useWindowDimensions();
  const today = useTodayNumbers();
  const steps = useStepsSeries('week', lang);
  const sleep = useSleepWeek(lang);
  const [profile] = useProfile();
  const meals = useMeals();
  const water = useWater();
  const waterHistory = useWaterHistory();
  const setsHistory = useSetsHistory();
  const sets = useSetsToday();
  const weightHistory = useWeightHistory();
  const logs = useTrainingLogs();

  const target = waterTargetFor(profile);
  const days = lastSevenDays().map(ymd);
  const intake = new Map(logs.intake.map((d) => [d.date, d.kcal]));
  /* a stored zero is today's empty log, not a measured zero: it stays a gap */
  const pick = (map: Record<string, number>, key: string): number | null =>
    typeof map[key] === 'number' && map[key] > 0 ? map[key] : null;

  const stepsWeek = steps.buckets.length === 7 ? steps.buckets.map((b) => b.value) : days.map(() => null);
  const sleepWeek = sleep.values.length === 7 ? sleep.values : days.map(() => null);
  const waterWeek = days.map((k) => pick(waterHistory, k));
  const setsWeek = days.map((k) => pick(setsHistory, k));
  const kcalWeek = days.map((k) => (intake.has(k) ? (intake.get(k) as number) : null));
  const weightWeek = days.map((k) => pick(weightHistory, k));

  const ml = waterMlTotal(water);
  const kcal = mealTotals(meals).kcal;
  const setsToday = setsDoneTotal(sets);
  const weightKeys = Object.keys(weightHistory).sort();
  const latestWeight = weightKeys.length ? weightHistory[weightKeys[weightKeys.length - 1]] : profile.weightKg ?? null;

  return (
    <View style={{ gap: 10, flexGrow: 1, minHeight: Math.max(0, windowHeight - inset - 16 - 148) }}>
      {/* three rows that share the screen: a row of empty cards takes less than a row
          with a reading in it, and the content inside each card spreads over its height */}
      <View style={{ flexGrow: 1.15, flexDirection: 'row', gap: 10 }}>
        <Tile
          testID="progress-day-steps"
          lang={lang}
          label={tr(lang, 'progress.steps')}
          value={today.steps === null ? null : int(today.steps)}
          unit={tr(lang, 'progress.step')}
          series={inOrder(stepsWeek)}
          total={7}
          onPress={() => onOpen?.('steps')}
        />
        <Tile
          testID="progress-day-sleep"
          lang={lang}
          label={tr(lang, 'progress.sleep')}
          value={today.sleep === null ? null : dec(today.sleep, 1)}
          unit={tr(lang, 'progress.hour')}
          series={inOrder(sleepWeek)}
          total={7}
          onPress={() => onOpen?.('steps')}
        />
      </View>
      <View style={{ flexGrow: 0.85, flexDirection: 'row', gap: 10 }}>
        <Tile
          testID="progress-day-water"
          lang={lang}
          label={tr(lang, 'progress.water')}
          value={water.length === 0 ? null : dec(ml / 1000, 1)}
          unit={`${tr(lang, 'unit.of')} ${dec(target / 1000, 0)} ${tr(lang, 'unit.liter')}`}
          series={inOrder(waterWeek)}
          total={7}
          onPress={() => onOpen?.('water')}
        />
        <Tile
          testID="progress-day-kcal"
          lang={lang}
          label={tr(lang, 'progress.kcal')}
          value={meals.length === 0 ? null : int(kcal)}
          unit={tr(lang, 'unit.kcal')}
          series={inOrder(kcalWeek)}
          total={7}
          onPress={() => onOpen?.('nutrition')}
        />
      </View>
      <View style={{ flexGrow: 1, flexDirection: 'row', gap: 10 }}>
        <Tile
          testID="progress-day-sets"
          lang={lang}
          label={tr(lang, 'progress.sets')}
          value={setsToday === 0 ? null : int(setsToday)}
          unit={tr(lang, 'unit.sets')}
          series={inOrder(setsWeek)}
          total={7}
          onPress={() => onOpen?.('workout')}
        />
        <Tile
          testID="progress-day-weight"
          lang={lang}
          label={tr(lang, 'progress.weight')}
          value={latestWeight === null ? null : dec(latestWeight, 1)}
          unit={tr(lang, 'unit.kg')}
          series={inOrder(weightWeek)}
          total={7}
          onPress={() => onOpen?.('profile')}
        />
      </View>
      <SourceLine>{tr(lang, 'progress.daySource')}</SourceLine>
    </View>
  );
}

/** أسبوع and شهر share the same two charts; only the buckets and the labels differ. */
function BucketsView({ range }: { range: 'week' | 'month' }) {
  const t = useTokens();
  const lang = useLang();
  const series = useStepsSeries(range, lang);
  /* «شهر» is the calendar month, so the nights behind it are the days of this month
     that have passed - not a rolling 28 that would spill into the month before */
  const monthDays = new Date().getDate();
  const sleep = useSleepSeries(range === 'week' ? 7 : monthDays, lang);
  const waterHistory = useWaterHistory();
  const weightHistory = useWeightHistory();

  /* oldest first: in Arabic the chart reads right to left, oldest at the right */
  const buckets = inOrder(series.buckets);
  const values = buckets.map((b) => b.value ?? 0);
  const missing = buckets.map((b) => b.value === null);
  const labels = buckets.map((b) => b.label);

  /* water per bucket, from the app's own log: a bucket nobody logged is a gap */
  const waterValues: number[] = [];
  const waterMissing: boolean[] = [];
  for (let i = 0; i < buckets.length; i += 1) {
    let sum = 0;
    let n = 0;
    /* the bucket's own days, so a week that starts on the 1st and a week that is
       three days long both add up the days that are really inside them */
    const keys = series.bucketDays[i] ?? [];
    for (const key of keys) {
      const v = waterHistory[key];
      if (typeof v === 'number' && v > 0) {
        sum += v;
        n += 1;
      }
    }
    /* litres per day: «أسبوع» draws one day per bar, so «شهر» draws the mean day of
       each week rather than a weekly total in the same slot */
    waterValues.push(n ? Math.round((sum / n) / 100) / 10 : 0);
    waterMissing.push(n === 0);
  }

  /* the nights behind each bar: one night in «أسبوع», the mean night of the week in
     «شهر», found by date so a short last week averages only its own nights */
  const sleepByDay = new Map<string, number | null>();
  sleep.keys.forEach((k, i) => sleepByDay.set(k, sleep.values[i] ?? null));
  const sleepBuckets: (number | null)[] = buckets.map((_, i) => {
    const keys = series.bucketDays[i] ?? [];
    const measured = keys.map((k) => sleepByDay.get(k)).filter((v): v is number => typeof v === 'number');
    return measured.length ? measured.reduce((a, b) => a + b, 0) / measured.length : null;
  });
  const sleepLabels = range === 'week' ? inOrder(sleep.labels) : labels;

  const weightKeys = Object.keys(weightHistory).sort();
  /* the same window the chart covers: seven days back, or the 1st of this month */
  const cutoff = new Date();
  if (range === 'week') cutoff.setDate(cutoff.getDate() - 7);
  else cutoff.setDate(1);
  const cutoffKey = `${cutoff.getFullYear()}-${`${cutoff.getMonth() + 1}`.padStart(2, '0')}-${`${cutoff.getDate()}`.padStart(2, '0')}`;
  const inRange = weightKeys.filter((k) => k >= cutoffKey);
  const delta = inRange.length >= 2 ? weightHistory[inRange[inRange.length - 1]] - weightHistory[inRange[0]] : null;
  const latest = weightKeys.length ? weightHistory[weightKeys[weightKeys.length - 1]] : null;

  /* Water and weight come from his own log, not from Health Connect: they stay on
     screen even when the phone is blocking the step history, so a blocked screen
     is still a screen and not one card over a blank page. */
  const logCards = (
    <>
        {waterMissing.every((m) => m) && latest === null ? (
          /* nothing logged in the range at all: one quiet line, not two empty cards */
          <Card testID="progress-log-empty">
            <Caption>{tr(lang, 'progress.logNone')}</Caption>
          </Card>
        ) : null}

        {waterMissing.every((m) => m) ? null : (
          <Card testID="progress-water">
            <View style={{ gap: 10 }}>
              <CardTitle>{tr(lang, 'progress.water')}</CardTitle>
              <BarStrip
                values={waterValues}
                labels={labels}
                missing={waterMissing}
                height={72}
                accentIndex={null}
                format={(v) => `${dec(v, 1)} ${tr(lang, 'unit.liter')}`}
              />
              <Caption>
                {tr(lang, 'progress.coveredDays', {
                  a: int(waterMissing.filter((m) => !m).length),
                  b: int(waterMissing.length),
                })}
              </Caption>
            </View>
          </Card>
        )}

        {latest === null ? null : (
          <Card testID="progress-weight">
            <View style={{ gap: 6 }}>
              <CardTitle>{tr(lang, 'progress.weight')}</CardTitle>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
                <Num size={t.type.title}>{dec(latest, 1)}</Num>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{tr(lang, 'unit.kg')}</Text>
                <View style={{ flex: 1 }} />
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>
                  {delta === null
                    ? tr(lang, 'progress.none')
                    : `${delta > 0 ? '+' : delta < 0 ? '−' : ''}${dec(Math.abs(delta), 1)} ${tr(lang, 'unit.kg')}`}
                </Text>
              </View>
            </View>
          </Card>
        )}
    </>
  );

  if (series.status === 'needs-permission' || series.status === 'unsupported' || series.status === 'error') {
    return (
      <View style={{ gap: 10, flexGrow: 1 }}>
        <PermissionCard status={series.status} onRetry={series.reload} />
        {logCards}
      </View>
    );
  }

  return (
    <View style={{ gap: 10, flexGrow: 1 }}>
      <StepsCard
        buckets={values}
        labels={labels}
        missing={missing}
        measured={series.measured}
        unitsMeasured={series.unitsMeasured}
        unitsTotal={series.unitsTotal}
        unit={series.unit}
        avg={series.avg}
        avgKey="progress.avgDay"
        accentIndex={range === 'week' ? undefined : null}
        printToday={range === 'week'}
        printAll
        chartHeight={range === 'week' ? 230 : 210}
      />

      <Card testID="progress-sleep">
        <View style={{ gap: 8 }}>
          <CardTitle>{tr(lang, 'progress.sleepNight')}</CardTitle>
          {sleep.avg === null ? (
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim, textAlign: 'right' }}>
              {tr(lang, 'progress.noData')}
            </Text>
          ) : (
            <>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
                <Num size={t.type.title}>{dec(sleep.avg, 1)}</Num>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{tr(lang, 'progress.hour')}</Text>
                <View style={{ flex: 1 }} />
                <Caption>{tr(lang, 'progress.nights', { a: int(sleep.measured) })}</Caption>
              </View>
              {/* a week of nights is bars: seven slots side by side read at a glance.
                  A month of weekly means is a line, because the nights differ by
                  half an hour and bars from zero would all look the same height */}
              {range === 'week' ? (
                <>
                <BarStrip
                  values={sleepBuckets.map((v) => v ?? 0)}
                  labels={sleepLabels}
                  missing={sleepBuckets.map((v) => v === null)}
                  height={70}
                  accentIndex={null}
                  printToday={false}
                  printAll
                  /* the same dashed mean «شهر» و«سنة» carry. Its name goes on the
                     caption line here, not on the rule: on seven narrow bars the
                     on-chart label landed on a bar's own value */
                  average={sleep.avg ?? undefined}
                  format={(v) => `${dec(v, 1)}`}
                />
                {sleep.avg === null ? null : (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Caption>{`${tr(lang, 'progress.avg')} ${dec(sleep.avg, 1)} ${tr(lang, 'progress.hour')}`}</Caption>
                  </View>
                )}
                </>
              ) : (
                <SleepLine values={sleepBuckets} labels={sleepLabels} height={78} format={(v) => dec(v, 1)} />
              )}
            </>
          )}
        </View>
      </Card>

      {logCards}
      <SourceLine>{tr(lang, 'progress.daySource')}</SourceLine>
    </View>
  );
}

function PermissionCard({ status, onRetry }: { status: 'needs-permission' | 'unsupported' | 'error'; onRetry: () => void }) {
  const t = useTokens();
  const lang = useLang();
  const [busy, setBusy] = React.useState(false);
  return (
    <Card testID="progress-permission">
      <View style={{ gap: 10 }}>
        <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.bodyLg, color: t.color.text, textAlign: 'right' }}>
          {status === 'unsupported' ? tr(lang, 'steps.unsupportedTitle') : tr(lang, 'steps.notConnected')}
        </Text>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted, textAlign: 'right' }}>
          {status === 'unsupported' ? tr(lang, 'steps.unsupportedBody') : tr(lang, 'progress.permBody')}
        </Text>
        {status !== 'unsupported' ? (
          <PrimaryButton
            label={busy ? tr(lang, 'steps.connecting') : tr(lang, 'steps.connect')}
            disabled={busy}
            onPress={async () => {
              setBusy(true);
              await askForSteps();
              setBusy(false);
              onRetry();
            }}
          />
        ) : null}
      </View>
    </Card>
  );
}

/**
 * سنة: Health Connect only, and only once it can be covered.
 *
 * Two things stand between the person and a chart: the history permission (records
 * older than 30 days need it, and Health Connect asks them for it) and enough months
 * on record to be worth drawing. Neither is papered over with a flat line.
 */
function YearView() {
  const t = useTokens();
  const lang = useLang();
  const series = useStepsSeries('year', lang);
  const extras = useYearExtras(series.status === 'granted');
  const [asked, setAsked] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  if (series.status === 'loading') {
    return (
      <Card testID="progress-year-loading">
        <Caption>{tr(lang, 'progress.loading')}</Caption>
      </Card>
    );
  }

  if (series.status === 'needs-permission' || series.status === 'unsupported') {
    return <PermissionCard status={series.status} onRetry={series.reload} />;
  }

  if (series.status === 'history-needed') {
    return (
      <Card testID="progress-year-gate">
        <View style={{ gap: 12 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.bodyLg, color: t.color.text, textAlign: 'right' }}>
            {asked ? tr(lang, 'progress.yearDenied') : tr(lang, 'progress.yearGateTitle')}
          </Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted, textAlign: 'right', lineHeight: t.type.caption * t.leading.snug }}>
            {tr(lang, 'progress.yearGateBody')}
          </Text>
          {asked ? (
            <OutlineButton
              testID="progress-year-settings"
              label={tr(lang, 'progress.openSettings')}
              onPress={() => {
                try {
                  Linking.openSettings();
                } catch {
                  /* a phone without a settings route keeps the line above */
                }
              }}
            />
          ) : (
            <PrimaryButton
              testID="progress-year-allow"
              label={busy ? tr(lang, 'steps.connecting') : tr(lang, 'progress.yearAllow')}
              disabled={busy}
              onPress={async () => {
                setBusy(true);
                await askForHistory();
                setBusy(false);
                setAsked(true);
                series.reload();
              }}
            />
          )}
        </View>
      </Card>
    );
  }

  if (series.status === 'thin') {
    return (
      <Card testID="progress-year-thin">
        <View style={{ gap: 8 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.bodyLg, color: t.color.text, textAlign: 'right' }}>
            {tr(lang, 'progress.yearThin')}
          </Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted, textAlign: 'right' }}>
            {tr(lang, 'progress.yearThinBody')}
          </Text>
          <Caption>
            {tr(lang, 'progress.coveredMonths', { a: int(series.unitsMeasured), b: int(series.unitsTotal) })}
          </Caption>
        </View>
      </Card>
    );
  }

  const buckets = inOrder(series.buckets);
  const weightDelta = extras.weightFrom !== null && extras.weightTo !== null ? extras.weightTo - extras.weightFrom : null;

  return (
    <View style={{ gap: 10, flexGrow: 1 }}>
      <StepsCard
        buckets={buckets.map((b) => b.value ?? 0)}
        labels={buckets.map((b) => b.label)}
        missing={buckets.map((b) => b.value === null)}
        measured={series.measured}
        unitsMeasured={series.unitsMeasured}
        unitsTotal={series.unitsTotal}
        unit="month"
        avg={series.avg}
        avgKey="progress.avgMonth"
        accentIndex={null}
        printToday={false}
        /*
         * Twelve columns are ~46pt wide: a six-figure month total cannot sit inside
         * one, and horizontal it would collide with its neighbour. Above the column
         * and turned on its side, every month gets its figure and the columns keep
         * their own width.
         */
        aboveAll
        aboveRotate
        aboveSize={9}
        chartHeight={190}
      />
      <SourceLine>
        {series.first ? tr(lang, 'progress.fromStartWith', { m: monthName(lang, series.first) }) : tr(lang, 'progress.fromStart')}
      </SourceLine>

      <Card testID="progress-year-sleep">
        <View style={{ gap: 6 }}>
          <CardTitle>{tr(lang, 'progress.sleepNight')}</CardTitle>
          {extras.sleepAvg === null ? (
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim, textAlign: 'right' }}>
              {tr(lang, 'progress.noData')}
            </Text>
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
              <Num size={t.type.title}>{dec(extras.sleepAvg, 1)}</Num>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{tr(lang, 'progress.hour')}</Text>
              <View style={{ flex: 1 }} />
              <Caption>{tr(lang, 'progress.nights', { a: int(extras.sleepNights) })}</Caption>
            </View>
          )}
          {/* twelve monthly means: a line from the lowest night to the highest, so a
              quarter of an hour between two months is visible instead of flattened */}
          {extras.sleepSeries.some((v) => v !== null) ? (
            <SleepLine
              values={extras.sleepSeries}
              labels={extras.sleepMonths.map((m) => monthLabel(lang, m))}
              height={92}
              format={(v) => dec(v, 1)}
            />
          ) : null}
        </View>
      </Card>

      <Card testID="progress-year-weight">
        <View style={{ gap: 6 }}>
          <CardTitle>{tr(lang, 'progress.weight')}</CardTitle>
          {extras.weightFrom === null || extras.weightTo === null ? (
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim, textAlign: 'right' }}>
              {tr(lang, 'progress.noData')}
            </Text>
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
              <Num size={t.type.title}>{dec(extras.weightTo, 1)}</Num>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{tr(lang, 'unit.kg')}</Text>
              <View style={{ flex: 1 }} />
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>
                {weightDelta === null
                  ? tr(lang, 'progress.none')
                  : `${weightDelta > 0 ? '+' : weightDelta < 0 ? '−' : ''}${dec(Math.abs(weightDelta), 1)} ${tr(lang, 'unit.kg')}`}
              </Text>
            </View>
          )}
        </View>
      </Card>
      <SourceLine>{tr(lang, 'progress.daySource')}</SourceLine>
    </View>
  );
}

export function ProgressScreen({ onOpen }: { onOpen?: (screen: ScreenName) => void } = {}) {
  const t = useTokens();
  const lang = useLang();
  const inset = useTabBarInset();
  const [range, setRange] = React.useState<Range>('day');

  return (
    <ScrollView
      testID="progress-screen"
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: inset + 16, flexGrow: 1 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ gap: 12, flexGrow: 1 }}>
        <Text style={{ fontFamily: t.fonts.bodyBold, fontSize: t.type.title, color: t.color.text, textAlign: 'right' }}>
          {tr(lang, 'progress.title')}
        </Text>
        <RangeSwitch value={range} onChange={setRange} />
        {range === 'day' ? <DayView onOpen={onOpen} /> : null}
        {range === 'week' || range === 'month' ? <BucketsView range={range} /> : null}
        {range === 'year' ? <YearView /> : null}
      </View>
    </ScrollView>
  );
}
