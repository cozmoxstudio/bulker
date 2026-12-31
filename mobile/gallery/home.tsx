import React from 'react';
import { useWindowDimensions, View, Text, Pressable, ScrollView } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Rect, Stop, ClipPath } from 'react-native-svg';
import { useTokens } from '../lib/theme/ThemeProvider';
import { useTabBarInset } from '../lib/theme/insets';
import { num, formatInt, countUnit } from '../lib/i18n/format';
import {
  GlassTabBar, BarStrip, HouseIcon, ClipboardIcon, TrendIcon, PersonIcon, DumbbellIcon, Num, CountingNum,
} from '../lib/index';
import { todayIndex, waterCupMl, computeTargets } from './data';
import { useLang } from './lang';
import { useTodaySession } from './plan-source';
import { requestFocus } from './focus';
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

function PencilGlyph({ size = 15, color }: { size?: number; color: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4 20h4l10-10-4-4L4 16v4Z" stroke={color} strokeWidth={1.7} fill="none" strokeLinejoin="round" />
      <Path d="M13.5 6.5l4 4" stroke={color} strokeWidth={1.7} strokeLinecap="round" />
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
function WaterGlass({ fill, height = 74 }: { fill: number; height?: number }) {
  const t = useTokens();
  const w = Math.round(height * 0.74);
  const pct = Math.max(0, Math.min(1, fill));
  const top = 6;
  const bottom = height - 6;
  const waterTop = bottom - (bottom - top) * pct;
  return (
    <Svg width={w} height={height}>
      <Defs>
        <ClipPath id="glassClip">
          <Path d={`M6 ${top} H${w - 6} L${w - 12} ${bottom - 4} Q${w - 13} ${bottom} ${w - 18} ${bottom} H18 Q13 ${bottom} 12 ${bottom - 4} Z`} />
        </ClipPath>
      </Defs>
      <Rect x="0" y={waterTop} width={w} height={height - waterTop} fill={t.color.info} clipPath="url(#glassClip)" />
      <Path
        d={`M6 ${top} H${w - 6} L${w - 12} ${bottom - 4} Q${w - 13} ${bottom} ${w - 18} ${bottom} H18 Q13 ${bottom} 12 ${bottom - 4} Z`}
        stroke="rgba(244, 242, 239, 0.55)"
        strokeWidth={2}
        fill="none"
        strokeLinejoin="round"
      />
    </Svg>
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
      style={{ flexDirection: 'row', direction: 'ltr', alignItems: 'center', paddingHorizontal: 20, paddingTop: 20, paddingBottom: 4 }}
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

/** The page's title and the way into the answers behind it. */
function TitleRow({ onEdit }: { onEdit?: () => void }) {
  const t = useTokens();
  const lang = useLang();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 8 }}>
      <Text style={{ fontFamily: t.fonts.bodyBold, fontSize: t.type.title, color: t.color.text }}>{tr(lang, 'home.todayTitle')}</Text>
      <Pressable
        testID="home-edit"
        accessibilityRole="button"
        onPress={onEdit}
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 6,
          paddingHorizontal: t.space.lg,
          height: 32,
          borderRadius: t.radius.pill,
          backgroundColor: t.color.surfaceRaised,
        }}
      >
        <PencilGlyph size={14} color={t.color.textMuted} />
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>{tr(lang, 'home.edit')}</Text>
      </Pressable>
    </View>
  );
}

/**
 * Day, week, month, year.
 *
 * Only the day is a range this screen can answer from what it holds: Health Connect
 * is read a week at a time and the logs are per day. The other three are drawn, and
 * disabled, rather than wired to the day's numbers and pretending - a switch that
 * changes nothing is a lie about what the screen knows.
 */
