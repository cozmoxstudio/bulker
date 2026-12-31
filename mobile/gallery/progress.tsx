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
import { Linking, ScrollView, View, Text, Pressable } from 'react-native';
import { useTokens } from '../lib/theme/ThemeProvider';
import { useTabBarInset } from '../lib/theme/insets';
import { num, formatInt } from '../lib/i18n/format';
import { BarStrip, GhostButton, PrimaryButton, Num } from '../lib/index';
import { askForHistory, askForSteps } from './health';
import { useLang } from './lang';
import { t as tr } from '../lib/i18n/strings';
import {
  useMeals, mealTotals, useWater, waterMlTotal, useWeightHistory, useSetsToday, setsDoneTotal,
  useProfile, useWaterHistory, waterTargetFor,
} from './store';
import { useStepsSeries, useTodayNumbers, useYearExtras, monthName, type Range } from './progress-data';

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
}) {
  const t = useTokens();
  const lang = useLang();
  return (
    <Card testID="progress-steps">
      <View style={{ gap: 10 }}>
        <CardTitle aside={<Caption>{tr(lang, 'steps.fromHealth')}</Caption>}>{tr(lang, 'progress.steps')}</CardTitle>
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
              height={112}
              accentIndex={accentIndex}
              printToday={printToday}
            />
            <Coverage measured={unitsMeasured} total={unitsTotal} unit={unit} avg={avg} avgKey={avgKey} />
          </>
        )}
      </View>
    </Card>
  );
}

/** يوم: today's six numbers, each either measured or plainly absent. */
function DayView() {
  const t = useTokens();
  const lang = useLang();
  const today = useTodayNumbers();
  const [profile] = useProfile();
  const meals = useMeals();
  const water = useWater();
  const weightHistory = useWeightHistory();
  const sets = useSetsToday();

  const target = waterTargetFor(profile);
  const ml = waterMlTotal(water);
  const kcal = mealTotals(meals).kcal;
  const setsToday = setsDoneTotal(sets);
  const weightKeys = Object.keys(weightHistory).sort();
  const latestWeight = weightKeys.length ? weightHistory[weightKeys[weightKeys.length - 1]] : profile.weightKg ?? null;

  return (
    <View style={{ gap: 10 }}>
      <Card testID="progress-day">
        <View style={{ gap: 8 }}>
          <CardTitle>{tr(lang, 'progress.today')}</CardTitle>
          <Row testID="progress-day-steps" label={tr(lang, 'progress.steps')} value={today.steps === null ? null : int(today.steps)} unit={tr(lang, 'progress.step')} />
          <Row testID="progress-day-sleep" label={tr(lang, 'progress.sleep')} value={today.sleep === null ? null : dec(today.sleep, 1)} unit={tr(lang, 'progress.hour')} />
          <Row
            testID="progress-day-water"
            label={tr(lang, 'progress.water')}
            value={water.length === 0 ? null : dec(ml / 1000, 1)}
            unit={`${tr(lang, 'unit.of')} ${dec(target / 1000, 0)} ${tr(lang, 'unit.liter')}`}
          />
          <Row testID="progress-day-kcal" label={tr(lang, 'progress.kcal')} value={meals.length === 0 ? null : int(kcal)} unit={tr(lang, 'unit.kcal')} />
          <Row testID="progress-day-sets" label={tr(lang, 'progress.sets')} value={setsToday === 0 ? null : int(setsToday)} unit={tr(lang, 'unit.sets')} />
          <Row testID="progress-day-weight" label={tr(lang, 'progress.weight')} value={latestWeight === null ? null : dec(latestWeight, 1)} unit={tr(lang, 'unit.kg')} />
        </View>
      </Card>
      <Caption>{tr(lang, 'progress.daySource')}</Caption>
    </View>
  );
}

