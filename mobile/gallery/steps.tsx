import React from 'react';
import { AppState, ScrollView, View, Text, Pressable } from 'react-native';
import { useTokens } from '../lib/theme/ThemeProvider';
import { useTabBarInset } from '../lib/theme/insets';
import { num, formatInt, countUnit } from '../lib/i18n/format';
import {
  GlassPanel, GlassChip, PrimaryButton, GhostButton, IconButton, BackGlyph, FootprintsIcon, LabeledProgressBar,
  Num, TrendLine,
} from '../lib/index';
import { healthStatus, askForSteps, readStepsWeek, readTodayBuckets, readTodayStepsBoth, readHealthSummary, missingHealthTypes, type HealthStatus, type StepsReading, type HealthSummary } from './health';
import { saveLastReading } from './notify';
import { BarStrip, HourBuckets } from '../lib/index';
import { lastSevenDays } from './measure';
import { useLang } from './lang';
import { useWeightHistory } from './store';
import { seriesFromLog } from './measure';
import { t as tr } from '../lib/i18n/strings';

const WEEKDAY_AR = ['حد', 'اتنين', 'تلات', 'أربع', 'خميس', 'جمعة', 'سبت'];
const WEEKDAY_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const weekdayLabels = (lang: 'ar' | 'en') => (lang === 'ar' ? WEEKDAY_AR : WEEKDAY_EN);

/**
 * الخطوات — the screen behind the steps card, and the permission gate in front of it.
 *
 * Steps are not something the app can count. They come from the phone's own
 * sensor, through Health Connect, so the screen cannot exist before the user
 * grants that access. That is why the gate is a real state of this screen and
 * not a modal on top of it: with no permission there is nothing to show, and
 * saying so is the honest screen.
 *
 * `StepsGate` is the state with no permission. `StepsScreen` is the state after
 * it: today's number, the same 7 days the card shows, and where they came from.
 */

const int = (v: number) => formatInt(v);
const dec = (v: number, d = 1) => num(v.toFixed(d));

function Header({ onBack }: { onBack?: () => void }) {
  const t = useTokens();
  const lang = useLang();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 40 }}>
      <IconButton testID="back" label={tr(lang, 'action.back')} size="sm" tone="ghost" icon={<BackGlyph size={14} color={t.color.textMuted} />} onPress={() => onBack?.()} />
      <View style={{ flex: 1, alignItems: 'center', gap: 1 }}>
        <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.bodyLg, color: t.color.text }}>{tr(lang, 'steps.title')}</Text>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{tr(lang, 'steps.fromHealth')}</Text>
      </View>
      <View style={{ width: 32 }} />
    </View>
  );
}

/** No permission yet: say what is needed and why, and offer the two honest choices. */
export function StepsGate({ onBack, onAllow }: { onBack?: () => void; onAllow?: () => void } = {}) {
  const t = useTokens();
  const lang = useLang();
  return (
    <ScrollView
      testID="steps-screen"
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 40, flexGrow: 1 }}
      showsVerticalScrollIndicator={false}
    >
      <Header onBack={onBack} />
      {/* even space between the four things, so nothing pools at the bottom */}
      <View style={{ flex: 1, justifyContent: 'space-evenly' }}>
        <View style={{ alignItems: 'center', gap: 16 }}>
          <View
            style={{
              width: 84, height: 84, borderRadius: 42,
              alignItems: 'center', justifyContent: 'center',
              backgroundColor: t.color.accentSoft, borderWidth: 1, borderColor: t.color.accentLine,
            }}
          >
            <FootprintsIcon size={34} color={t.color.accent} />
          </View>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.title, color: t.color.text, textAlign: 'center' }}>
            {tr(lang, 'steps.permTitle')}
          </Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.bodyLg, color: t.color.textMuted, textAlign: 'center', lineHeight: t.type.bodyLg * t.leading.snug, paddingHorizontal: 4 }}>
            {tr(lang, 'steps.permBody')}
          </Text>
        </View>

        <GlassPanel padding="xl" intensity={45}>
          <View style={{ gap: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>{tr(lang, 'steps.willRead')}</Text>
              <View style={{ flex: 1 }} />
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.text }}>{tr(lang, 'steps.willReadValue')}</Text>
            </View>
            <View style={{ height: 1, backgroundColor: t.color.line }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>{tr(lang, 'steps.wontRead')}</Text>
              <View style={{ flex: 1 }} />
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.text }}>{tr(lang, 'steps.wontReadValue')}</Text>
            </View>
          </View>
        </GlassPanel>

        <View style={{ gap: 10 }}>
          <PrimaryButton label={tr(lang, 'steps.allow')} fullWidth onPress={() => onAllow?.()} />
          <GhostButton label={tr(lang, 'steps.notNow')} onPress={() => onBack?.()} />
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim, textAlign: 'center', lineHeight: t.type.micro * t.leading.normal, paddingTop: 6 }}>
            {tr(lang, 'steps.permNote')}
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

