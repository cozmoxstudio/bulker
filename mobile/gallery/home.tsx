import React from 'react';
import { useWindowDimensions, View, Text, Pressable, ScrollView } from 'react-native';
import Svg, { Circle, Defs, Ellipse, LinearGradient, Path, Rect, Stop, ClipPath } from 'react-native-svg';
import { useTokens } from '../lib/theme/ThemeProvider';
import { useTabBarInset } from '../lib/theme/insets';
import { num, formatInt, countUnit } from '../lib/i18n/format';
import {
  GlassTabBar, BarStrip, HouseIcon, UtensilsIcon, ChartColumnIcon, TrendIcon, PersonIcon, DumbbellIcon, Num, CountingNum,
} from '../lib/index';
import { todayIndex, waterCupMl, computeTargets } from './data';
import { useLang } from './lang';
import { useTodaySession } from './plan-source';
import { requestFocus } from './focus';
import { monthLabel, monthTitle } from './progress-data';
import { t as tr } from '../lib/i18n/strings';
import {
  useProfile, waterTargetFor, useMeals, mealTotals, useWater, waterMlTotal, logWater, useSetsToday,
  setsDoneTotal, usePlanChoice, useWeightHistory, useTrainingLogs,
} from './store';
import { useStepsWeek, lastSevenDays } from './measure';
import type { Series } from './measure';
import { useStepsGoal } from './goals';

/**
 * Home: the day.
 *
 * The reference is محمد's own screenshot of the day screen: a title and an edit
 * control, a range switch, the session he is working towards, then one card each for
 * steps, calories, water and weight, then the three things he does from here. No
 * hero photograph, no greeting, no steps ring - the ring belongs to the steps screen.
 *
 * Every number here comes from the store or from Health Connect. The step target is a
 * setting (goals.ts) because Health Connect has no goals API; the calorie and water
 * targets are the app's own calculation from his profile, not readings.
 */

/** 7420 -> "7,420"; 82.4 -> "82.4". One place for every number on the screen. */
const int = (v: number) => formatInt(v);
const dec = (v: number, d = 1) => num(v.toFixed(d));

/** The week's day names, the same ones the steps screen draws. */
const WEEKDAY_AR = ['حد', 'اتنين', 'تلات', 'أربع', 'خميس', 'جمعة', 'سبت'];

/**
 * A 4px progress track.
 *
 * Exported because the gallery's bar lab draws it on its own to compare widths.
 */
export function Track({ value, color }: { value: number; color?: string }) {
  const t = useTokens();
  return (
    <View style={{ height: 4, borderRadius: 2, backgroundColor: TRACK, overflow: 'hidden' }}>
      <View
        style={{
          position: 'absolute',
          left: 0,
          top: 0,
          bottom: 0,
          width: `${Math.max(0, Math.min(1, value)) * 100}%`,
          backgroundColor: color ?? t.color.accent,
        }}
      />
    </View>
  );
}