function RangeSwitch() {
  const t = useTokens();
  const lang = useLang();
  const items = [tr(lang, 'range.day'), tr(lang, 'range.week'), tr(lang, 'range.month'), tr(lang, 'range.year')];
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        marginHorizontal: 20,
        marginBottom: 8,
        borderRadius: t.radius.pill,
        backgroundColor: t.color.surface,
        padding: 4,
      }}
    >
      {items.map((label, i) => {
        const active = i === 0;
        return (
          <React.Fragment key={label}>
            {i > 0 ? <View style={{ width: 1, height: 18, backgroundColor: t.color.line }} /> : null}
            <Pressable
              testID={`home-range-${i}`}
              accessibilityRole="button"
              accessibilityState={{ selected: active, disabled: !active }}
              disabled={!active}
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
                  opacity: active ? 1 : 0.55,
                }}
              >
                {label}
              </Text>
            </Pressable>
          </React.Fragment>
        );
      })}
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
        <Text style={[caption, { textAlign: 'left' }]}>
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
function StepsCard({ steps, onPress }: { steps: Series; onPress?: () => void }) {
  const t = useTokens();
  const lang = useLang();
  const goal = useStepsGoal();
  const today = steps.slots[steps.slots.length - 1]?.value ?? null;
  const left = Math.max(0, goal - (today ?? 0));
  const caption = { fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim } as const;
  return (
    <Pressable testID="home-steps" accessibilityRole="button" onPress={onPress} style={{ flex: 1 }}>
      <Card style={{ flexGrow: 1, padding: 10 }}>
        <View style={{ gap: 3 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, justifyContent: 'flex-end' }}>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted }}>{tr(lang, 'home.steps')}</Text>
            {/* Health Connect's state, as a dot on the card it feeds rather than a row of its own */}
            <View
              style={{
                width: 7,
                height: 7,
                borderRadius: 4,
                backgroundColor: steps.status === 'granted' ? t.color.success : t.color.textDim,
              }}
            />
          </View>
          {today === null ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 4 }}>
              <TrendIcon size={14} strokeWidth={2} color={t.color.textDim} />
              <Text numberOfLines={2} style={{ flex: 1, fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
                {steps.status === 'loading' ? tr(lang, 'steps.reading') : steps.status === 'granted' ? tr(lang, 'steps.noWeek') : tr(lang, 'steps.unsupported')}
              </Text>
            </View>
          ) : (
            <>
              <View style={{ gap: 1 }}>
                <Num size={t.type.title}>{int(today)}</Num>
                <Text numberOfLines={1} style={caption}>{tr(lang, 'home.goalFrom', { n: int(goal) })}</Text>
              </View>
              <BarStrip
                values={steps.slots.map((s) => s.value ?? 0)}
                missing={steps.slots.map((s) => s.value === null)}
                height={34}
                printToday={false}
                labels={steps.slots.map((s) => s.label)}
              />
              <Chip testID="home-steps-left">{tr(lang, 'home.leftChip', { n: int(left) })}</Chip>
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
  const eaten = mealTotals(useMeals()).kcal;
  const left = Math.max(0, target - eaten);
  const caption = { fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim } as const;
  /* the week's bars are the days he logged: a day with no entry is a gap, not a zero */
  const days = lastSevenDays();
  const byDate = new Map(logs.intake.map((d) => [d.date, d.kcal]));
  const values = days.map((d) => {
    const key = `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`;
    return byDate.get(key) ?? 0;
  });
  const missing = days.map((d) => {
    const key = `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`;
    return !byDate.has(key);
  });
  const labels = days.map((d) => WEEKDAY_AR[d.getDay()]);
  return (
    <Pressable testID="home-calories" accessibilityRole="button" onPress={onPress} style={{ flex: 1 }}>
      <Card style={{ flexGrow: 1, padding: 10 }}>
        <View style={{ gap: 3 }}>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted, textAlign: 'right' }}>
            {tr(lang, 'home.calories')}
          </Text>
          <View style={{ gap: 1 }}>
            <Num size={t.type.title}>{int(eaten)}</Num>
            <Text numberOfLines={1} style={caption}>{tr(lang, 'home.goalFrom', { n: int(target) })}</Text>
          </View>
          <BarStrip values={values} missing={missing} height={26} printToday={false} labels={labels} />
          <Chip testID="home-calories-left">{tr(lang, 'home.leftChip', { n: int(left) })}</Chip>
        </View>
      </Card>
    </Pressable>
  );
}