/** Two-hour bucket labels, 00:00 → 22:00; the values come from the phone. */
/* bucket 0 is 00:00-02:00, so the labels have to start at midnight, not at 6am */
const HOUR_AR = ['12ص', '2ص', '4ص', '6ص', '8ص', '10ص', '12م', '2م', '4م', '6م', '8م', '10م'];
const HOUR_EN = ['12a', '2a', '4a', '6a', '8a', '10a', '12p', '2p', '4p', '6p', '8p', '10p'];
const hourLabels = (lang: 'ar' | 'en') => (lang === 'ar' ? HOUR_AR : HOUR_EN);

/** One line of the phone's own numbers: what it is on one side, the value on the other. */
function ReadingRow({ label, value }: { label: string; value: string }) {
  const t = useTokens();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingVertical: 3 }}>
      <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{label}</Text>
      <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.caption, color: t.color.text }}>{value}</Text>
    </View>
  );
}

/** Today as YYYY-MM-DD, the day the saved reading belongs to. */
const dayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`;
};


/**
 * تقدم الوزن — the curve, on the screen his steps live on.
 *
 * Drawn from the weights he saved and nothing else. With fewer than two readings
 * on two different days there is no curve, so the card says what it is missing
 * instead of drawing a line through one point; and when there is a curve it
 * carries the direction and the span, because a last weight alone is not progress.
 */
function WeightProgressCard() {
  const t = useTokens();
  const lang = useLang();
  const history = useWeightHistory();
  const series = seriesFromLog(history, 1);
  const points = series.measured;
  const dates = Object.keys(history).sort();
  const caption = { fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim } as const;

  const title = (
    <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>{tr(lang, 'steps.weightProgress')}</Text>
  );

  if (points.length < 2 || dates.length < 2) {
    const latest = dates.length ? history[dates[dates.length - 1]] : null;
    return (
      <GlassPanel padding="lg" intensity={45} style={{ marginTop: 16 }}>
        <View style={{ gap: 6 }}>
          {title}
          {latest !== null ? (
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
              <Num size={25}>{num(latest.toFixed(1))}</Num>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim }}>{tr(lang, 'unit.kg')}</Text>
            </View>
          ) : null}
          <Text style={caption}>{tr(lang, 'home.weightNeedSecond')}</Text>
        </View>
      </GlassPanel>
    );
  }

  const first = points[0];
  const last = points[points.length - 1];
  const delta = last - first;
  const trend = Math.abs(delta) < 0.2 ? tr(lang, 'steps.weightFlat') : delta < 0 ? tr(lang, 'steps.weightDown') : tr(lang, 'steps.weightUp');
  const days = Math.max(1, Math.round((new Date(dates[dates.length - 1]).getTime() - new Date(dates[0]).getTime()) / 86400000));

  return (
    <GlassPanel padding="lg" intensity={45} style={{ marginTop: 16 }}>
      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
          {title}
          <Text style={caption}>{tr(lang, 'home.readingsLogged', { n: formatInt(points.length), unit: countUnit(lang, points.length, 'readings') })}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
          <Num size={25}>{num(last.toFixed(1))}</Num>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim }}>{tr(lang, 'unit.kg')}</Text>
          <View style={{ flex: 1 }} />
          <Text style={{ fontFamily: t.fonts.bodyMedium, fontSize: t.type.caption, color: t.color.text }}>
            {trend} · {`${num(Math.abs(delta).toFixed(1))} ${tr(lang, 'unit.kg')}`}
          </Text>
        </View>
        <TrendLine values={points} start={first} height={58} showValue={false} caption="" />
        <Text style={caption}>{tr(lang, 'steps.weightSpan', { n: formatInt(days), unit: countUnit(lang, days, 'days') })}</Text>
      </View>
    </GlassPanel>
  );
}

export function StepsScreen({ onBack }: { onBack?: () => void } = {}) {
  const t = useTokens();
  const lang = useLang();
  const tabBarInset = useTabBarInset();
  /*
   * The numbers on this screen come from the phone, or the screen says it has none.
   * It used to draw a sample week (7,420 today) as if it were his, which is exactly
   * the "وهمي" he called out. The week array below is only ever the real read.
   */
  const [status, setStatus] = React.useState<HealthStatus>('unsupported');
  const [week, setWeek] = React.useState<(number | null)[] | null>(null);
  const [buckets, setBuckets] = React.useState<number[] | null>(null);
  const [busy, setBusy] = React.useState(false);
  /* The same day counted twice: every record summed, and the records merged where
     they overlap. Two sources double-counting is visible here instead of hidden. */
  const [both, setBoth] = React.useState<StepsReading | null>(null);
  /* everything else the phone measures, read in the same pass as the steps */
  const [health, setHealth] = React.useState<HealthSummary | null>(null);
  /* the types this phone has not allowed, by name, so nothing disappears in silence */
  const [missing, setMissing] = React.useState<string[]>([]);

  /**
   * One read of everything, with the numbers swapped in quietly.
   *
   * Nothing here resets the scroll or blanks a row first: a refresh that flashes
   * is worse than a number a minute old.
   */
  const refresh = React.useCallback(async (announce: boolean) => {
    const s = await healthStatus();
    if (announce) setStatus(s);
    if (s !== 'granted') return;
    const days = await readStepsWeek(7);
    const hours = await readTodayBuckets();
    const reading = await readTodayStepsBoth();
    const summary = await readHealthSummary();
    if (days.length) setWeek(days);
    setBuckets(hours);
    setBoth(reading);
    setHealth(summary);
    /* what a reminder may quote later, on this device only: the same merged
       number the screen shows, never the raw sum that double-counts two sources */
    void saveLastReading({
      day: dayKey(),
      steps: reading ? reading.deduped : days.length ? days[days.length - 1] : null,
      waterMl: summary.waterMl,
    });
  }, []);

  React.useEffect(() => {
    void missingHealthTypes().then(setMissing);
    void refresh(true);
    /* the screen is open: read again when the app comes back, and every 45s while
       it stays open. Nothing runs in the background - Health Connect closes that
       door, and polling behind a closed app is a battery bill for no number. */
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') void refresh(false);
    });
    const timer = setInterval(() => { void refresh(false); }, 45_000);
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, [refresh]);

  const connect = async () => {
    setBusy(true);
    const s = await askForSteps();
    setStatus(s);
    setMissing(await missingHealthTypes());
    if (s === 'granted') await refresh(false);
    setBusy(false);
  };

  if (status !== 'granted' || !week) {
    return (
      <ScrollView testID="steps-screen" style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: tabBarInset + 16, flexGrow: 1 }} showsVerticalScrollIndicator={false}>
        <Header onBack={onBack} />
        <GlassPanel padding="lg" intensity={55} style={{ marginTop: 16 }}>
          <View style={{ gap: 10 }}>
            <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.body, color: t.color.text }}>
              {status === 'unsupported' ? tr(lang, 'steps.unsupportedTitle') : tr(lang, 'steps.notConnected')}
            </Text>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted, lineHeight: t.type.caption * t.leading.normal }}>
              {status === 'unsupported'
                ? tr(lang, 'steps.unsupportedBody')
                : tr(lang, 'steps.connectBody')}
            </Text>
            {status !== 'unsupported' ? <PrimaryButton label={busy ? tr(lang, 'steps.connecting') : tr(lang, 'steps.connect')} onPress={connect} disabled={busy} /> : null}
          </View>
        </GlassPanel>
      </ScrollView>
    );
  }

  /* Only the days the phone has a record for: a missing day is not a zero day. */
  const measured = week.filter((v): v is number => v !== null && Number.isFinite(v));
  const weekLabels = lastSevenDays().map((d) => weekdayLabels(lang)[d.getDay()]);
  const today = week[week.length - 1];
  const best = measured.length ? Math.max(...measured) : null;
  const avg = measured.length ? Math.round(measured.reduce((a, b) => a + b, 0) / measured.length) : null;
  const worst = measured.length ? Math.min(...measured) : null;

  return (
    <ScrollView
      testID="steps-screen"
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: tabBarInset + 16, flexGrow: 1 }}
      showsVerticalScrollIndicator={false}
    >
      <Header onBack={onBack} />

      <GlassPanel padding="lg" intensity={55} style={{ marginTop: 12 }}>
        <View style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>{tr(lang, 'steps.today')}</Text>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim }}>
              {measured.length === 0 ? tr(lang, 'steps.noReadings') : tr(lang, 'home.daysMeasured', { n: int(measured.length) })}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
            {today === null ? (
              <Text style={{ fontFamily: t.fonts.bodyBold, fontSize: t.type.bodyLg, color: t.color.textMuted }}>{tr(lang, 'home.todayPending')}</Text>
            ) : (
              <>
                <Num size={34}>{int(today)}</Num>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim }}>{tr(lang, 'home.stepsToday')}</Text>
              </>
            )}
          </View>
        </View>
      </GlassPanel>

      {/* one day, one number. The card used to show the raw sum next to the merged
          one; now that every screen reads the merged figure, two numbers for the
          same day is exactly the confusion this fix is for. What is left is the
          one thing the raw sum still knows: another app wrote the same walk. */}
      {both && both.raw !== both.deduped ? (
        <GlassPanel testID="steps-merged" padding="lg" intensity={45} style={{ marginTop: 12 }}>
          <View style={{ gap: 6 }}>
            <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.caption, color: t.color.text }}>{tr(lang, 'steps.mergedTitle')}</Text>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim, lineHeight: t.type.microSm * t.leading.normal }}>
              {tr(lang, 'steps.overlap', { n: int(both.records), unit: countUnit(lang, both.records, 'records'), d: int(both.raw - both.deduped), dunit: countUnit(lang, both.raw - both.deduped, 'steps') })}
            </Text>
          </View>
        </GlassPanel>
      ) : null}

      {/* the seven days the card summarises */}
      <View style={{ marginTop: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 2, marginBottom: 10 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.body, color: t.color.text }}>{tr(lang, 'steps.last7')}</Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{tr(lang, 'steps.perDay')}</Text>
        </View>
        <GlassPanel padding="lg" intensity={45}>
          <View style={{ gap: 8 }}>
            {measured.length === 0 ? (
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted, lineHeight: t.type.caption * t.leading.normal }}>
                {tr(lang, 'steps.emptyWeek')}
              </Text>
            ) : (
            <View testID="steps-week-bars">
            <BarStrip
              values={week.map((v) => v ?? 0)}
              missing={week.map((v) => v === null)}
              labels={weekLabels}
              height={86}
            />
            </View>
            )}
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
              {tr(lang, 'steps.shortBar')}
            </Text>
            <View style={{ height: 1, backgroundColor: t.color.line, marginTop: 4 }} />
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{tr(lang, 'steps.best')}</Text>
                <Num size={13}>{best === null ? '—' : int(best)}</Num>
              </View>
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{tr(lang, 'steps.average')}</Text>
                <Num size={13}>{avg === null ? '—' : int(avg)}</Num>
              </View>
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{tr(lang, 'steps.worst')}</Text>
                <Num size={13}>{worst === null ? '—' : int(worst)}</Num>
              </View>
            </View>
          </View>
        </GlassPanel>
      </View>

      {/* how the day is spread, so the number is not just one figure */}
      <View style={{ marginTop: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 2, marginBottom: 10 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.body, color: t.color.text }}>{tr(lang, 'steps.byHour')}</Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{tr(lang, 'steps.every2h')}</Text>
        </View>
        <GlassPanel padding="lg" intensity={45}>
          <View style={{ gap: 8 }}>
            {buckets && buckets.some((v) => v > 0) ? (
              <>
                <HourBuckets values={buckets} labels={hourLabels(lang)} peakIndex={buckets.indexOf(Math.max(...buckets))} height={62} />
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
                  {tr(lang, 'steps.peakNote')}
                </Text>
              </>
            ) : (
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim, lineHeight: t.type.micro * t.leading.normal }}>
                {tr(lang, 'steps.emptyHours')}
              </Text>
            )}
          </View>
        </GlassPanel>
      </View>

      {/* what else the phone measured. Only the rows the phone can back up are
          drawn: a type he has not granted, or one with no record, simply is not
          here rather than sitting at zero. */}
      {(missing.length > 0 || (health && (health.sleepHours !== null || health.heartBpm !== null || health.weightKg !== null || health.workouts !== null || health.waterMl !== null || health.kcalActive !== null || health.kcalTotal !== null || health.kcalEaten !== null))) ? (
        <GlassPanel testID="steps-health" padding="lg" intensity={45} style={{ marginTop: 16 }}>
          <View style={{ gap: 2 }}>
            <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.caption, color: t.color.text, marginBottom: 6 }}>{tr(lang, 'hc.title')}</Text>
            {missing.length > 0 ? (
              <View testID="hc-missing" style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <Text style={{ flex: 1, fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textMuted, lineHeight: t.type.microSm * t.leading.normal }}>
                  {tr(lang, 'hc.missing', { n: missing.length, unit: countUnit(lang, missing.length, 'typesBlocked') })}
                </Text>
                <Text
                  testID="hc-allow"
                  onPress={() => { void connect(); }}
                  style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.microSm, color: t.color.accent }}
                >
                  {tr(lang, 'hc.allow')}
                </Text>
              </View>
            ) : null}
            {health && health.sleepHours !== null ? (
              <ReadingRow label={tr(lang, 'hc.sleep')} value={`${num(health.sleepHours.toFixed(1))} ${tr(lang, 'hc.hourUnit')}`} />
            ) : null}
            {health && health.heartBpm !== null ? (
              <ReadingRow label={tr(lang, 'hc.heart')} value={`${formatInt(health.heartBpm)} ${tr(lang, 'hc.bpmUnit')}`} />
            ) : null}
            {health && health.weightKg !== null ? (
              <ReadingRow label={tr(lang, 'hc.weight')} value={`${num(health.weightKg.toFixed(1))} ${tr(lang, 'unit.kg')}`} />
            ) : null}
            {health && health.workouts !== null ? (
              <ReadingRow
                label={tr(lang, 'hc.workouts')}
                value={`${formatInt(health.workouts.sessions)} ${tr(lang, health.workouts.sessions === 1 ? 'hc.sessionOne' : 'hc.sessionUnit')} · ${formatInt(health.workouts.minutes)} ${tr(lang, 'hc.minuteUnit')}`}
              />
            ) : null}
            {health && health.waterMl !== null ? (
              <ReadingRow label={tr(lang, 'hc.water')} value={`${num((health.waterMl / 1000).toFixed(2))} ${tr(lang, 'unit.liter')}`} />
            ) : null}
            {health && health.kcalActive !== null ? (
              <ReadingRow label={tr(lang, 'hc.burnedActive')} value={`${formatInt(health.kcalActive)} ${tr(lang, 'unit.kcal')}`} />
            ) : null}
            {health && health.kcalTotal !== null ? (
              <ReadingRow label={tr(lang, 'hc.burnedTotal')} value={`${formatInt(health.kcalTotal)} ${tr(lang, 'unit.kcal')}`} />
            ) : null}
            {health && health.kcalEaten !== null ? (
              <ReadingRow label={tr(lang, 'hc.eaten')} value={`${formatInt(health.kcalEaten)} ${tr(lang, 'unit.kcal')}`} />
            ) : null}
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim, marginTop: 6, lineHeight: t.type.microSm * t.leading.normal }}>
              {tr(lang, 'hc.readingsNote')}
            </Text>
          </View>
        </GlassPanel>
      ) : null}

      <WeightProgressCard />

      {/* where the number comes from, and what it is not: one more card, one more
          step above it, so it reads as part of the stack instead of glued to it */}
      <GlassPanel padding="lg" intensity={40} style={{ marginTop: 16 }}>
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <FootprintsIcon size={15} color={t.color.textMuted} />
            <Text style={{ fontFamily: t.fonts.bodyMedium, fontSize: t.type.label, color: t.color.text }}>Health Connect</Text>
            <View style={{ flex: 1 }} />
            <GlassChip label={tr(lang, missing.length === 0 ? 'steps.allowed' : 'steps.partial')} />
          </View>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim, lineHeight: t.type.micro * t.leading.normal }}>
            {tr(lang, 'steps.sourceNote')}
          </Text>
        </View>
      </GlassPanel>
    </ScrollView>
  );
}
