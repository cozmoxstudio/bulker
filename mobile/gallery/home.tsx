import React from 'react';
import { View, Text, Image, Pressable, ScrollView } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop, Path, Polyline, Polygon } from 'react-native-svg';
import { useTokens } from '../lib/theme/ThemeProvider';
import { useTabBarInset } from '../lib/theme/insets';
import { num, formatInt, countUnit } from '../lib/i18n/format';
import {
  GlassPanel, GlassTabBar, GlowRing, WeekStrip, StatTile, SectionLabel,
  PlusGlyph, CheckGlyph, DumbbellGlyph, BarStrip, TrendLine, HouseIcon, ClipboardIcon, TrendIcon, PersonIcon, DumbbellIcon, Num, ProgressRing,
} from '../lib/index';
import { weekDaysFor, todayIndex, waterCupMl, waterSegmentsFor, computeTargets, computeWater } from './data';
import { useLang } from './lang';
import { useTodaySession, useNextSession } from './plan-source';
import { requestFocus } from './focus';
import { t as tr } from '../lib/i18n/strings';
import { useProfile, waterTargetFor, useMeals, mealTotals, waterTargetMl, useWater, waterMlTotal, logWater, useSetsToday, setsDoneTotal, usePlanChoice, useWeightHistory, useSetsHistory } from './store';
import { useStepsWeek, seriesFromLog } from './measure';

/**
 * Home.
 *
 * Order follows the Bulker build prompt: today's activity arc first (it is the
 * screen's most important element), then the three trackers that feed it -
 * calories, water, steps - then the week, the weight curve, today's session and
 * the coach. A rest day is a real state of this screen, not a variant drawn
 * afterwards: `mode="rest"` swaps the session card and the arc's workout row.
 *
 * Colour comes from the Brand Style Guide (Cast Iron #1C1F22, Steel Slate
 * #3B4954, Calibration Amber #E06D1F, Chalk White #F4F5F6). The glass, the
 * topographic texture and the depth layers come from the reference image.
 */

const TRACK = 'rgba(244, 245, 246, 0.10)';

/** 7420 -> "7,420"; 82.4 -> "82.4". One place for every number on the screen. */
const int = (v: number) => formatInt(v);

/**
 * «صباح الخير يا محمد» / «مساء الخير يا محمد», from the device clock and the name
 * he gave at first run. No name, no invented one: the greeting stands alone.
 */
function greetingFor(name: string | undefined, lang: 'ar' | 'en'): string {
  const hour = new Date().getHours();
  const part = hour >= 5 && hour < 17 ? tr(lang, 'home.goodMorning') : tr(lang, 'home.goodEvening');
  const who = (name ?? '').trim();
  if (!who) return part;
  return lang === 'ar' ? `${part} يا ${who}` : `${part}, ${who}`;
}

/** YYYY-MM-DD for one day of the Saturday-first week, so a day can be looked up in the logs. */
function dayStampFor(weekIndex: number): string {
  const d = new Date();
  d.setDate(d.getDate() - (todayIndex - weekIndex));
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}
const dec = (v: number, d = 1) => num(v.toFixed(d));

/** A hairline progress track: 3px, the weight of every bar on this screen. */
export function Track({ value, color, height = 3 }: { value: number; color?: string; height?: number }) {
  const t = useTokens();
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: TRACK, overflow: 'hidden' }}>
      {/*
        Anchored to the logical start, not laid out as a row: the row version filled
        from the left while every other bar in the app filled from the right, so the
        same day read as two different things on one screen.
      */}
      <View
        style={{
          position: 'absolute',
          right: 0,
          top: 0,
          bottom: 0,
          width: `${Math.max(0, Math.min(100, Math.round(value * 100)))}%`,
          // same rule as the library bar: a non-zero day is never invisible
          minWidth: value > 0 ? 3 : 0,
          borderRadius: height / 2,
          backgroundColor: color ?? t.color.accent,
        }}
      />
    </View>
  );
}

