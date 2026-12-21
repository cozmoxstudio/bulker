import React from 'react';
import { createRoot } from 'react-dom/client';
import { View, Text, Image, StyleSheet } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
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
  GradientBackground, GlassPanel, GlassChip, GlassTabBar, Pill, DumbbellGlyph, PlusGlyph,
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

/** One cell inside the glass stat panel: label, numeral, unit. */
function GlassStat({ label, value, unit, delta }: { label: string; value: string; unit?: string; delta?: string }) {
  const t = useTokens();
  return (
    <View style={{ flex: 1, gap: 2 }}>
      <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 3 }}>
        <Text style={{ fontFamily: t.fonts.numerals, fontSize: 21, color: t.color.text, fontVariant: ['tabular-nums'] }}>{value}</Text>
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

function Home() {
  const t = useTokens();
  return (
    <GradientBackground style={{ flex: 1 }}>
      <View style={{ flex: 1 }}>
        {/* Full-bleed hero photography with a scrim: the glass above it needs
            something to blur, and the type needs something to sit on. */}
        <View style={{ height: HERO_H, overflow: 'hidden' }}>
          {/*
            The photo is portrait (756x1344) and the hero is landscape, so a
            plain `cover` centres it and puts his face under the greeting. The
            image is placed at full width and shifted up by HERO_FOCUS so the
            face lands below the greeting and above the chips.
          */}
          <Image
            source={{ uri: './assets/hero.jpg' }}
            style={{ position: 'absolute', top: HERO_TOP, left: HERO_LEFT, width: HERO_W, height: HERO_IMG_H }}
            resizeMode="cover"
          />
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <Svg width="100%" height="100%">
              <Defs>
                <LinearGradient id="homeScrimTop" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={t.color.gradientBottom} stopOpacity="0.46" />
                  <Stop offset="0.38" stopColor={t.color.gradientBottom} stopOpacity="0.22" />
                  <Stop offset="1" stopColor={t.color.gradientBottom} stopOpacity="0.06" />
                </LinearGradient>
                <LinearGradient id="homeScrimBottom" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0.44" stopColor={t.color.gradientSeam} stopOpacity="0" />
                  <Stop offset="0.80" stopColor={t.color.gradientSeam} stopOpacity="0.55" />
                  <Stop offset="1" stopColor={t.color.gradientSeam} stopOpacity="1" />
                </LinearGradient>
              </Defs>
              <Rect x="0" y="0" width="100%" height="100%" fill="url(#homeScrimTop)" />
              <Rect x="0" y="0" width="100%" height="100%" fill="url(#homeScrimBottom)" />
            </Svg>
          </View>
          <View style={{ flex: 1, paddingTop: 54, paddingHorizontal: 24 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ gap: 2 }}>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>صباح الخير</Text>
                <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: 19, color: t.color.text }}>محمد إبراهيم</Text>
              </View>
              <View
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 21,
                  borderWidth: 1,
                  borderColor: t.color.glassBorder,
                  backgroundColor: t.color.glassFill,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <UserGlyph size={18} color={t.color.text} />
              </View>
            </View>
            <View style={{ flex: 1 }} />
            <View style={{ gap: 6, marginBottom: 30 }}>
              <Text style={{ fontFamily: t.fonts.display, fontSize: 38, lineHeight: 46, color: t.color.text }}>تدرّب</Text>
              <View style={{ flexDirection: 'row' }}>
                <View style={{ backgroundColor: t.color.accent, paddingHorizontal: 8, borderRadius: t.radius.sm }}>
                  <Text style={{ fontFamily: t.fonts.display, fontSize: 38, lineHeight: 50, color: t.color.textInverse }}>اقوى</Text>
                </View>
              </View>
              <View style={{ flexDirection: 'row', gap: 8, marginTop: 10 }}>
                <GlassChip label="قوة الجزء العلوي" icon={<DumbbellGlyph size={14} color={t.color.accent} />} />
                <GlassChip label="12 يوم متتالي" icon={<ProgressGlyph size={14} color={t.color.textMuted} />} />
              </View>
            </View>
          </View>
        </View>

        <View style={{ flex: 1, paddingHorizontal: 18, marginTop: -24, gap: 6 }}>
          <GlassPanel padding="md" intensity={60}>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <GlassStat label="الوزن" value="82.4" unit="كجم" />
              <GlassStat label="قوة البنش" value="80" unit="كجم" delta="2.5" />
              <GlassStat label="سعرات النهارده" value="2180" unit="من 2600" />
            </View>
          </GlassPanel>

          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: t.fonts.bodyBold, fontSize: t.type.bodyLg, color: t.color.text }}>تمرين النهارده</Text>
            <Text style={{ fontFamily: t.fonts.bodyMedium, fontSize: t.type.caption, color: t.color.accent }}>الكل</Text>
          </View>

          <GlassPanel padding="md" intensity={50}>
            <View style={{ gap: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text style={{ fontFamily: t.fonts.bodyBold, fontSize: t.type.bodyLg, color: t.color.text }}>قوة الجزء العلوي</Text>
                <Pill label="الأسبوع 4" />
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <SegmentedProgress segments={7} done={3} />
                </View>
                <Text style={{ fontFamily: t.fonts.numerals, fontSize: t.type.micro, color: t.color.textMuted }}>{'3 من 7'}</Text>
              </View>
              {[
                { name: 'بنش برس', meta: '4 × 8-10', muscle: 'صدر' },
                { name: 'سحب أرضي', meta: '3 × 10-12', muscle: 'ظهر' },
                { name: 'كتف أمامي', meta: '3 × 12', muscle: 'كتف' },
              ].map((ex, i) => (
                <View
                  key={ex.name}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingTop: i === 0 ? 6 : 4,
                    borderTopWidth: 1,
                    borderColor: t.color.lineSoft,
                  }}
                >
                  <View style={{ gap: 2 }}>
                    <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.label, color: t.color.text }}>{ex.name}</Text>
                    <Text style={{ fontFamily: t.fonts.numerals, fontSize: t.type.micro, color: t.color.textMuted }}>{ex.meta}</Text>
                  </View>
                  <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted }}>{ex.muscle}</Text>
                </View>
              ))}
            </View>
          </GlassPanel>

          <GlassPanel padding="md" intensity={50}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View
                style={{
                  width: 34, height: 34, borderRadius: 17,
                  backgroundColor: t.color.accentSoft,
                  borderWidth: 1, borderColor: t.color.accentLine,
                  alignItems: 'center', justifyContent: 'center',
                }}
              >
                <Text style={{ fontFamily: t.fonts.bodyBold, fontSize: 14, color: t.color.accent }}>ك</Text>
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.label, color: t.color.text }}>كابتن كريم</Text>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>
                  النهارده بنش تقيل، سخّن كويس وابدأ بـ 60% من أقصى وزن.
                </Text>
              </View>
            </View>
          </GlassPanel>

          <View style={{ flex: 1 }} />
          <GlassTabBar
            active={0}
            items={[
              { label: 'الرئيسية', icon: <HomeGlyph size={20} color={t.color.accent} /> },
              { label: 'الخطة', icon: <PlanGlyph size={20} color={t.color.textMuted} /> },
              { label: 'التقدم', icon: <ProgressGlyph size={20} color={t.color.textMuted} /> },
              { label: 'حسابي', icon: <UserGlyph size={20} color={t.color.textMuted} /> },
            ]}
            fab={{ label: 'ابدأ تمرين', icon: <PlusGlyph size={22} color={t.color.textInverse} /> }}
            style={{ marginHorizontal: -18 }}
          />
        </View>
      </View>
    </GradientBackground>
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