/** YYYY-MM-DD for one day of the Saturday-first week, so a day can be looked up in the logs. */
function dayStampFor(weekIndex: number): string {
  const d = new Date();
  d.setDate(d.getDate() - (todayIndex - weekIndex));
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/**
 * A card, solid.
 *
 * The brief keeps glass for the bottom bar only: every card is the surface colour
 * with a 1px top highlight and nothing behind it. This is a local component rather
 * than a change to GlassPanel, so the other screens keep what they have until their
 * turn.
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

const TRACK = 'rgba(244, 245, 246, 0.10)';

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

function BarsGlyph({ size = 15, color }: { size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4 19v-6M9.3 19V8M14.7 19v-9M20 19V5" stroke={color} strokeWidth={1.9} strokeLinecap="round" />
    </Svg>
  );
}

function PlusCircle({ size = 44, color, background }: { size?: number; color: string; background: string }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: background,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Svg width={size * 0.45} height={size * 0.45} viewBox="0 0 24 24">
        <Path d="M12 5v14M5 12h14" stroke={color} strokeWidth={2.4} strokeLinecap="round" />
      </Svg>
    </View>
  );
}

/** The glass on the water card: the fill is the day's share of the target. */
function WaterGlass({ fill, height = 62 }: { fill: number; height?: number }) {
  const t = useTokens();
  const w = Math.round(height * 0.72);
  const pct = Math.max(0, Math.min(1, fill));
  const rimY = 4;
  const floorY = height - 3;
  const innerTop = rimY + 6;
  const innerBottom = floorY - 4;
  const level = innerBottom - (innerBottom - innerTop) * pct;
  /* a tumbler: a lip at the top, a slight taper down, a rounded base */
  const body = `M2 ${rimY} H${w - 2} L${w - 7} ${floorY - 4} Q${w - 8} ${floorY} ${w - 12} ${floorY} H12 Q8 ${floorY} 7 ${floorY - 4} Z`;
  /* the surface is a shallow wave, not a ruler-straight line: water reads by its top */
  const surface = `M0 ${level} q${w * 0.125} -2.4 ${w * 0.25} 0 t${w * 0.25} 0 t${w * 0.25} 0 t${w * 0.25} 0`;
  return (
    <Svg width={w} height={height}>
      <Defs>
        <ClipPath id="wg-body">
          <Path d={body} />
        </ClipPath>
        <LinearGradient id="wg-water" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#8CB2D6" />
          <Stop offset="1" stopColor={t.color.info} />
        </LinearGradient>
      </Defs>
      {pct > 0 ? (
        <>
          <Path d={`${surface} V${height} H0 Z`} fill="url(#wg-water)" clipPath="url(#wg-body)" />
          <Path d={surface} stroke="rgba(255, 255, 255, 0.38)" strokeWidth={1.2} fill="none" clipPath="url(#wg-body)" />
        </>
      ) : null}
      <Path d={body} stroke="rgba(244, 242, 239, 0.66)" strokeWidth={2} fill="none" strokeLinejoin="round" />
      <Ellipse cx={w / 2} cy={rimY} rx={(w - 10) / 2} ry={1.9} fill="none" stroke="rgba(244, 242, 239, 0.34)" strokeWidth={1.1} />
      <Path d={`M2 ${rimY} H${w - 2}`} stroke="rgba(244, 242, 239, 0.92)" strokeWidth={2.2} strokeLinecap="round" />
    </Svg>
  );
}

/**
 * A card's label: one quiet line, always on the card's right edge.
 *
 * It used to be a row with `justifyContent: 'flex-end'`, which is the left edge in
 * Arabic, so «الخطوات» sat left while «السعرات» in the card beside it sat right.
 * The row is gone: a plain line inherits the page's own direction.
 */
function CardLabel({ children }: { children: React.ReactNode }) {
  const t = useTokens();
  return (
    <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted, textAlign: 'right' }}>
      {children}
    </Text>
  );
}

/**
 * The day's figure with what it is measured against on the same baseline.
 *
 * A row, not a column: the figure takes the card's right edge and its unit or target
 * sits to its left, so the four cards put their numbers on one axis instead of two.
 */
function Figure({ value, aside }: { value: string; aside?: string }) {
  const t = useTokens();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5 }}>
      <Num size={t.type.title}>{value}</Num>
      {aside ? (
        <Text numberOfLines={1} style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
          {aside}
        </Text>
      ) : null}
    </View>
  );
}

/** Nothing measured yet: one small line where the figure would be, never a zero. */
function NoReading({ children }: { children: React.ReactNode }) {
  const t = useTokens();
  return (
    <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim, textAlign: 'right' }}>
      {children}
    </Text>
  );
}

/** A small grey chip: the "باقي" figures and the weight's month change. */
function Chip({ children, testID }: { children: React.ReactNode; testID?: string }) {
  const t = useTokens();
  return (
    <View
      testID={testID}
      style={{
        alignSelf: 'center',
        paddingHorizontal: t.space.lg,
        paddingVertical: 4,
        borderRadius: t.radius.pill,
        backgroundColor: t.color.surfaceRaised,
      }}
    >
      <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted }}>{children}</Text>
    </View>
  );
}

/**
 * The fixed header: the bell and the language on one side, his name and the avatar
 * on the other. It sits on the page field, not on a photograph, and it does not
 * scroll away. The row is laid out left to right on purpose so the two sides land
 * where the design puts them on an RTL device.
 */