/** Bell and droplet, drawn here because the library has no glyph for them. */
function BellGlyph({ size = 18, color }: { size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path
        d="M12 3.2a5.3 5.3 0 0 0-5.3 5.3v3.1L5 14.9h14l-1.7-3.3V8.5A5.3 5.3 0 0 0 12 3.2Z"
        stroke={color}
        strokeWidth={1.6}
        fill="none"
        strokeLinejoin="round"
      />
      <Path d="M10.1 17.7a1.9 1.9 0 0 0 3.8 0" stroke={color} strokeWidth={1.6} fill="none" strokeLinecap="round" />
    </Svg>
  );
}

/** Accent quick-add control: one tap logs a fixed amount. */
function QuickAdd({ label, onPress, done, testID }: { label: string; onPress?: () => void; done?: boolean; testID?: string }) {
  const t = useTokens();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      onPress={onPress}
      hitSlop={8}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 3,
        paddingHorizontal: 12,
        height: 44,
        borderRadius: 14,
        backgroundColor: done ? t.color.accent : t.color.accentSoft,
        borderWidth: 1,
        borderColor: t.color.accentLine,
      }}
    >
      {done ? <CheckGlyph size={12} color={t.color.textInverse} /> : <PlusGlyph size={12} color={t.color.accent} />}
      <Num size={11} color={done ? t.color.textInverse : t.color.accent}>{label}</Num>
    </Pressable>
  );
}

/** "2,180 من 2,600": digits in JetBrains Mono, the word in the Arabic face. */
function Ratio({ a, b, unit }: { a: string; b: string; unit?: string }) {
  const t = useTokens();
  const lang = useLang();
  return (
    <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim }}>
      <Num size={16} color={t.color.text}>{a}</Num>
      {` ${tr(lang, 'unit.of')} `}
      <Num size={12} color={t.color.textDim}>{b}</Num>
      {unit ? <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim }}>{` ${unit}`}</Text> : null}
    </Text>
  );
}

/**
 * The day's headline.
 *
 * One number, no frame: the calories he has left, set at the size a headline gets.
 * The glass card that used to hold this - three rows and a ring on the side - was
 * the single strongest thing making the screen look like the old app, so the rows
 * moved into a strip of their own below and the ring shrank to an indicator beside
 * the figure it measures.
 */
function DayHero() {
  const t = useTokens();
  const lang = useLang();
  const [profile] = useProfile();
  const targets = computeTargets(profile);
  const eaten = mealTotals(useMeals()).kcal;
  const percent = Math.round(Math.min(1, eaten / targets.kcal) * 100);
  return (
    <View style={{ paddingHorizontal: 20, gap: 10 }}>
      <View style={{ gap: 0 }}>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted, letterSpacing: 0.2 }}>
          {tr(lang, 'home.kcalToday')}
        </Text>
        {/* What he has eaten today out of today's target - the tile below owns what
            is left, so the two figures on this screen never repeat - and the same
            share as a small ring, right beside it. */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Num size={t.type.numHero} style={{ fontWeight: '700', lineHeight: t.type.numHero * 1.02 }}>{int(eaten)}</Num>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>
            {`${tr(lang, 'unit.of')} `}
            <Num size={t.type.caption} color={t.color.textMuted}>{int(targets.kcal)}</Num>
          </Text>
          {/* 42 not 36: three characters of "73%" sat on top of the arc at 36. */}
          <View style={{ width: 42, height: 42, marginHorizontal: 2 }}>
            <ProgressRing percent={percent} size={42} stroke={3} showValue={false} />
            <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
              <Num size={t.type.microSm}>{`${percent}%`}</Num>
            </View>
          </View>
        </View>
      </View>
      <Track value={eaten / targets.kcal} />
      {/* Where the two targets come from: his own inputs, not a number the app picked. */}
      <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{tr(lang, 'home.targetsNote')}</Text>
    </View>
  );
}

/** One figure in the day strip: the label above, the reading, the bar under it. */
function StripCell({ label, ratio, children }: { label: string; ratio: number | null; children: React.ReactNode }) {
  const t = useTokens();
  return (
    <View style={{ flex: 1, gap: 6 }}>
      <Text numberOfLines={1} style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim, letterSpacing: 0.2 }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', height: 26 }}>{children}</View>
      {ratio === null ? <View style={{ height: 3 }} /> : <Track value={ratio} />}
    </View>
  );
}

