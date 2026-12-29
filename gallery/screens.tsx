import React from 'react';
import { createRoot } from 'react-dom/client';
import { View, Text, Image, StyleSheet } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { ThemeProvider, useTokens } from '../src/theme/ThemeProvider';
import { num } from '../src/i18n/format';
import { Home } from './home';
import { WorkoutScreen } from './workout';
import { PlanScreen } from './plan';
import { GeneratedPlan } from './plan-generated';
import { engine } from './plan-data';
import { useProfile } from './store';
import { requestFocus } from './focus';

/* The generated plan screen is not reachable from the tab shell, so the preview mounts it
   directly with a real engine run: every number in it is the engine's own output. */
const demoProfile = {
  sex: 'male' as const, age: 23, height_cm: 178, weight_kg: 82,
  experience: 'intermediate' as const, days_per_week: 4, equipment: 'full_gym' as const,
  goal: 'hypertrophy' as const, activity_level: 'moderate', session_minutes: 60, injuries: [],
};
const demoPlan = engine.generate(demoProfile as any);

/* A profile whose plan has no uncovered muscles, no library gaps and no volume shortfall: the
   "plan numbers" panel must not appear there at all. */
const cleanProfile = { ...demoProfile, experience: 'novice' as const, days_per_week: 3 };
const cleanPlan = engine.generate(cleanProfile as any);

/* A plan built from the profile the store holds right now: the stale banner must stay hidden. */
function MatchedPlan() {
  const [profile] = useProfile();
  const plan = React.useMemo(() => engine.generate(profile as any), [profile]);
  return (plan as any).days ? <GeneratedPlan plan={plan as any} /> : <View />;
}
import { ExerciseTracker } from './exercise';
import { NutritionScreen } from './nutrition';
import { PlanPicker } from './plan-pick';
import { PlateStack } from './plate-stack';
import { ProfileScreen } from './profile';
import { WaterLog } from './water-log';
import { StepsScreen, StepsGate } from './steps';
import { weekDays, todaySession } from './data';
import {
  TopAppBar, NavBar, BottomTabBar, Tabs, SectionHeaderRow, StatTile, StreakTile, MiniStat,
  PlanCard, ExerciseCard, CoachCard, ActionCard, NumberedRow, CheckRow, ListRow, ListRowSwitch,
  AddRow, SplitStatTile, StatTileTrend, TagGroup, ProfileHeader,
  GoalBar, MacroBar, CalorieRing, TimerBar, SegmentedProgress, LabeledProgressBar,
  StepDots, PrimaryButton, SecondaryButton, GhostButton, WeekStrip, StatusDot,
  HouseIcon, ClipboardIcon, TrendIcon, PersonIcon, DumbbellIcon, BackGlyph, CloseGlyph, ActionCircle,
  DualStepper, TimerStepper, Switch,
  GradientBackground, GlassPanel, GlassChip, GlassTabBar, Pill, DumbbellGlyph, PlusGlyph,
} from '../src/index';

/* Opens «حسابي» the way the home weight card does: ask for the field, then mount the screen. */
function ProfileFocusWeight() {
  const [round, setRound] = React.useState(0);
  React.useEffect(() => { requestFocus('weight'); setRound(1); }, []);
  return <ProfileScreen key={round} />;
}

function Frame({ id, children, h = 844 }: { id: string; children: React.ReactNode; h?: number }) {
  const t = useTokens();
  return (
    <View testID={`screen-${id}`} style={{ width: 390, height: h, backgroundColor: t.color.canvas, overflow: 'hidden' }}>
      {children}
    </View>
  );
}

function Screen({ children, pad = 16 }: { children: React.ReactNode; pad?: number }) {
  return <View style={{ flex: 1, paddingHorizontal: pad, paddingTop: 8, gap: 14 }}>{children}</View>;
}

function TabBar({ active }: { active: number }) {
  const t = useTokens();
  const c = (on: boolean) => (on ? t.color.accent : t.color.textDim);
  return (
    <BottomTabBar
      active={active}
      items={[
        { label: 'الرئيسية', icon: <HouseIcon size={23} color={c(active === 0)} /> },
        { label: 'الخطة', icon: <ClipboardIcon size={22} color={c(active === 1)} /> },
        { label: 'التقدم', icon: <TrendIcon size={23} strokeWidth={2.4} color={c(active === 2)} /> },
        { label: 'حسابي', icon: <PersonIcon size={24} color={c(active === 3)} /> },
      ]}
    />
  );
}