function Header({
  onOpenProfile,
  onOpenNotifications,
  onToggleLang,
}: {
  onOpenProfile?: () => void;
  onOpenNotifications?: () => void;
  onToggleLang?: () => void;
}) {
  const t = useTokens();
  const lang = useLang();
  const [profile] = useProfile();
  const initials = (profile.name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('');
  const round = {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    backgroundColor: t.color.glassFill,
    borderWidth: 1,
    borderColor: t.color.glassBorder,
  };
  return (
    <View
      testID="home-header"
      style={{ flexDirection: 'row', direction: 'ltr', alignItems: 'center', paddingHorizontal: 16, paddingTop: 20, paddingBottom: 4 }}
    >
      <Pressable testID="home-bell" accessibilityRole="button" accessibilityLabel={tr(lang, 'home.bell')} onPress={onOpenNotifications} style={round}>
        <BellGlyph size={19} color={t.color.text} />
      </Pressable>
      <Pressable
        testID="home-lang"
        accessibilityRole="button"
        accessibilityLabel={tr(lang, 'home.lang')}
        onPress={onToggleLang}
        style={[round, { width: undefined, paddingHorizontal: 14, marginLeft: 8, borderRadius: t.radius.pill }]}
      >
        <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.caption, color: t.color.text }}>
          {lang === 'ar' ? 'EN' : 'ع'}
        </Text>
      </Pressable>
      <View style={{ flex: 1 }} />
      <Text numberOfLines={1} style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.bodyLg, color: t.color.text }}>
        {profile.name?.trim() || tr(lang, 'account.noName')}
      </Text>
      <Pressable testID="home-avatar" accessibilityRole="button" onPress={onOpenProfile} style={[round, { marginLeft: 10 }]}>
        <Text style={{ fontFamily: t.fonts.bodyBold, fontSize: t.type.body, color: t.color.text }}>{initials || '·'}</Text>
      </Pressable>
    </View>
  );
}

/** The page's title. Each card opens its own screen; nothing here edits the day. */
function TitleRow() {
  const t = useTokens();
  const lang = useLang();
  return (
    <View style={{ paddingHorizontal: 16, paddingBottom: 8 }}>
      <Text style={{ fontFamily: t.fonts.bodyBold, fontSize: t.type.title, color: t.color.text }}>{tr(lang, 'home.todayTitle')}</Text>
    </View>
  );
}

/**
 * Today's session.
 *
 * The name and the counts are the plan's own; the length is an estimate from the
 * plan's rest times, which is the only duration the app can stand behind without
 * inventing one.
 */
function SessionCard({ rest, onStart }: { rest: boolean; onStart?: () => void }) {
  const t = useTokens();
  const lang = useLang();
  const planChoice = usePlanChoice();
  const sets = useSetsToday();
  const doneSets = setsDoneTotal(sets);
  const { session } = useTodaySession();
  const totalSets = session.exercises.reduce((sum, e) => sum + e.sets, 0);
  const restSeconds = session.exercises.reduce((sum, e) => sum + e.sets * (e.restS ?? 0), 0);
  const minutes = Math.max(1, Math.round((restSeconds + totalSets * 45) / 60));
  const cells = Math.max(totalSets, 1);
  const filled = Math.min(cells, Math.round((doneSets / Math.max(1, totalSets)) * cells));
  const caption = { fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim } as const;

  if (!rest && planChoice === null) {
    return (
      <Card testID="home-session" style={{ padding: 12 }}>
        <View style={{ gap: 10 }}>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>{tr(lang, 'home.todaysSession')}</Text>
          <Text style={{ fontFamily: t.fonts.bodyBold, fontSize: t.type.bodyLg, color: t.color.text }}>{tr(lang, 'home.noPlan')}</Text>
          <Text style={caption}>{tr(lang, 'home.planOpensWhenChosen')}</Text>
        </View>
      </Card>
    );
  }

  return (
    <Card testID="home-session" style={{ padding: 12 }}>
      <View style={{ gap: 4 }}>
        <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.caption, color: t.color.accent }}>
          {rest ? tr(lang, 'home.restDay') : tr(lang, 'home.todaysSession')}
        </Text>
        <Text style={{ fontFamily: t.fonts.bodyBold, fontSize: t.type.title, color: t.color.text }}>
          {rest ? tr(lang, 'home.nextSession', { name: lang === 'ar' ? session.name : session.nameEn ?? session.name, when: '' }).trim() : lang === 'ar' ? session.name : session.nameEn ?? session.name}
        </Text>
        <Text style={caption}>
          {tr(lang, 'home.minutesLine', {
            ex: int(session.exercises.length),
            sets: int(totalSets),
            min: int(minutes),
          })}
        </Text>
        {/* one cell per set: the bar is the session's progress, not a decoration */}
        <View style={{ flexDirection: 'row', gap: 3 }}>
          {Array.from({ length: cells }).map((_, i) => (
            <View
              key={i}
              style={{
                flex: 1,
                height: 12,
                borderRadius: 2,
                backgroundColor: i < filled ? t.color.accent : TRACK,
              }}
            />
          ))}
        </View>
        <Text style={caption}>
          {tr(lang, 'home.setsProgress', { a: int(doneSets), b: int(totalSets) })}
        </Text>
        <Pressable
          testID="home-start"
          accessibilityRole="button"
          onPress={onStart}
          style={{
            height: 38,
            borderRadius: t.radius.md,
            backgroundColor: t.color.accent,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ fontFamily: t.fonts.bodyBold, fontSize: t.type.body, color: t.color.textInverse }}>
            {tr(lang, 'fab.start')}
          </Text>
        </Pressable>
      </View>
    </Card>
  );
}