/**
 * The rest of the day's figures, in one line.
 *
 * These were three rows inside a glass card with the calorie ring beside them.
 * The card is gone: the ring is now the small indicator that leads this strip,
 * and the three readings sit next to it, each over its own hairline bar.
 */
function DayStrip({ rest, waterMl }: { rest: boolean; waterMl: number }) {
  const t = useTokens();
  const lang = useLang();
  const [profile] = useProfile();
  const waterTarget = waterTargetFor(profile);
  const planChoice = usePlanChoice();
  const sets = useSetsToday();
  const doneSets = setsDoneTotal(sets);
  const { session } = useTodaySession();
  const totalSets = session.exercises.reduce((sum, e) => sum + e.sets, 0);
  const steps = useStepsWeek();
  const stepsToday = steps.slots[steps.slots.length - 1]?.value ?? null;
  const bestSteps = steps.slots.reduce<number | null>((best, s2) => (s2.value !== null && (best === null || s2.value > best) ? s2.value : best), null);
  const dim = { fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim } as const;
  const small = { fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim } as const;

  return (
    <View style={{ flexDirection: 'row', gap: 22, paddingHorizontal: 20, alignItems: 'flex-start' }}>
      <StripCell label={tr(lang, 'home.training')} ratio={rest || planChoice === null ? null : doneSets / totalSets}>
        {rest ? (
          <Text style={dim}>{tr(lang, 'home.rest')}</Text>
        ) : planChoice === null ? (
          <Text style={dim}>{tr(lang, 'home.noPlanShort')}</Text>
        ) : (
          <Text>
            <Num size={t.type.body}>{int(doneSets)}</Num>
            <Text style={small}>{` ${tr(lang, 'unit.of')} `}</Text>
            <Num size={t.type.micro} color={t.color.textDim}>{int(totalSets)}</Num>
          </Text>
        )}
      </StripCell>
      <StripCell label={tr(lang, 'home.waterToday')} ratio={waterMl / waterTarget}>
        <Text>
          <Num size={t.type.body}>{dec(waterMl / 1000, 1)}</Num>
          <Text style={small}>{` ${tr(lang, 'unit.of')} ${dec(waterTarget / 1000, 1)} ${tr(lang, 'unit.liter')}`}</Text>
        </Text>
      </StripCell>
      <StripCell label={tr(lang, 'home.steps')} ratio={stepsToday === null || !bestSteps ? null : stepsToday / bestSteps}>
        {stepsToday === null ? (
          <Text style={dim}>{'\u2014'}</Text>
        ) : (
          <Text>
            <Num size={t.type.body}>{int(stepsToday)}</Num>
            <Text style={small}>{` ${countUnit(lang, stepsToday, 'steps')}`}</Text>
          </Text>
        )}
      </StripCell>
    </View>
  );
}

/** Calories, as one tile: the label above, the number big, the bar under it. */
function CaloriesTile({ onAdd }: { onAdd?: () => void }) {
  const lang = useLang();
  const [profile] = useProfile();
  const target = computeTargets(profile).kcal;
  const eaten = mealTotals(useMeals()).kcal;
  const left = Math.max(0, target - eaten);
  return (
    <StatTile
      testID="home-calories"
      style={{ flex: 1 }}
      label={countUnit(lang, left, 'kcalLeft')}
      value={int(left)}
      unit={tr(lang, 'unit.kcal')}
      bar={eaten / target}
      footer={
        <View style={{ flexDirection: 'row' }}>
          <QuickAdd testID="home-kcal-add" label={tr(lang, 'unit.kcal')} onPress={onAdd} />
        </View>
      }
    />
  );
}

