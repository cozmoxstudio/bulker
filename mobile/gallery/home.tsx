import React from 'react';
import { useWindowDimensions, View, Text, Image, StyleSheet, Pressable, ScrollView } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop, Path, Polyline, Polygon } from 'react-native-svg';
import { useTokens } from '../lib/theme/ThemeProvider';
import { TopoTexture } from '../lib/components/surface';
import { useTabBarInset } from '../lib/theme/insets';
import { num, formatInt, countUnit } from '../lib/i18n/format';
import {
  GlassTabBar, GlowRing, WeekStrip,
  PlusGlyph, CheckGlyph, DumbbellGlyph, HalfGauge, BarStrip, TrendLine, HouseIcon, ClipboardIcon, TrendIcon, PersonIcon, DumbbellIcon, Num, CountingNum,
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

// Hero framing. The photo is 756x1344 and the hero is 390x268, so a plain
// cover puts his face under the greeting; it is scaled and offset so the eyes
// land at FACE_AT, below the top row and above the greeting.
/*
 * The photo is 1170x2080 (9:16) and the hero is a wide band, so the frame can only
 * ever show part of the height - but it used to zoom to 1.25x as well, which cut
 * the sides too and left a head and shoulders. At 1.0 the full width is visible and
 * the taller band shows him from the head to below the hips; FACE_Y is where the
 * face actually sits in this file (38.6% of the height), not a guess.
 */
/**
 * A card, solid.
 *
 * The brief keeps glass for the bottom bar only: every card is #1A1D20 with a 1px
 * top highlight and nothing behind it. This is a local component rather than a
 * change to GlassPanel, so the other screens keep what they have until their turn.
 */
function Card({
  children,
  style,
  padding = 'xl',
  testID,
}: {
  children?: React.ReactNode;
  style?: any;
  padding?: 'xxs' | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl' | 'xxxl' | 'huge' | 'giant';
  /** accepted and ignored: the cards are solid now, the prop stays for the call sites */
  intensity?: number;
  testID?: string;
}) {
  const t = useTokens();
  return (
    <View
      testID={testID}
      style={[
        {
          backgroundColor: t.color.surface,
          borderRadius: t.radius.lg,
          padding: t.space[padding],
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

const HERO_H = 420;
/* 420 is the band on a normal phone; on a short screen it takes 62% of the
   height instead, so the greeting and the first card are still above the bar. */
const HERO_H_MAX_RATIO = 0.62;
const HERO_SCALE = 1;
const HERO_W = Math.round(390 * HERO_SCALE);
const HERO_IMG_H = Math.round(HERO_W * (2080 / 1170));
const FACE_Y = 803;
const FACE_AT = 168;
const HERO_TOP = -Math.round((FACE_Y / 1344) * HERO_IMG_H - FACE_AT);
const HERO_LEFT = -Math.round((HERO_W - 390) / 2);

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

/** A 4px progress track. */
export function Track({ value, color }: { value: number; color?: string }) {
  const t = useTokens();
  return (
    <View style={{ height: 4, borderRadius: 2, backgroundColor: TRACK, overflow: 'hidden' }}>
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
          borderRadius: 2,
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
        height: 48,
        borderRadius: t.radius.md,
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
      <Num size={12} color={t.color.text}>{a}</Num>
      {` ${tr(lang, 'unit.of')} `}
      <Num size={11} color={t.color.textDim}>{b}</Num>
      {unit ? <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim }}>{` ${unit}`}</Text> : null}
    </Text>
  );
}

function ActivityRow({
  label,
  value,
  ratio,
}: {
  label: string;
  value: React.ReactNode;
  /** null means this row has no target to measure against, so it draws no bar. */
  ratio: number | null;
}) {
  const t = useTokens();
  return (
    <View style={{ gap: 5 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted }}>{label}</Text>
        {value}
      </View>
      {ratio === null ? null : <Track value={ratio} />}
    </View>
  );
}

/** The screen's headline element: the share of today's tasks that are done. */
function ActivityCard({ rest, waterMl }: { rest: boolean; waterMl: number }) {
  const t = useTokens();
  const lang = useLang();
  const [profile] = useProfile();
  const targets = computeTargets(profile);
  const waterTarget = waterTargetFor(profile);
  /*
   * Every row here is a measurement or an input of his, never a number the code
   * made up. Training reads the sets he actually tapped today and the session's
   * own size; with no plan chosen there is no session to count, so the row says
   * so instead of showing a ratio against a plan he never picked.
   */
  const planChoice = usePlanChoice();
  const sets = useSetsToday();
  const doneSets = setsDoneTotal(sets);
  /* The built plan when there is one, so «تمرين النهارده» is the session he was
     actually given and not the document's first day. */
  const { session } = useTodaySession();
  const totalSets = session.exercises.reduce((sum, e) => sum + e.sets, 0);
  const steps = useStepsWeek();
  const stepsToday = steps.slots[steps.slots.length - 1]?.value ?? null;
  const eatenKcal = mealTotals(useMeals()).kcal;
  /* The best day he has measured this week: the only honest reference for a step
     count, since the app has no step goal of its own. */
  const bestSteps = steps.slots.reduce<number | null>((best, s2) => (s2.value !== null && (best === null || s2.value > best) ? s2.value : best), null);
  const dim = { fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim } as const;
  const rows = [
    {
      label: tr(lang, 'home.training'),
      value: rest ? (
        <Text style={dim}>{tr(lang, 'home.rest')}</Text>
      ) : planChoice === null ? (
        <Text style={dim}>{tr(lang, 'home.noPlanShort')}</Text>
      ) : (
        <Ratio a={int(doneSets)} b={int(totalSets)} />
      ),
      ratio: rest || planChoice === null ? null : doneSets / totalSets,
    },
    {
      label: tr(lang, 'home.kcalToday'),
      value: <Ratio a={int(eatenKcal)} b={int(targets.kcal)} />,
      ratio: eatenKcal / targets.kcal,
    },
    {
      /* The number here is what he drank of the target, so the label says today,
         not "left" - the water card below already owns "left" with the remainder. */
      label: tr(lang, 'home.waterToday'),
      value: <Ratio a={dec(waterMl / 1000, 1)} b={dec(waterTarget / 1000, 1)} unit={tr(lang, 'unit.liter')} />,
      ratio: waterMl / waterTarget,
    },
    {
      label: tr(lang, 'home.steps'),
      value:
        stepsToday === null ? (
          <Text style={dim}>{steps.status === 'granted' ? tr(lang, 'home.noMeasurement') : tr(lang, 'steps.unsupported')}</Text>
        ) : (
          <Num size={12} color={t.color.text}>{int(stepsToday)}</Num>
        ),
      // against his own best day, never against a goal we invented
      ratio: stepsToday === null || !bestSteps ? null : stepsToday / bestSteps,
    },
  ];
  // One named measure, not an average of four: calories against today's target.
  const percent = Math.round(Math.min(1, eatenKcal / targets.kcal) * 100);

  return (
    <Card padding="xxl" intensity={55}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
        <View style={{ alignItems: 'center' }}>
          <HalfGauge percent={percent} size={132} stroke={10}>
            <CountingNum value={percent} size={t.type.display} format={(n) => `${int(Math.round(n))}%`} />
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{tr(lang, 'home.kcalToday')}</Text>
          </HalfGauge>
        </View>
        <View style={{ flex: 1, gap: 10 }}>
          {rows.map((r) => (
            <ActivityRow key={r.label} label={r.label} value={r.value} ratio={r.ratio} />
          ))}
        </View>
      </View>
      {/* Where the two targets come from: his own inputs, not a number the app picked. */}
      <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim, marginTop: 10 }}>
        {tr(lang, 'home.targetsNote')}
      </Text>
    </Card>
  );
}

function CaloriesCard({ onAdd }: { onAdd?: () => void }) {
  const t = useTokens();
  const lang = useLang();
  const [profile] = useProfile();
  const target = computeTargets(profile).kcal;
  const eaten = mealTotals(useMeals()).kcal;
  const left = Math.max(0, target - eaten);
  return (
    <Card padding="xxl" intensity={50} style={{ flexGrow: 1, minHeight: 152 }}>
      <View style={{ gap: 6 }}>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted }}>{countUnit(lang, left, 'kcalLeft')}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5 }}>
          <CountingNum value={left} size={t.type.display} />
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim }}>{tr(lang, 'unit.kcal')}</Text>
        </View>
        <Track value={eaten / target} />
        <View style={{ flexDirection: 'row', justifyContent: 'flex-start', marginTop: 2 }}>
          <QuickAdd testID="home-kcal-add" label={tr(lang, 'unit.kcal')} onPress={onAdd} />
        </View>
      </View>
    </Card>
  );
}