/** Steps: today against the stored target, with the week under it. */
function StepsCard({ steps, onPress, onGoal }: { steps: Series; onPress?: () => void; onGoal?: () => void }) {
  const t = useTokens();
  const lang = useLang();
  const goal = useStepsGoal();
  /* a closed goal prints no target at all: no «من ١٠٬٠٠٠», no remaining chip */
  const goalValue = goal.enabled ? goal.value : null;
  const today = steps.slots[steps.slots.length - 1]?.value ?? null;
  const left = goalValue === null ? 0 : Math.max(0, goalValue - (today ?? 0));
  return (
    <Pressable testID="home-steps" accessibilityRole="button" onPress={onPress} style={{ flex: 1 }}>
      <Card style={{ flexGrow: 1, padding: 10 }}>
        <View style={{ flex: 1, gap: 3, justifyContent: 'space-between' }}>
          <CardLabel>{tr(lang, 'home.steps')}</CardLabel>
          {today === null ? (
            <>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <TrendIcon size={14} strokeWidth={2} color={t.color.textDim} />
                <Text numberOfLines={2} style={{ flex: 1, fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
                  {steps.status === 'loading' ? tr(lang, 'steps.reading') : steps.status === 'granted' ? tr(lang, 'steps.noWeek') : tr(lang, 'steps.unsupported')}
                </Text>
              </View>
              {/* the chart's slot is the same height whether or not there are bars,
                  so the two cards of the row stay on one line */}
              <View style={{ height: 34 }} />
              <View style={{ height: 20 }} />
            </>
          ) : (
            <>
              <Figure value={int(today)} aside={goalValue === null ? undefined : tr(lang, 'home.goalFrom', { n: int(goalValue) })} />
              <BarStrip
                values={steps.slots.map((s) => s.value ?? 0)}
                missing={steps.slots.map((s) => s.value === null)}
                height={34}
                printToday={false}
                /* four labels, not seven: at 300pt the seven weekday names collide and
                   the last one runs off the edge, so every other day is named and today
                   is always one of them */
                labels={steps.slots.map((s, i) => ((steps.slots.length - 1 - i) % 2 === 0 ? s.label : ''))}
              />
              {goalValue === null ? (
                <Pressable testID="home-steps-enable-goal" accessibilityRole="button" onPress={onGoal}>
                  <Chip testID="home-steps-enable">{tr(lang, 'home.enableGoal')}</Chip>
                </Pressable>
              ) : (
                <Chip testID="home-steps-left">{tr(lang, 'home.leftChip', { n: int(left) })}</Chip>
              )}
            </>
          )}
        </View>
      </Card>
    </Pressable>
  );
}

/** Calories: what he ate today against the target the app computed for him. */
function CaloriesCard({ onPress }: { onPress?: () => void }) {
  const t = useTokens();
  const lang = useLang();
  const [profile] = useProfile();
  const logs = useTrainingLogs();
  const target = computeTargets(profile).kcal;
  const meals = useMeals();
  const eaten = mealTotals(meals).kcal;
  /* nothing logged is not zero calories: the card says so instead of printing a 0 */
  const logged = meals.length > 0;
  const left = Math.max(0, target - eaten);
  /* the week's bars are the days he logged: a day with no entry is a gap, not a zero */
  const days = lastSevenDays();
  const byDate = new Map(logs.intake.map((d) => [d.date, d.kcal]));
  const key = (d: Date) => `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`;
  const values = days.map((d) => byDate.get(key(d)) ?? 0);
  const missing = days.map((d) => !byDate.has(key(d)));
  /* seven labels do not fit under a 300pt chart: every other day, and always today */
  const labels = days.map((d, i) => (i % 2 === 1 || i === days.length - 1 ? WEEKDAY_AR[d.getDay()] : ''));
  return (
    <Pressable testID="home-calories" accessibilityRole="button" onPress={onPress} style={{ flex: 1 }}>
      <Card style={{ flexGrow: 1, padding: 10 }}>
        <View style={{ flex: 1, gap: 3, justifyContent: 'space-between' }}>
          <CardLabel>{tr(lang, 'home.calories')}</CardLabel>
          {logged ? (
            <Figure value={int(eaten)} aside={tr(lang, 'home.goalFrom', { n: int(target) })} />
          ) : (
            <NoReading>{tr(lang, 'progress.none')}</NoReading>
          )}
          {logged ? <BarStrip values={values} missing={missing} height={26} printToday={false} labels={labels} /> : null}
          {logged ? (
            <Chip testID="home-calories-left">{tr(lang, 'home.leftChip', { n: int(left) })}</Chip>
          ) : (
            <Chip testID="home-calories-goal">{tr(lang, 'home.goalFrom', { n: int(target) })}</Chip>
          )}
        </View>
      </Card>
    </Pressable>
  );
}

/** Water: the glass, the day's litres and one tap to add a cup. */
function WaterCard({ ml, target, onAdd, onPress }: { ml: number; target: number; onAdd?: () => void; onPress?: () => void }) {
  const t = useTokens();
  const lang = useLang();
  const drank = ml > 0;
  return (
    <Pressable testID="home-water" accessibilityRole="button" onPress={onPress} style={{ flex: 1 }}>
      <Card style={{ flexGrow: 1, padding: 10 }}>
        <View style={{ flex: 1, gap: 4, justifyContent: 'space-between' }}>
          <CardLabel>{tr(lang, 'screen.water')}</CardLabel>
          {drank ? (
            <Figure value={dec(ml / 1000, 1)} aside={`${tr(lang, 'unit.of')} ${dec(target / 1000, 0)} ${tr(lang, 'unit.liter')}`} />
          ) : (
            <NoReading>{tr(lang, 'progress.none')}</NoReading>
          )}
          {/* no reading is one quiet line, the same in every screen: the glass and its
              plus only make sense once there is a level to draw */}
          {drank ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
              <WaterGlass fill={target > 0 ? ml / target : 0} height={64} />
              <Pressable testID="water-add" accessibilityRole="button" onPress={onAdd} hitSlop={8}>
                <PlusCircle size={34} color={t.color.textInverse} background={t.color.accent} />
              </Pressable>
            </View>
          ) : (
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim, textAlign: 'right' }}>
              {tr(lang, 'progress.tapToLog')}
            </Text>
          )}
        </View>
      </Card>
    </Pressable>
  );
}