/** Water, as one tile. The bar is the same ten-segment rack the card drew. */
function WaterTile({ ml, target, onAdd, added }: { ml: number; target: number; onAdd?: () => void; added?: boolean }) {
  const t = useTokens();
  const lang = useLang();
  // One segment per 240 ml glass, and the count follows the target: a rest day
  // is 2,400 ml (ten glasses), a training day 3,150 ml (thirteen and a part).
  const SEGMENTS = waterSegmentsFor(target);
  const filled = Math.floor(ml / waterCupMl);
  const left = Math.max(0, target - ml);
  return (
    <StatTile
      testID="home-water"
      style={{ flex: 1 }}
      label={tr(lang, 'home.waterLeft')}
      value={dec(left / 1000, 1)}
      unit={tr(lang, 'unit.liter')}
      barNode={
        <View style={{ flexDirection: 'row', gap: 3 }}>
          {Array.from({ length: SEGMENTS }).map((_, i) => {
            const isFilled = i < filled;
            const edge = i === filled - 1; // the last finished segment: the one accent datum
            return (
              <View
                key={i}
                style={{
                  flex: 1,
                  height: 6,
                  borderRadius: 2,
                  backgroundColor: edge ? t.color.accent : isFilled ? 'rgba(224, 109, 31, 0.42)' : TRACK,
                }}
              />
            );
          })}
        </View>
      }
      footer={
        <View style={{ flexDirection: 'row' }}>
          <QuickAdd testID="water-add" label={added ? tr(lang, 'home.added') : `${int(waterCupMl)}`} done={added} onPress={onAdd} />
        </View>
      }
    />
  );
}

/** Steps today, as a tile; the week's bars stay in their own card below. */
function StepsTile({ onOpen }: { onOpen?: () => void }) {
  const t = useTokens();
  const lang = useLang();
  const steps = useStepsWeek();
  const today = steps.slots[steps.slots.length - 1]?.value ?? null;
  const bestSteps = steps.slots.reduce<number | null>((best, s2) => (s2.value !== null && (best === null || s2.value > best) ? s2.value : best), null);
  const caption = { fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim } as const;
  return (
    <StatTile
      testID="home-steps"
      style={{ flex: 1 }}
      label={tr(lang, 'home.steps')}
      value={today === null ? '—' : int(today)}
      unit={today === null ? undefined : countUnit(lang, today, 'steps')}
      bar={today === null || !bestSteps ? undefined : today / bestSteps}
      onPress={onOpen}
      footer={
        <Text style={caption}>
          {steps.hasData ? tr(lang, 'home.daysMeasured', { n: int(steps.measured.length) }) : tr(lang, 'home.noMeasurement')}
        </Text>
      }
    />
  );
}

function StepsCard({ onOpenDay }: { onOpenDay?: () => void }) {
  const t = useTokens();
  const lang = useLang();
  const steps = useStepsWeek();
  const caption = { fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim } as const;

  /*
   * Three states, and the chart is only one of them. A bar needs a measurement
   * behind it: with no Health Connect, no permission, or no records, the card
   * says which of those it is and draws no bars at all.
   */
  if (!steps.hasData) {
    const why =
      steps.status === 'loading'
        ? tr(lang, 'steps.reading')
        : steps.status === 'granted'
          ? tr(lang, 'steps.noWeek')
          : tr(lang, 'steps.unsupported');
    return (
      <GlassPanel padding="lg" intensity={50}>
        <View style={{ gap: 8 }}>
          <SectionLabel>{tr(lang, 'home.steps')}</SectionLabel>
          <Text style={{ fontFamily: t.fonts.bodyBold, fontSize: t.type.bodyLg, color: t.color.text }}>{why}</Text>
          <Text style={caption}>
            {steps.status === 'granted' ? tr(lang, 'home.chartSource') : tr(lang, 'home.noSourceNoChart')}
          </Text>
        </View>
      </GlassPanel>
    );
  }

  return (
    <GlassPanel padding="lg" intensity={50}>
      <View style={{ gap: 10 }}>
        <SectionLabel meta={tr(lang, 'home.daysMeasured', { n: int(steps.measured.length) })}>{tr(lang, 'home.steps')}</SectionLabel>
        {/* A day with no record stays an empty slot: it is not a zero-step day. */}
        <View testID="home-steps-bars">
        <BarStrip
          values={steps.slots.map((s) => s.value ?? 0)}
          missing={steps.slots.map((s) => s.value === null)}
          height={104}
          printAll
          labels={steps.slots.map((s) => s.label)}
          onPressBar={onOpenDay}
        />
        </View>
        <Text style={caption}>{tr(lang, 'home.weekNote')}</Text>
      </View>
    </GlassPanel>
  );
}

