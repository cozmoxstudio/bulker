import React from 'react';
import { createRoot } from 'react-dom/client';
import { View, Text } from 'react-native';
import { ThemeProvider, useTokens } from '../src/theme/ThemeProvider';
import { num } from '../src/i18n/format';
import {
  TopAppBar, NavBar, BottomTabBar, Tabs, SectionHeaderRow, StatTile, StreakTile, MiniStat,
  PlanCard, ExerciseCard, CoachCard, ActionCard, NumberedRow, CheckRow, ListRow, ListRowSwitch,
  AddRow, SplitStatTile, StatTileTrend, TagGroup, ProfileHeader,
  GoalBar, MacroBar, CalorieRing, TimerBar, SegmentedProgress, LabeledProgressBar,
  StepDots, PrimaryButton, SecondaryButton, GhostButton, WeekStrip, StatusDot,
  HomeGlyph, PlanGlyph, ProgressGlyph, UserGlyph, BackGlyph, CloseGlyph,
  DualStepper, TimerStepper, Switch,
} from '../src/index';

function Frame({ id, children }: { id: string; children: React.ReactNode }) {
  const t = useTokens();
  return (
    <View testID={`screen-${id}`} style={{ width: 390, height: 844, backgroundColor: t.color.canvas, overflow: 'hidden' }}>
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
        { label: 'الرئيسية', icon: <HomeGlyph size={18} color={c(active === 0)} /> },
        { label: 'الخطة', icon: <PlanGlyph size={18} color={c(active === 1)} /> },
        { label: 'التقدم', icon: <ProgressGlyph size={18} color={c(active === 2)} /> },
        { label: 'حسابي', icon: <UserGlyph size={18} color={c(active === 3)} /> },
      ]}
    />
  );
}

function Home() {
  const t = useTokens();
  return (
    <Screen>
      <TopAppBar title="صباح الخير، محمد" subtitle="الأسبوع الرابع · خطة التضخيم" />
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ flex: 1 }}><StatTile label="الوزن" value="82.4" unit="كجم" /></View>
        <View style={{ flex: 1 }}><StatTileTrend label="قوة البنش" value="80" delta="2.5" up /></View>
      </View>
      <StreakTile days={12} />
      <SectionHeaderRow title="تمرين النهارده" action="الكل" />
      <PlanCard title="قوة الجزء العلوي" week="الأسبوع 4" done={3} />
      <View style={{ gap: 10 }}>
        <ExerciseCard name="بنش برس" sets={4} reps="8-10" muscle="صدر" />
        <ExerciseCard name="سحب أرضي" sets={3} reps="10-12" muscle="ظهر" />
      </View>
      <GoalBar label="سعرات النهارده" done={2180} total={2600} unit="سعرة" />
      <CoachCard name="كابتن كريم" quote="النهارده بنش تقيل، سخّن كويس وابدأ بـ 60% من أقصى وزن." initials="ك" />
      <View style={{ marginTop: 'auto' }} />
      <TabBar active={0} />
    </Screen>
  );
}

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

// One per-day state feeds every completion surface on this screen: the circles,
// the bar under them, and (on Home) the plan card. They cannot disagree.
const weekDays: { label: string; state: 'done' | 'missed' | 'today' | 'rest' }[] = [
  { label: 'سبت', state: 'done' },
  { label: 'حد', state: 'done' },
  { label: 'اتنين', state: 'rest' },
  { label: 'تلات', state: 'done' },
  { label: 'أربع', state: 'today' },
  { label: 'خميس', state: 'rest' },
  { label: 'جمعة', state: 'rest' },
];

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
        <ListRow title="فطار" subtitle="شوفان وحليب وبيض" leading={<StatusDot tone="success" />} trailing={<Text style={{ fontFamily: t.fonts.numerals, fontSize: 13, color: t.color.text }}>{num(620)}</Text>} chevron />
        <ListRow title="غدا" subtitle="فراخ ورز وخضار" leading={<StatusDot tone="success" />} trailing={<Text style={{ fontFamily: t.fonts.numerals, fontSize: 13, color: t.color.text }}>{num(980)}</Text>} chevron />
        <ListRow title="سناك" subtitle="جبنة وزيتون" leading={<StatusDot tone="warn" />} trailing={<Text style={{ fontFamily: t.fonts.numerals, fontSize: 13, color: t.color.text }}>{num(580)}</Text>} chevron />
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
      <ProfileHeader name="محمد إبراهيم" meta="23 سنة · 82 كجم · هدف تضخيم" initials="م" />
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

export const screens = [
  { id: 'home', node: <Home /> },
  { id: 'workout', node: <Workout /> },
  { id: 'plan', node: <Plan /> },
  { id: 'nutrition', node: <Nutrition /> },
  { id: 'profile', node: <Profile /> },
];

function Root() {
  const t = useTokens();
  return (
    <View style={{ backgroundColor: '#070910', gap: 20, padding: 20, alignItems: 'center' }}>
      {screens.map((s) => (
        <View key={s.id} style={{ borderWidth: 1, borderColor: t.color.lineStrong }}>
          <Frame id={s.id}>{s.node}</Frame>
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