/** One cell inside the glass stat panel: label, numeral, unit. */
function GlassStat({ label, value, unit, delta }: { label: string; value: string; unit?: string; delta?: string }) {
  const t = useTokens();
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 3 }}>
        <Text style={{ fontFamily: t.fonts.numerals, fontSize: t.type.bodyLg, color: t.color.text, fontVariant: ['tabular-nums'] }}>{value}</Text>
        {unit ? <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted }}>{unit}</Text> : null}
      </View>
      {delta ? (
        <Text style={{ fontFamily: t.fonts.numerals, fontSize: t.type.micro, color: t.color.accent }}>{`+${delta}`}</Text>
      ) : null}
    </View>
  );
}

// Hero framing. The photo is 756x1344 and the hero is 390x326, so a plain
// cover shows a full-body squat at a third of the frame with the ceiling on
// top. It is scaled up and offset so his face sits at FACE_AT (clear of the
// greeting at 54-110) and the bar and plates fill the bottom of the hero.
const HERO_H = 326;
const HERO_SCALE = 1.25;
const HERO_W = Math.round(390 * HERO_SCALE);
const HERO_IMG_H = Math.round(HERO_W * (1344 / 756));
const FACE_Y = 470; // his eyes in the original 756x1344
const FACE_AT = 180; // where the eyes should land inside the hero
const HERO_TOP = -Math.round((FACE_Y / 1344) * HERO_IMG_H - FACE_AT);
const HERO_LEFT = -Math.round((HERO_W - 390) / 2);

function Workout() {
  const t = useTokens();
  return (
    <Screen pad={0}>
      <View style={{ paddingHorizontal: 16 }}>
        <NavBar title="تمرين النهارده" left={<BackGlyph size={16} color={t.color.text} />} right={<CloseGlyph size={14} color={t.color.textDim} />} />
      </View>
      <View style={{ paddingHorizontal: 16, gap: 12 }}>
        <TimerBar elapsed={1320} total={3600} />
        <StepDots count={6} current={3} />
        <ExerciseCard name="بنش برس مستوي" sets={4} reps="8-10" muscle="صدر" />
        <DualStepper weight={80} reps={8} />
        <View style={{ gap: 4 }}>
          <CheckRow title="مجموعة 1" subtitle="80 كجم × 10" done />
          <CheckRow title="مجموعة 2" subtitle="80 كجم × 8" done />
          <CheckRow title="مجموعة 3" subtitle="82.5 كجم × 8" done={false} />
        </View>
        <TimerStepper seconds={90} />
      </View>
      <View style={{ marginTop: 'auto' }} />
      <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 16, paddingBottom: 18, paddingTop: 12, borderTopWidth: 1, borderColor: t.color.line }}>
        <View style={{ flex: 1 }}><PrimaryButton label="خلص المجموعة" onPress={() => {}} /></View>
        <SecondaryButton label="راحة" onPress={() => {}} />
      </View>
    </Screen>
  );
}

function Plan() {
  const t = useTokens();
  return (
    <Screen>
      <TopAppBar title="الخطة" subtitle="تضخيم · 12 أسبوع" />
      <Tabs items={['الأسبوع', 'الشهر', 'السجل']} active={0} />
      <WeekStrip days={weekDays} />
      <SegmentedProgress segments={weekDays.length} done={weekDays.filter((d) => d.state === 'done').length} />
      <SectionHeaderRow title="أيام التمرين" action="تعديل" />
      <View style={{ gap: 2 }}>
        <NumberedRow index={1} title="دفع · صدر وكتف" meta="6 تمارين" />
        <NumberedRow index={2} title="سحب · ظهر وباي" meta="5 تمارين" />
        <NumberedRow index={3} title="رجل · كامل" meta="7 تمارين" />
        <NumberedRow index={4} title="راحة نشطة" meta="كارديو 20 د" />
      </View>
      <LabeledProgressBar label="إلتزام الشهر" percent={78} value="78%" />
      <CoachCard name="كابتن كريم" quote="الوزن زاد 2 كيلو في 3 أسابيع، كمّل على نفس السعرات." initials="ك" />
      <ActionCard title="ابدأ تمرين النهارده" subtitle="دفع · صدر وكتف · 6 تمارين" />
      <View style={{ marginTop: 'auto' }} />
      <TabBar active={1} />
    </Screen>
  );
}