function WeekCard() {
  const t = useTokens();
  const lang = useLang();
  const [profile] = useProfile();
  const planChoice = usePlanChoice();
  const setsHistory = useSetsHistory();

  /*
   * The strip used to call every past training day "done" because it was in the
   * past. Now a day is done only if sets were logged on it, and with no plan
   * chosen there is no schedule to mark at all: today is the only state the app
   * can honestly show.
   */
  const days = weekDaysFor(profile.trainingDays).map((d, i) => {
    if (planChoice === null) {
      return { label: d.label, state: i === todayIndex ? ('today' as const) : ('upcoming' as const) };
    }
    if (i === todayIndex) return { label: d.label, state: 'today' as const };
    if (i > todayIndex) return { label: d.label, state: 'upcoming' as const };
    if (d.kind === 'rest') return { label: d.label, state: 'rest' as const };
    const stamp = dayStampFor(i);
    return { label: d.label, state: (setsHistory[stamp] ?? 0) > 0 ? ('done' as const) : ('missed' as const) };
  });

  return (
    <GlassPanel padding="lg" intensity={50}>
      <View style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>
            {tr(lang, 'home.weekStartsSaturday')}
          </Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim }}>
            {planChoice === null ? (
              tr(lang, 'home.noPlan')
            ) : (
              <>
                <Num size={11} color={t.color.textDim}>{int(weekDaysFor(profile.trainingDays).filter((d) => d.kind === 'training').length)}</Num>
                {` ${tr(lang, 'home.exercisesWord')} · `}
                <Num size={11} color={t.color.textDim}>{int(weekDaysFor(profile.trainingDays).filter((d) => d.kind === 'rest').length)}</Num>
                {` ${tr(lang, 'home.restSuffix')}`}
              </>
            )}
          </Text>
        </View>
        <WeekStrip days={days} />
      </View>
    </GlassPanel>
  );
}

/** Weight, as one tile: the number, the curve he built, and the door to the field. */
function WeightTile({ onPress }: { onPress?: () => void }) {
  const t = useTokens();
  const lang = useLang();
  const [profile] = useProfile();
  /*
   * The line is drawn from weights he saved, not from a series in the code. Until
   * there are two of them there is no line to draw, so the tile shows the weight
   * he entered and says what starts the curve.
   */
  const series = seriesFromLog(useWeightHistory(), 1);
  const points = series.measured;
  const first = points[0];
  const last = points[points.length - 1];
  const caption = { fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim } as const;
  return (
    <StatTile
      testID="home-weight"
      style={{ flex: 1 }}
      label={tr(lang, 'home.weight')}
      value={dec(points.length < 2 ? profile.weightKg : last, 1)}
      unit={tr(lang, 'unit.kg')}
      onPress={onPress}
      barNode={
        points.length < 2 ? null : <TrendLine values={points} start={first} height={38} showValue={false} caption="" />
      }
      footer={
        <View style={{ gap: 2 }}>
          <Text style={caption}>
            {points.length === 0
              ? tr(lang, 'home.weightFirstRun')
              : points.length === 1
                ? tr(lang, 'home.weightNeedSecond')
                : tr(lang, 'home.readingsLogged', { n: int(points.length), unit: countUnit(lang, points.length, 'readings') })}
          </Text>
          {points.length < 2 ? null : (
            <Text style={caption}>
              {tr(lang, 'home.sinceFirst')}{' '}
              <Num size={11} color={t.color.textMuted}>{`${last - first >= 0 ? '+' : ''}${dec(last - first, 1)}`}</Num>
              {` ${tr(lang, 'unit.kg')}`}
            </Text>
          )}
          <Text style={{ fontFamily: t.fonts.bodyMedium, fontSize: t.type.micro, color: t.color.accent }}>
            {tr(lang, 'home.weightLogCta')}
          </Text>
        </View>
      }
    />
  );
}