/** Water: the glass, the day's litres and one tap to add a cup. */
function WaterCard({ ml, target, onAdd, onPress }: { ml: number; target: number; onAdd?: () => void; onPress?: () => void }) {
  const t = useTokens();
  const lang = useLang();
  return (
    <Pressable testID="home-water" accessibilityRole="button" onPress={onPress} style={{ flex: 1 }}>
      <Card style={{ flexGrow: 1, padding: 10 }}>
        <View style={{ gap: 4 }}>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted, textAlign: 'right' }}>
            {tr(lang, 'screen.water')}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5 }}>
            <Num size={t.type.title}>{dec(ml / 1000, 1)}</Num>
            <Text numberOfLines={1} style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
              {`${tr(lang, 'unit.of')} ${dec(target / 1000, 0)} ${tr(lang, 'unit.liter')}`}
            </Text>
          </View>
          <View style={{ direction: 'ltr', alignItems: 'flex-start', gap: 0 }}>
            <WaterGlass fill={target > 0 ? ml / target : 0} height={40} />
            <Pressable testID="water-add" accessibilityRole="button" onPress={onAdd} hitSlop={8}>
              <PlusCircle size={32} color={t.color.textInverse} background={t.color.accent} />
            </Pressable>
          </View>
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
  const progress = goal === null || goal === start ? null : Math.max(0, Math.min(1, (latest - start) / (goal - start)));
  return (
    <Pressable testID="home-weight" accessibilityRole="button" onPress={onPress} style={{ flex: 1 }}>
      <Card style={{ flexGrow: 1, padding: 10 }}>
        <View style={{ gap: 4 }}>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted, textAlign: 'right' }}>
            {tr(lang, 'home.weight')}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5 }}>
            <Num size={t.type.title}>{dec(latest, 1)}</Num>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{tr(lang, 'unit.kg')}</Text>
          </View>
          {progress === null ? null : (
            <View style={{ height: 4, borderRadius: 2, backgroundColor: TRACK, overflow: 'hidden' }}>
              <View style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${Math.round(progress * 100)}%`, backgroundColor: t.color.accent }} />
            </View>
          )}
          <Chip testID="home-weight-month">
            {progress === null
              ? tr(lang, 'home.setGoal')
              : monthDelta === null
                ? tr(lang, 'home.goalWeight', { n: dec(goal as number, 1) })
                : tr(lang, 'home.weightMonth', { v: `${monthDelta >= 0 ? '+' : ''}${dec(monthDelta, 1)}` })}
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
  return (
    <View style={{ flex: 1, overflow: 'hidden' }}>
      <Scroll
        testID="home-scroll"
        style={{ flex: 1, overflow: 'hidden' }}
        {...(live ? { showsVerticalScrollIndicator: false, contentContainerStyle: { paddingBottom: tabBarInset + 16 } } : {})}
      >
        <View testID="home-content" style={live ? { position: 'relative' } : { position: 'absolute', top: -scroll, left: 0, right: 0 }}>
          <Header
            onOpenProfile={() => go?.('profile')}
            onOpenNotifications={() => go?.('profile')}
            onToggleLang={() => {
              // eslint-disable-next-line @typescript-eslint/no-var-requires, global-require
              const { setLang } = require('./lang') as typeof import('./lang');
              setLang(lang === 'ar' ? 'en' : 'ar');
            }}
          />
          <TitleRow onEdit={() => go?.('profile')} />
          <RangeSwitch />

          <View style={{ paddingHorizontal: 20, gap: 8 }}>
            <SessionCard rest={rest} onStart={() => go?.(rest ? 'stack' : 'workout')} />

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <CaloriesCard onPress={() => go?.('nutrition')} />
              <StepsCard steps={steps} onPress={() => go?.('steps')} />
            </View>

            <View style={{ flexDirection: 'row', gap: 10 }}>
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
          { label: tr(lang, 'tab.food'), icon: <ClipboardIcon size={22} strokeWidth={2} color={t.color.textMuted} />, onPress: () => go?.('nutrition') },
          { label: tr(lang, 'tab.steps'), icon: <TrendIcon size={22} strokeWidth={2} color={t.color.textMuted} />, onPress: () => go?.('steps') },
          { label: tr(lang, 'tab.profile'), icon: <PersonIcon size={22} strokeWidth={2} color={t.color.textMuted} />, onPress: () => go?.('profile') },
        ]}
        style={{ position: 'absolute', left: 0, right: 0, bottom: bottomInset }}
      />
    </View>
  );
}