function Nutrition() {
  const t = useTokens();
  return (
    <Screen>
      <TopAppBar title="التغذية" subtitle="النهارده · الأربع 21 ديسمبر" />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16 }}>
        <CalorieRing eaten={2180} target={2600} />
        <View style={{ flex: 1, gap: 10 }}>
          <MacroBar protein={160} carbs={240} fat={70} />
        </View>
      </View>
      <SectionHeaderRow title="الوجبات" action="3 وجبات" />
      <View style={{ gap: 2 }}>
        <ListRow title="فطار" subtitle="شوفان وحليب وبيض" leading={<StatusDot tone="success" />} trailing={<Text style={{ fontFamily: t.fonts.numerals, fontSize: t.type.caption, color: t.color.text }}>{num(620)}</Text>} chevron />
        <ListRow title="غدا" subtitle="فراخ ورز وخضار" leading={<StatusDot tone="success" />} trailing={<Text style={{ fontFamily: t.fonts.numerals, fontSize: t.type.caption, color: t.color.text }}>{num(980)}</Text>} chevron />
        <ListRow title="سناك" subtitle="جبنة وزيتون" leading={<StatusDot tone="warn" />} trailing={<Text style={{ fontFamily: t.fonts.numerals, fontSize: t.type.caption, color: t.color.text }}>{num(580)}</Text>} chevron />
        <AddRow label="ضيف وجبة" />
      </View>
      <GoalBar label="بروتين" done={160} total={190} unit="جم" />
      <CoachCard name="كابتن كريم" quote="فاضل 420 سعرة، خليها زبادي ومكسرات قبل النوم." initials="ك" />
      <View style={{ marginTop: 'auto' }} />
      <TabBar active={2} />
    </Screen>
  );
}

function Profile() {
  const t = useTokens();
  return (
    <Screen>
      <ProfileHeader name="مستخدم" meta="23 سنة · 82 كجم · هدف تضخيم" initials="م" />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><MiniStat label="تمارين" value="84" /></View>
        <View style={{ flex: 1 }}><MiniStat label="أيام متتالية" value="12" /></View>
        <View style={{ flex: 1 }}><MiniStat label="ساعات" value="63" /></View>
      </View>
      <SplitStatTile leftLabel="الأسبوع ده" leftValue="4" rightLabel="الأسبوع اللي فات" rightValue="3" />
      <SectionHeaderRow title="الإنجازات" />
      <TagGroup tags={['12 يوم متتالي', 'أول 100 تمرين', 'أعلى بنش 90']} />
      <SectionHeaderRow title="الإعدادات" />
      <View style={{ gap: 2 }}>
        <ListRowSwitch title="إشعارات التمرين" subtitle="تنبيه قبل الجلسة بساعة" right={<Switch on onChange={() => {}} />} />
        <ListRow title="الاشتراك" subtitle="خطة التضخيم · متجدد" chevron />
        <ListRow title="وحدة الوزن" subtitle="كيلوجرام" chevron />
      </View>
      <View style={{ marginTop: 'auto' }} />
      <GhostButton label="تسجيل خروج" onPress={() => {}} />
      <TabBar active={3} />
    </Screen>
  );
}


/** The tab bar on its own, for review: one row per active tab, so every icon
 *  shows in both its resting and active state. */
function TabBars() {
  const t = useTokens();
  const on = (b: boolean) => (b ? t.color.accent : t.color.textMuted);
  const four = (a: number) => [
    { label: 'الرئيسية', icon: <HouseIcon size={23} color={on(a === 0)} /> },
    { label: 'الخطة', icon: <ClipboardIcon size={22} color={on(a === 1)} /> },
    { label: 'التقدم', icon: <TrendIcon size={23} strokeWidth={2.4} color={on(a === 2)} /> },
    { label: 'حسابي', icon: <PersonIcon size={24} color={on(a === 3)} /> },
  ];
  const dumbbell = <DumbbellIcon size={23} color={t.color.textInverse} />;
  return (
    <View testID="screen-tabs" style={{ width: 390, height: 372, overflow: 'hidden' }}>
      <GradientBackground style={{ flex: 1, justifyContent: 'flex-end', gap: 14, paddingVertical: 20 }}>
        {[0, 1, 2, 3].map((a) => (
          <GlassTabBar key={a} active={a} items={four(a)} fab={{ label: 'ابدأ تمرين', icon: dumbbell }} fabInline />
        ))}
      </GradientBackground>
    </View>
  );
}