function SessionCard({ rest, onOpenPlan }: { rest: boolean; onOpenPlan?: () => void }) {
  const t = useTokens();
  const lang = useLang();
  const planChoice = usePlanChoice();
  const sets = useSetsToday();
  const doneSets = setsDoneTotal(sets);
  /* The built plan when there is one: «تمرين النهارده» is the session he was given. */
  const { session } = useTodaySession();
  const next = useNextSession();
  const totalSets = session.exercises.reduce((sum, e) => sum + e.sets, 0);
  const caption = { fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim } as const;

  /*
   * No plan chosen means no session to name. The card used to print «قوة الجزء
   * العلوي» and a 45-minute length whether or not he had a plan, which is the
   * app inventing the thing he came to it for.
   */
  if (!rest && planChoice === null) {
    return (
      <GlassPanel padding="lg" intensity={50}>
        <View style={{ gap: 10 }}>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>{tr(lang, 'home.todaysSession')}</Text>
          <Text style={{ fontFamily: t.fonts.bodyBold, fontSize: t.type.bodyLg, color: t.color.text }}>{tr(lang, 'home.noPlan')}</Text>
          <Text style={caption}>{tr(lang, 'home.planOpensWhenChosen')}</Text>
        </View>
      </GlassPanel>
    );
  }

  return (
    <GlassPanel padding="lg" intensity={50}>
      <View style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>
            {rest ? tr(lang, 'home.today') : tr(lang, 'home.todaysSession')}
          </Text>
          {rest ? null : (
            <Text style={caption}>
              <Num size={11} color={t.color.textDim}>{int(doneSets)}</Num>
              {` ${tr(lang, 'unit.of')} `}
              <Num size={11} color={t.color.textDim}>{int(totalSets)}</Num>
              {` ${countUnit(lang, totalSets, 'sets')}`}
            </Text>
          )}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View
            style={{
              width: 38, height: 38, borderRadius: 19,
              backgroundColor: t.color.accentSoft,
              borderWidth: 1, borderColor: t.color.accentLine,
              alignItems: 'center', justifyContent: 'center',
            }}
          >
            <DumbbellGlyph size={17} color={t.color.accent} />
          </View>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ fontFamily: t.fonts.bodyBold, fontSize: t.type.bodyLg, color: t.color.text }}>
              {rest ? tr(lang, 'home.restDay') : lang === 'ar' ? session.name : session.nameEn ?? session.name}
            </Text>
            <Text style={caption}>
              {rest
                ? next
                  ? tr(lang, 'home.nextSession', {
                      name: lang === 'ar' ? next.session.name : next.session.nameEn ?? next.session.name,
                      when: next.daysAway === 1 ? tr(lang, 'home.tomorrow') : tr(lang, 'home.inDays', { n: num(next.daysAway), unit: countUnit(lang, next.daysAway, 'days') }),
                    })
                  : tr(lang, 'home.dayOffPlan')
                : (
                  <Text>
                    <Num size={11} color={t.color.textMuted}>{int(session.exercises.length)}</Num>
                    {` ${tr(lang, 'home.exercisesWord')}`}
                  </Text>
                )}
            </Text>
          </View>
        </View>
        {rest ? (
          /* A rest day offers no start button: it names the session it is resting
             towards, and a plain link to the plan. Nothing here promises a screen. */
          <View style={{ gap: 6 }}>
            {onOpenPlan ? (
              <Pressable testID="home-open-plan" accessibilityRole="button" onPress={onOpenPlan} style={{ paddingVertical: 4 }}>
                <Text style={{ fontFamily: t.fonts.bodyMedium, fontSize: t.type.caption, color: t.color.accent }}>
                  {tr(lang, 'home.seePlan')}
                </Text>
              </Pressable>
            ) : null}
          </View>
        ) : (
          <View
            style={{
              height: 44, borderRadius: t.radius.md,
              backgroundColor: t.color.accent,
              alignItems: 'center', justifyContent: 'center',
              flexDirection: 'row', gap: 6,
            }}
          >
            <Text style={{ fontFamily: t.fonts.bodyBold, fontSize: t.type.body, color: t.color.textInverse }}>
              {doneSets > 0 ? tr(lang, 'home.continueWorkout') : tr(lang, 'fab.start')}
            </Text>
          </View>
        )}
      </View>
    </GlassPanel>
  );
}

/**
 * Bulker's own logo mark, from "Bulker Logo - Dark Background" in the brand
 * Drive folder: the stacked B with the accent top, silver middle and white
 * base. Cropped to the mark, background keyed out, so it sits on the hero.
 */