/** أسبوع and شهر share the same two charts; only the buckets and the labels differ. */
function BucketsView({ range }: { range: 'week' | 'month' }) {
  const t = useTokens();
  const lang = useLang();
  const series = useStepsSeries(range, lang);
  const waterHistory = useWaterHistory();
  const weightHistory = useWeightHistory();

  const buckets = series.buckets;
  const values = buckets.map((b) => b.value ?? 0);
  const missing = buckets.map((b) => b.value === null);
  const labels = buckets.map((b) => b.label);

  /* water per bucket, from the app's own log: a bucket nobody logged is a gap */
  const waterValues: number[] = [];
  const waterMissing: boolean[] = [];
  for (let i = 0; i < buckets.length; i += 1) {
    let sum = 0;
    let n = 0;
    const span = range === 'week' ? 1 : 7;
    for (let k = 0; k < span; k += 1) {
      const d = new Date();
      d.setDate(d.getDate() - (buckets.length - 1 - i) * span - k);
      const key = `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`;
      const v = waterHistory[key];
      if (typeof v === 'number' && v > 0) {
        sum += v;
        n += 1;
      }
    }
    waterValues.push(Math.round(sum / 1000));
    waterMissing.push(n === 0);
  }

  const weightKeys = Object.keys(weightHistory).sort();
  const from = range === 'week' ? 7 : 28;
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - from);
  const cutoffKey = `${cutoff.getFullYear()}-${`${cutoff.getMonth() + 1}`.padStart(2, '0')}-${`${cutoff.getDate()}`.padStart(2, '0')}`;
  const inRange = weightKeys.filter((k) => k >= cutoffKey);
  const delta = inRange.length >= 2 ? weightHistory[inRange[inRange.length - 1]] - weightHistory[inRange[0]] : null;
  const latest = weightKeys.length ? weightHistory[weightKeys[weightKeys.length - 1]] : null;

  if (series.status === 'needs-permission' || series.status === 'unsupported' || series.status === 'error') {
    return <PermissionCard status={series.status} onRetry={series.reload} />;
  }

  return (
    <View style={{ gap: 10 }}>
      <StepsCard
        buckets={values}
        labels={labels}
        missing={missing}
        measured={series.measured}
        unitsMeasured={series.unitsMeasured}
        unitsTotal={series.unitsTotal}
        unit={series.unit}
        avg={series.avg}
        avgKey={range === 'week' ? 'progress.avgDay' : 'progress.avgWeek'}
        accentIndex={range === 'week' ? undefined : null}
        printToday={range === 'week'}
      />

      {waterMissing.every((m) => m) && latest === null ? (
        /* nothing logged in the range at all: one quiet line, not two empty cards */
        <Card testID="progress-log-empty">
          <Caption>{tr(lang, 'progress.logNone')}</Caption>
        </Card>
      ) : null}

      {waterMissing.every((m) => m) ? null : (
        <Card testID="progress-water">
          <View style={{ gap: 10 }}>
            <CardTitle aside={<Caption>{tr(lang, 'progress.fromLog')}</Caption>}>{tr(lang, 'progress.water')}</CardTitle>
            <BarStrip
              values={waterValues}
              labels={labels}
              missing={waterMissing}
              height={72}
              accentIndex={null}
              format={(v) => `${int(v)} ${tr(lang, 'unit.liter')}`}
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
            <CardTitle aside={<Caption>{tr(lang, 'progress.fromLog')}</Caption>}>{tr(lang, 'progress.weight')}</CardTitle>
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
            <GhostButton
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

  const buckets = series.buckets;
  const weightDelta = extras.weightFrom !== null && extras.weightTo !== null ? extras.weightTo - extras.weightFrom : null;

  return (
    <View style={{ gap: 10 }}>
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
      />
      <Caption>
        {series.first ? tr(lang, 'progress.fromStartWith', { m: monthName(lang, series.first) }) : tr(lang, 'progress.fromStart')}
      </Caption>

      <Card testID="progress-year-sleep">
        <View style={{ gap: 6 }}>
          <CardTitle aside={<Caption>{tr(lang, 'steps.fromHealth')}</Caption>}>{tr(lang, 'progress.sleepNight')}</CardTitle>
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
        </View>
      </Card>

      <Card testID="progress-year-weight">
        <View style={{ gap: 6 }}>
          <CardTitle aside={<Caption>{tr(lang, 'steps.fromHealth')}</Caption>}>{tr(lang, 'progress.weight')}</CardTitle>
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
    </View>
  );
}

export function ProgressScreen() {
  const t = useTokens();
  const lang = useLang();
  const inset = useTabBarInset();
  const [range, setRange] = React.useState<Range>('day');

  return (
    <ScrollView
      testID="progress-screen"
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: inset + 16 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ gap: 12 }}>
        <Text style={{ fontFamily: t.fonts.bodyBold, fontSize: t.type.title, color: t.color.text, textAlign: 'right' }}>
          {tr(lang, 'progress.title')}
        </Text>
        <RangeSwitch value={range} onChange={setRange} />
        {range === 'day' ? <DayView /> : null}
        {range === 'week' || range === 'month' ? <BucketsView range={range} /> : null}
        {range === 'year' ? <YearView /> : null}
      </View>
    </ScrollView>
  );
}