function WaterCard({ ml, target, onAdd, added }: { ml: number; target: number; onAdd?: () => void; added?: boolean }) {
  const t = useTokens();
  const lang = useLang();
  // One segment per 240 ml glass, and the count follows the target: a rest day
  // is 2,400 ml (ten glasses), a training day 3,150 ml (thirteen and a part).
  const SEGMENTS = waterSegmentsFor(target);
  const filled = Math.floor(ml / waterCupMl);
  const left = Math.max(0, target - ml);
  const litres = dec(ml / 1000, 1);
  return (
    <Card padding="xxl" intensity={50} style={{ flexGrow: 1, minHeight: 152 }}>
      <View style={{ gap: 6 }}>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted }}>{tr(lang, 'home.waterLeft')}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5 }}>
          <CountingNum value={left / 1000} size={t.type.display} format={(n) => dec(n, 1)} />
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim }}>{tr(lang, 'unit.liter')}</Text>
        </View>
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
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', marginTop: 2 }}>
          <QuickAdd testID="water-add" label={added ? tr(lang, 'home.added') : `${int(waterCupMl)}`} done={added} onPress={onAdd} />
        </View>
      </View>
    </Card>
  );
}

function StepsCard({ onOpenDay }: { onOpenDay?: () => void }) {
  const t = useTokens();
  const lang = useLang();
  const steps = useStepsWeek();
  const today = steps.slots[steps.slots.length - 1]?.value ?? null;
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
      <Card padding="xxl" intensity={50}>
        <View style={{ gap: 8 }}>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>{tr(lang, 'home.steps')}</Text>
          <Text style={{ fontFamily: t.fonts.bodyBold, fontSize: t.type.bodyLg, color: t.color.text }}>{why}</Text>
          <Text style={caption}>
            {steps.status === 'granted' ? tr(lang, 'home.chartSource') : tr(lang, 'home.noSourceNoChart')}
          </Text>
        </View>
      </Card>
    );
  }

  return (
    <Card padding="xxl" intensity={50}>
      <View style={{ gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted }}>{tr(lang, 'home.steps')}</Text>
          <Text style={caption}>{tr(lang, 'home.daysMeasured', { n: int(steps.measured.length) })}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
          {today === null ? (
            <Text style={{ fontFamily: t.fonts.bodyBold, fontSize: t.type.bodyLg, color: t.color.textMuted }}>{tr(lang, 'home.todayPending')}</Text>
          ) : (
            <>
              <CountingNum value={today} size={t.type.display} />
              <Text style={caption}>{tr(lang, 'home.stepsToday')}</Text>
            </>
          )}
        </View>
        {/* A day with no record stays an empty slot: it is not a zero-step day. */}
        <View testID="home-steps-bars">
        <BarStrip
          values={steps.slots.map((s) => s.value ?? 0)}
          missing={steps.slots.map((s) => s.value === null)}
          height={92}
          printAll
          labels={steps.slots.map((s) => s.label)}
          onPressBar={onOpenDay}
        />
        </View>
        <Text style={caption}>{tr(lang, 'home.weekNote')}</Text>
      </View>
    </Card>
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
    <Card padding="xxl" intensity={50}>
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
    </Card>
  );
}