function Logo() {
  return <Image source={require('./assets/logo-mark.png')} style={{ width: 26, height: 33 }} resizeMode="contain" />;
}

function TopControls({ onOpenProfile }: { onOpenProfile?: () => void }) {
  const t = useTokens();
  const lang = useLang();
  const [profile] = useProfile();
  /* The initials of the name he typed. This slot used to print the millilitre unit
     («مل») because it asked the string table for a unit instead of a letter. */
  const initials = (profile.name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('');
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      {/* The avatar slot takes his photo; initials until the file lands, and the
          circle opens حسابي so it is a control and not a decoration. */}
      <Pressable
        testID="home-avatar"
        accessibilityRole="button"
        onPress={() => onOpenProfile?.()}
        style={{
          width: 36, height: 36, borderRadius: 18,
          backgroundColor: t.color.glassFill,
          borderWidth: 1, borderColor: t.color.glassBorder,
          alignItems: 'center', justifyContent: 'center',
        }}
      >
        <Text style={{ fontFamily: t.fonts.bodyBold, fontSize: t.type.body, color: t.color.text }}>{initials || '·'}</Text>
      </Pressable>
    </View>
  );
}

export type ScreenName = 'home' | 'workout' | 'plan' | 'nutrition' | 'profile' | 'picker' | 'stack' | 'water' | 'steps' | 'steps-gate' | 'plan-builder';