/** The bar's action circle on its own, at actual size, for review. */
function ActionCircleReview() {
  const t = useTokens();
  return (
    <View testID="screen-tabs-circle" style={{ width: 390, height: 150, overflow: 'hidden' }}>
      <GradientBackground style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActionCircle icon={<DumbbellIcon size={23} color={t.color.textInverse} />} label="ابدأ تمرين" />
      </GradientBackground>
    </View>
  );
}

export const screens = [
  { id: 'tabs-circle', h: 150, node: <ActionCircleReview /> },
  { id: 'tabs', h: 372, node: <TabBars /> },
  { id: 'home', node: <GradientBackground style={{ flex: 1 }}><Home mode="training" scroll={0} /></GradientBackground> },
  { id: 'home-lower', node: <GradientBackground style={{ flex: 1 }}><Home mode="training" scroll={589} /></GradientBackground> },
  { id: 'home-rest', node: <GradientBackground style={{ flex: 1 }}><Home mode="rest" scroll={0} /></GradientBackground> },
  { id: 'home-rest-lower', node: <GradientBackground style={{ flex: 1 }}><Home mode="rest" scroll={589} /></GradientBackground> },
  { id: 'workout', node: <GradientBackground style={{ flex: 1 }}><WorkoutScreen /></GradientBackground> },
  { id: 'plan', node: <GradientBackground style={{ flex: 1 }}><PlanScreen /></GradientBackground> },
  { id: 'plan-generated', node: <GradientBackground style={{ flex: 1 }}>{(demoPlan as any).days ? <GeneratedPlan plan={demoPlan as any} /> : <View />}</GradientBackground> },
  { id: 'plan-generated-matched', node: <GradientBackground style={{ flex: 1 }}><MatchedPlan /></GradientBackground> },
  { id: 'plan-generated-clean', node: <GradientBackground style={{ flex: 1 }}>{(cleanPlan as any).days ? <GeneratedPlan plan={cleanPlan as any} showReview={false} /> : <View />}</GradientBackground> },
  { id: 'exercise', node: <GradientBackground style={{ flex: 1 }}><ExerciseTracker exercise={todaySession.exercises[0]} recorded={[{ weight: 40, reps: 9, rir: 2, done: true }, { weight: 40, reps: 8, rir: 3, done: true }]} /></GradientBackground> },
  { id: 'nutrition', node: <GradientBackground style={{ flex: 1 }}><NutritionScreen /></GradientBackground> },
  { id: 'plan-pick', node: <GradientBackground style={{ flex: 1 }}><PlanPicker /></GradientBackground> },
  { id: 'plate-stack', node: <GradientBackground style={{ flex: 1 }}><PlateStack /></GradientBackground> },
  { id: 'profile', node: <GradientBackground style={{ flex: 1 }}><ProfileScreen /></GradientBackground> },
  { id: 'profile-focus-weight', node: <GradientBackground style={{ flex: 1 }}><ProfileFocusWeight /></GradientBackground> },
  { id: 'water-log', node: <GradientBackground style={{ flex: 1 }}><WaterLog /></GradientBackground> },
  { id: 'steps-gate', node: <GradientBackground style={{ flex: 1 }}><StepsGate /></GradientBackground> },
  { id: 'steps', node: <GradientBackground style={{ flex: 1 }}><StepsScreen /></GradientBackground> },
];

function Root() {
  const t = useTokens();
  return (
    <View style={{ backgroundColor: '#070910', gap: 20, padding: 20, alignItems: 'center' }}>
      {screens.map((s) => (
        <View key={s.id} style={{ borderWidth: 1, borderColor: t.color.lineStrong }}>
          <Frame id={s.id} h={(s as { h?: number }).h}>{s.node}</Frame>
        </View>
      ))}
    </View>
  );
}

createRoot(document.getElementById('root')!).render(
  <ThemeProvider direction="rtl">
    <Root />
  </ThemeProvider>,
);