function WeightCard({ onPress }: { onPress?: () => void }) {
  const t = useTokens();
  const lang = useLang();
  const [profile] = useProfile();
  /*
   * The line is drawn from weights he saved, not from a series in the code. Until
   * there are two of them there is no line to draw, so the card shows the weight
   * he entered and says what starts the curve.
   */
  const series = seriesFromLog(useWeightHistory(), 1);
  const points = series.measured;
  const caption = { fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim } as const;

  if (points.length < 2) {
    return (
      <Pressable testID="home-weight" accessibilityRole="button" onPress={onPress}>
      <Card padding="xxl" intensity={50}>
        <View style={{ gap: 6 }}>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted }}>{tr(lang, 'home.weight')}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
            <Num size={t.type.display}>{dec(profile.weightKg, 1)}</Num>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim }}>{tr(lang, 'unit.kg')}</Text>
          </View>
          <Text style={caption}>
            {points.length === 0
              ? tr(lang, 'home.weightFirstRun')
              : tr(lang, 'home.weightNeedSecond')}
          </Text>
          {/* a weight with no way to add one is a drawing: the card is the door to
              the measurement field, and the field itself lives in حسابي */}
          <Text style={{ fontFamily: t.fonts.bodyMedium, fontSize: t.type.caption, color: t.color.accent }}>
            {tr(lang, 'home.weightLogCta')}
          </Text>
        </View>
      </Card>
      </Pressable>
    );
  }

  const first = points[0];
  const last = points[points.length - 1];
  return (
    <Pressable testID="home-weight" accessibilityRole="button" onPress={onPress}>
    <Card padding="xxl" intensity={50}>
      <View style={{ gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted }}>{tr(lang, 'home.weight')}</Text>
          <Text style={caption}>{tr(lang, 'home.readingsLogged', { n: int(points.length), unit: countUnit(lang, points.length, 'readings') })}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
          <Num size={t.type.display}>{dec(last, 1)}</Num>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim }}>{tr(lang, 'unit.kg')}</Text>
        </View>
        <View style={{ marginTop: 2 }}>
          <TrendLine values={points} start={first} height={58} showValue={false} caption="" />
        </View>
        <Text style={{ fontFamily: t.fonts.bodyMedium, fontSize: t.type.caption, color: t.color.accent }}>
          {tr(lang, 'home.weightLogCta')}
        </Text>
        <Text style={caption}>
          {tr(lang, 'home.sinceFirst')}{' '}
          <Num size={11} color={t.color.textMuted}>{`${last - first >= 0 ? '+' : ''}${dec(last - first, 1)}`}</Num>
          {` ${tr(lang, 'unit.kg')}`}
        </Text>
      </View>
    </Card>
    </Pressable>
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
      <Card padding="xxl" intensity={50}>
        <View style={{ gap: 10 }}>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>{tr(lang, 'home.todaysSession')}</Text>
          <Text style={{ fontFamily: t.fonts.bodyBold, fontSize: t.type.bodyLg, color: t.color.text }}>{tr(lang, 'home.noPlan')}</Text>
          <Text style={caption}>{tr(lang, 'home.planOpensWhenChosen')}</Text>
        </View>
      </Card>
    );
  }

  return (
    <Card padding="xxl" intensity={50}>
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
              height: 48, borderRadius: t.radius.md,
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
    </Card>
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
  const { height: winH } = useWindowDimensions();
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
        <View style={{ height: Math.min(HERO_H, Math.round(winH * HERO_H_MAX_RATIO)), overflow: 'hidden' }}>
          <Image
            source={require('./assets/hero.jpg')}
            style={{ position: 'absolute', top: HERO_TOP, left: HERO_LEFT, width: HERO_W, height: HERO_IMG_H }}
            resizeMode="cover"
          />
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <Svg width="100%" height="100%">
              <Defs>
                <LinearGradient id="homeScrimTop" x1="0" y1="0" x2="0" y2="1">
                  {/* the photo now fills the top of the frame with barbell and plates:
                      the row and the logo need a darker bed than a 0.52 wash */}
                  <Stop offset="0" stopColor={t.color.gradientBottom} stopOpacity="0.82" />
                  <Stop offset="0.34" stopColor={t.color.gradientBottom} stopOpacity="0.42" />
                  <Stop offset="1" stopColor={t.color.gradientBottom} stopOpacity="0.06" />
                </LinearGradient>
                <LinearGradient id="homeScrimBottom" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0.40" stopColor={t.color.gradientSeam} stopOpacity="0" />
                  <Stop offset="0.78" stopColor={t.color.gradientSeam} stopOpacity="0.55" />
                  <Stop offset="1" stopColor={t.color.gradientSeam} stopOpacity="1" />
                </LinearGradient>
              </Defs>
              <Rect x="0" y="0" width="100%" height="100%" fill="url(#homeScrimTop)" />
              <Rect x="0" y="0" width="100%" height="100%" fill="url(#homeScrimBottom)" />
            </Svg>
          </View>
          <View style={{ flex: 1, paddingTop: 52, paddingHorizontal: 20 }}>
            {/*
              The brief's topographic pattern, very faint, behind the page header only:
              the greeting and the day line are Home's header, so the contours sit in
              that band and fade upward into the photograph.
            */}
            <TopoTexture opacity={0.06} color={t.color.text} fade style={{ top: undefined, bottom: 0, height: 220 }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Logo />
              <TopControls onOpenProfile={() => go?.('profile')} />
            </View>
            <View style={{ flex: 1 }} />
            <View style={{ gap: 2, marginBottom: 24 }}>
              {/*
                The greeting is his, and the day's state is its own line. The name is
                the one he typed at first run; with no name the greeting stands alone
                rather than inventing «مستخدم» or moving the plan into its place.
              */}
              <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.bodyLg, color: t.color.text }}>
                {greetingFor(profile.name, lang)}
              </Text>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>
                {rest ? tr(lang, 'home.restDay') : planChoice === null ? tr(lang, 'home.noPlan') : tr(lang, 'home.sessionNamed', { name: lang === 'ar' ? session.name : session.nameEn ?? session.name })}
              </Text>
            </View>
          </View>
        </View>

        <View style={{ paddingHorizontal: 20, marginTop: -26, gap: 16 }}>
          <ActivityCard rest={rest} waterMl={waterMl} />
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Pressable testID="home-calories" accessibilityRole="button" style={{ flex: 1, alignSelf: 'stretch' }} onPress={() => go?.('nutrition')}>
              <CaloriesCard onAdd={() => go?.('nutrition')} />
            </Pressable>
            <Pressable testID="home-water" accessibilityRole="button" style={{ flex: 1, alignSelf: 'stretch' }} onPress={() => go?.('water')}>
              <WaterCard ml={waterMl} target={waterTargetFor(profile)} onAdd={addWater} added={waterAdded} />
            </Pressable>
          </View>
          {/* The steps screen says what is allowed and offers «اسمح» itself, so the
              card no longer detours to the gate even when the permission is granted. */}
          <Pressable testID="home-steps" accessibilityRole="button" onPress={() => go?.('steps')}>
            <StepsCard onOpenDay={() => go?.('steps')} />
          </Pressable>
          <View testID="home-week"><WeekCard /></View>
          <WeightCard
            onPress={() => {
              /* the field lives in حسابي: park the intent, then navigate */
              requestFocus('weight');
              go?.('profile');
            }}
          />
          <Pressable testID="home-session" accessibilityRole="button" onPress={() => go?.(rest ? 'stack' : 'workout')}>
            <SessionCard rest={rest} onOpenPlan={() => go?.('plan')} />
          </Pressable>
          {/* The coach card is gone: five of its six lines repeated the session
              card or a tile that was already on the screen, under the same title. */}
          {/* room for the floating workout button, which is not a tab */}
          <View style={{ height: 196 }} />
        </View>
      </View>
      </Scroll>

      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 150 }}>
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id="homeBottomFade" x1="0" y1="0" x2="0" y2="1">
              {/*
                Opaque where the bar sits. At 0.95 a card's last line still read
                through the gap under the bar, which is the "content collides with the
                bottom bar" the brief names: the scroll now passes behind a solid
                footer instead of under a nearly-solid one.
              */}
              <Stop offset="0" stopColor={t.color.canvas} stopOpacity="0" />
              <Stop offset="0.34" stopColor={t.color.canvas} stopOpacity="0.18" />
              <Stop offset="0.62" stopColor={t.color.canvas} stopOpacity="0.92" />
              <Stop offset="1" stopColor={t.color.canvas} stopOpacity="1" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height="100%" fill="url(#homeBottomFade)" />
        </Svg>
      </View>

      <GlassTabBar
        active={0}
        items={[
          { label: tr(lang, 'tab.home'), icon: <HouseIcon size={22} strokeWidth={2} color={t.color.accent} />, onPress: () => go?.('home') },
          { label: tr(lang, 'tab.plan'), icon: <ClipboardIcon size={22} strokeWidth={2} color={t.color.textMuted} />, onPress: () => go?.('plan') },
          { label: tr(lang, 'tab.steps'), icon: <TrendIcon size={22} strokeWidth={2} color={t.color.textMuted} />, onPress: () => go?.('steps') },
          { label: tr(lang, 'tab.profile'), icon: <PersonIcon size={22} strokeWidth={2} color={t.color.textMuted} />, onPress: () => go?.('profile') },
        ]}
        fab={{ label: rest ? tr(lang, 'fab.logActivity') : tr(lang, 'fab.start'), icon: <DumbbellIcon size={22} strokeWidth={2} color={t.color.text} />, onPress: () => go?.(rest ? 'plan' : 'workout'), tone: 'neutral' }}
        fabInline
        style={{ position: 'absolute', left: 0, right: 0, bottom: bottomInset }}
      />
    </View>
  );
}