export function Home({
  mode = 'training',
  scroll = 0,
  live = false,
  go,
  bottomInset = 0,
}: {
  mode?: 'training' | 'rest';
  scroll?: number;
  /** Gallery recording only: let the content scroll natively instead of being offset by `scroll`. */
  live?: boolean;
  /** Gallery recording only: real navigation, so the video is driven by clicks on the screen itself. */
  go?: (s: ScreenName) => void;
  /** Device-only: the system nav bar height, so the bar never sits under the Android buttons. */
  bottomInset?: number;
}) {
  const t = useTokens();
  const rest = mode === 'rest';
  const lang = useLang();
  const tabBarInset = useTabBarInset();
  const [profile] = useProfile();
  // The greeting names a session only when he has chosen a plan.
  const planChoice = usePlanChoice();
  const { session } = useTodaySession();
  // The day's water is the store's, the same one التغذية and سجل المياه write to.
  const water = useWater();
  const waterMl = waterMlTotal(water);
  const [waterAdded, setWaterAdded] = React.useState(false);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const addWater = () => {
    logWater(waterCupMl, tr(lang, 'unit.cup'));
    setWaterAdded(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setWaterAdded(false), 1600);
  };
  React.useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  // one tree, two wrappers: a real ScrollView in the app, a plain View when the
  // gallery drives the offset frame by frame
  const Scroll: React.ComponentType<any> = live ? ScrollView : View;
  return (
    <View style={{ flex: 1, overflow: 'hidden' }}>
      {/*
        The screen scrolls. It used to be a plain View with `overflowY: 'auto'`, which
        is a browser style: on a phone the content was simply cut off at 844px and the
        week card and the coach card could never be reached. `live` is the real app, so
        that is a ScrollView; the gallery recording still drives frames from `scroll`.
      */}
      <Scroll
        testID="home-scroll"
        style={{ flex: 1, overflow: 'hidden' }}
        {...(live ? { showsVerticalScrollIndicator: false, contentContainerStyle: { paddingBottom: tabBarInset + 36 } } : {})}
      >
      <View testID="home-content" style={live ? { position: 'relative' } : { position: 'absolute', top: -scroll, left: 0, right: 0 }}>
        {/* The top of the screen is type, not a photograph: the mark on one side,
            the avatar on the other, then the greeting in small grey and the day's
            sentence in white. Nothing sits behind them. */}
        <View style={{ paddingTop: 54, paddingHorizontal: 20, gap: 22 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Logo />
            <TopControls onOpenProfile={() => go?.('profile')} />
          </View>
          <View style={{ gap: 6 }}>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>
              {greetingFor(profile.name, lang)}
            </Text>
            {/*
              The day's sentence is the loudest line up here. The name is the one he
              typed at first run; with no name the greeting stands alone rather than
              inventing «مستخدم» or moving the plan into its place.
            */}
            <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.title, color: t.color.text, letterSpacing: -0.2 }}>
              {rest ? tr(lang, 'home.restDay') : planChoice === null ? tr(lang, 'home.noPlan') : tr(lang, 'home.sessionNamed', { name: lang === 'ar' ? session.name : session.nameEn ?? session.name })}
            </Text>
          </View>
        </View>

        {/* 24 between blocks: the rhythm is wider than a stack of rows. */}
        <View style={{ paddingTop: 28, gap: 24 }}>
          <DayHero />
          <DayStrip rest={rest} waterMl={waterMl} />
          <View style={{ paddingHorizontal: 20, gap: 14 }}>
            <SectionLabel>{tr(lang, 'home.today')}</SectionLabel>
            {/* One number per tracker, four of them side by side: the day's figures
                read as a grid instead of four full-width cards stacked. */}
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'stretch' }}>
              <CaloriesTile onAdd={() => go?.('nutrition')} />
              <WaterTile ml={waterMl} target={waterTargetFor(profile)} onAdd={addWater} added={waterAdded} />
            </View>
            <View style={{ flexDirection: 'row', gap: 12, alignItems: 'stretch' }}>
              <StepsTile onOpen={() => go?.('steps')} />
              <WeightTile
                onPress={() => {
                  /* the field lives in حسابي: park the intent, then navigate */
                  requestFocus('weight');
                  go?.('profile');
                }}
              />
            </View>
          </View>
          <View style={{ paddingHorizontal: 20 }} testID="home-week"><WeekCard /></View>
          {/* The steps screen says what is allowed and offers «اسمح» itself, so the
              card no longer detours to the gate even when the permission is granted. */}
          <View style={{ paddingHorizontal: 20 }}>
            <Pressable testID="home-steps-bars-card" accessibilityRole="button" onPress={() => go?.('steps')}>
              <StepsCard onOpenDay={() => go?.('steps')} />
            </Pressable>
          </View>
          <View style={{ paddingHorizontal: 20, gap: 14 }}>
            <SectionLabel>{tr(lang, 'home.todaysSession')}</SectionLabel>
            <Pressable testID="home-session" accessibilityRole="button" onPress={() => go?.(rest ? 'stack' : 'workout')}>
              <SessionCard rest={rest} onOpenPlan={() => go?.('plan')} />
            </Pressable>
          </View>
          {/* the coach card is gone: five of its six lines repeated the session
              card or a tile that was already on the screen, under the same title */}
          {/* the action sits inside the tab bar, so the content only needs to clear
              the bar itself, not a floating button */}
          <View style={{ height: 24 }} />
        </View>
      </View>
      </Scroll>

      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 176 }}>
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id="homeBottomFade" x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0" stopColor={t.color.gradientBottom} stopOpacity="0" />
              <Stop offset="0.34" stopColor={t.color.gradientBottom} stopOpacity="0.34" />
              <Stop offset="0.70" stopColor={t.color.gradientBottom} stopOpacity="0.74" />
              <Stop offset="1" stopColor={t.color.gradientBottom} stopOpacity="0.95" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#homeBottomFade)" />
        </Svg>
      </View>

      <GlassTabBar
        active={0}
        items={[
          { label: tr(lang, 'tab.home'), icon: <HouseIcon size={22} color={t.color.accent} />, onPress: () => go?.('home') },
          { label: tr(lang, 'tab.plan'), icon: <ClipboardIcon size={22} color={t.color.textMuted} />, onPress: () => go?.('plan') },
          { label: tr(lang, 'tab.steps'), icon: <TrendIcon size={22} color={t.color.textMuted} />, onPress: () => go?.('steps') },
          { label: tr(lang, 'tab.profile'), icon: <PersonIcon size={22} color={t.color.textMuted} />, onPress: () => go?.('profile') },
        ]}
        fab={{ label: rest ? tr(lang, 'fab.logActivity') : tr(lang, 'fab.start'), icon: <DumbbellIcon size={22} color={t.color.text} />, onPress: () => go?.(rest ? 'plan' : 'workout'), tone: 'neutral' }}
        fabInline
        style={{ position: 'absolute', left: 0, right: 0, bottom: bottomInset }}
      />
    </View>
  );
}