/** Weight: the latest reading, how far along the goal he is, and the month's change. */
function WeightCard({ onPress }: { onPress?: () => void }) {
  const t = useTokens();
  const lang = useLang();
  const [profile] = useProfile();
  const history = useWeightHistory();
  const entries = Object.entries(history).sort((a, b) => a[0].localeCompare(b[0]));
  const latest = entries.length ? entries[entries.length - 1][1] : profile.weightKg;
  const monthAgo = new Date();
  monthAgo.setDate(monthAgo.getDate() - 30);
  const monthKey = `${monthAgo.getFullYear()}-${`${monthAgo.getMonth() + 1}`.padStart(2, '0')}-${`${monthAgo.getDate()}`.padStart(2, '0')}`;
  const inMonth = entries.filter(([date]) => date >= monthKey);
  const monthDelta = inMonth.length >= 2 ? inMonth[inMonth.length - 1][1] - inMonth[0][1] : null;
  /*
   * The bar is the distance from where he started to the goal he set. With no goal
   * there is nothing for it to measure, so it is not drawn at all rather than drawn
   * against a number that does not exist.
   */
  const goal = profile.goalWeightKg;
  const start = profile.startWeightKg ?? profile.weightKg;
  /* the date of the reading the number comes from, so the card is a measurement, not a mood */
  const lastKey = entries.length ? entries[entries.length - 1][0] : null;
  const lastLabel = lastKey
    ? `${Number(lastKey.slice(8, 10))} ${monthTitle(lang, Number(lastKey.slice(5, 7)) - 1)}`
    : null;
  const progress = goal === null || goal === start ? null : Math.max(0, Math.min(1, (latest - start) / (goal - start)));
  return (
    <Pressable testID="home-weight" accessibilityRole="button" onPress={onPress} style={{ flex: 1 }}>
      <Card style={{ flexGrow: 1, padding: 10 }}>
        <View style={{ flex: 1, gap: 4, justifyContent: 'space-between' }}>
          <CardLabel>{tr(lang, 'home.weight')}</CardLabel>
          <Figure value={dec(latest, 1)} aside={tr(lang, 'unit.kg')} />
          {lastLabel ? (
            <Text numberOfLines={1} style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim, textAlign: 'right' }}>
              {tr(lang, 'home.lastWeighed', { d: lastLabel })}
            </Text>
          ) : null}
          {monthDelta !== null ? (
            <Text numberOfLines={1} style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textMuted, textAlign: 'right' }}>
              {tr(lang, 'home.weightChange', { v: `\u2066${monthDelta < 0 ? '−' : '+'}${dec(Math.abs(monthDelta), 1)}\u2069` })}
            </Text>
          ) : null}
          {progress === null ? null : (
            <>
              {/* the bar is the road between the two numbers printed under it, nothing else */}
              <View style={{ height: 8, borderRadius: 4, backgroundColor: 'rgba(244, 245, 246, 0.18)', overflow: 'hidden' }}>
                <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${Math.round(progress * 100)}%`, backgroundColor: t.color.accent }} />
              </View>
              <Text numberOfLines={1} style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim, textAlign: 'right' }}>
                {tr(lang, 'home.goalLine', { a: dec(start, 1), b: dec(goal as number, 1) })}
              </Text>
            </>
          )}
          <Chip testID="home-weight-month">
            {progress === null
              ? tr(lang, 'home.setGoal')
              : Math.abs((goal as number) - latest) < 0.05
                ? tr(lang, 'home.goalReached')
                : tr(lang, 'home.weightLeft', { v: dec(Math.abs((goal as number) - latest), 1) })}
          </Chip>
        </View>
      </Card>
    </Pressable>
  );
}

/** The three things he does from this screen. */
function ActionRow({
  onLog,
  onWater,
  onData,
}: {
  onLog?: () => void;
  onWater?: () => void;
  onData?: () => void;
}) {
  const t = useTokens();
  const lang = useLang();
  const chip = {
    flex: 1,
    height: 40,
    borderRadius: t.radius.md,
    backgroundColor: t.color.surfaceRaised,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    justifyContent: 'center' as const,
    gap: 6,
  };
  const label = { fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.text } as const;
  return (
    <View style={{ flexDirection: 'row', gap: 8 }}>
      <Pressable testID="home-log" accessibilityRole="button" onPress={onLog} style={chip}>
        <Text style={label}>{tr(lang, 'home.logBtn')}</Text>
      </Pressable>
      <Pressable testID="home-add-water" accessibilityRole="button" onPress={onWater} style={chip}>
        <Text style={label}>{tr(lang, 'home.addWaterBtn')}</Text>
      </Pressable>
      <Pressable testID="home-data" accessibilityRole="button" onPress={onData} style={chip}>
        <BarsGlyph size={14} color={t.color.textMuted} />
        <Text style={label}>{tr(lang, 'home.dataBtn')}</Text>
      </Pressable>
    </View>
  );
}

export type ScreenName = 'home' | 'workout' | 'plan' | 'nutrition' | 'profile' | 'picker' | 'stack' | 'water' | 'steps' | 'steps-gate' | 'progress' | 'plan-builder';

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
  const water = useWater();
  const waterMl = waterMlTotal(water);
  const steps = useStepsWeek();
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
  /*
   * The page is one screen tall and the cards share the slack: flexGrow alone does
   * nothing inside a ScrollView, whose content container is as tall as its content,
   * so the height is stated once and the rows divide it.
   */
  const { height: windowHeight } = useWindowDimensions();
  const fillHeight = Math.max(0, windowHeight - tabBarInset - 16);
  return (
    <View style={{ flex: 1, overflow: 'hidden' }}>
      <Scroll
        testID="home-scroll"
        style={{ flex: 1, overflow: 'hidden' }}
        {...(live ? { showsVerticalScrollIndicator: false, contentContainerStyle: { paddingBottom: tabBarInset + 16, flexGrow: 1 } } : {})}
      >
        <View testID="home-content" style={live ? { position: 'relative', minHeight: fillHeight } : { position: 'absolute', top: -scroll, left: 0, right: 0 }}>
          <Header
            onOpenProfile={() => go?.('profile')}
            onOpenNotifications={() => go?.('profile')}
            onToggleLang={() => {
              // eslint-disable-next-line @typescript-eslint/no-var-requires, global-require
              const { setLang } = require('./lang') as typeof import('./lang');
              setLang(lang === 'ar' ? 'en' : 'ar');
            }}
          />
          <TitleRow />

          <View style={{ paddingHorizontal: 16, gap: 8, flexGrow: 1 }}>
            <SessionCard rest={rest} onStart={() => go?.(rest ? 'stack' : 'workout')} />

            <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1 }}>
              <CaloriesCard onPress={() => go?.('nutrition')} />
              <StepsCard
                steps={steps}
                onPress={() => go?.('steps')}
                onGoal={() => {
                  /* the goal lives in شخصي, closed by default: this only opens the field */
                  requestFocus('stepsGoal');
                  go?.('profile');
                }}
              />
            </View>

            <View style={{ flexDirection: 'row', gap: 10, flexGrow: 1 }}>
              <WeightCard
                onPress={() => {
                  /* the field lives in شخصي: park the intent, then navigate */
                  requestFocus('weight');
                  go?.('profile');
                }}
              />
              <WaterCard
                ml={waterMl}
                target={waterTargetFor(profile)}
                onAdd={addWater}
                onPress={() => go?.('water')}
              />
            </View>

            <ActionRow
              onLog={() => go?.('nutrition')}
              onWater={addWater}
              onData={() => go?.('steps')}
            />

            <View style={{ height: 8 }} />
          </View>
        </View>
      </Scroll>

      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 96 }}>
        <Svg width="100%" height="100%">
          <Defs>
            <LinearGradient id="homeBottomFade" x1="0" y1="0" x2="0" y2="1">
              {/*
                Opaque where the bar sits and only there: the field is the bar's own
                colour before its top edge, so the last card dissolves into it instead
                of being sliced by it.
              */}
              <Stop offset="0" stopColor={t.color.canvas} stopOpacity="0" />
              <Stop offset="0.35" stopColor={t.color.canvas} stopOpacity="0.35" />
              <Stop offset="0.7" stopColor={t.color.canvas} stopOpacity="0.95" />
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
          { label: tr(lang, 'tab.plan'), icon: <DumbbellIcon size={22} strokeWidth={2} color={t.color.textMuted} />, onPress: () => go?.('plan') },
          { label: tr(lang, 'tab.food'), icon: <UtensilsIcon size={22} strokeWidth={2} color={t.color.textMuted} />, onPress: () => go?.('nutrition') },
          { label: tr(lang, 'tab.steps'), icon: <ChartColumnIcon size={22} strokeWidth={2} color={t.color.textMuted} />, onPress: () => go?.('progress') },
          { label: tr(lang, 'tab.profile'), icon: <PersonIcon size={22} strokeWidth={2} color={t.color.textMuted} />, onPress: () => go?.('profile') },
        ]}
        style={{ position: 'absolute', left: 0, right: 0, bottom: bottomInset }}
      />
    </View>
  );
}
