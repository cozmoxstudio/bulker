import React from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { useTokens } from '../src/theme/ThemeProvider';
import { num, formatInt, repsIsolate } from '../src/i18n/format';
import {
  GlassPanel, GlassChip, GlassTabBar, TopAppBar, SectionHeaderRow, LineChart, BarStrip, LabeledProgressBar,
  PrimaryButton, HouseIcon, ClipboardIcon, TrendIcon, PersonIcon, DumbbellIcon, TrendIcon as TrendUp,
  DumbbellGlyph, ChevronGlyph,
} from '../src/index';
import { ExerciseTracker, PlannedExercise } from './exercise';

/**
 * الخطة — the plan screen once a plan is pinned.
 *
 * The build prompt says: after a plan is chosen the screen pins to it and shows
 * the progress in it, today's session, the weight required for every exercise,
 * sets, reps, RIR, the rest timer and performance charts. That is this screen,
 * in that order. The plan picker (before a plan is chosen, with the recommended
 * plan and the reason for it) is a separate state of the same tab.
 */

const int = (v: number) => formatInt(v);
const dec = (v: number, d = 1) => num(v.toFixed(d));

function Num({ children, size = 13, color }: { children: React.ReactNode; size?: number; color?: string }) {
  const t = useTokens();
  return (
    <Text
      style={{
        fontFamily: t.fonts.numerals,
        fontSize: size,
        color: color ?? t.color.text,
        fontFeatureSettings: '"locl" 0',
        fontVariant: ['tabular-nums'],
      }}
    >
      {children}
    </Text>
  );
}

type DayExercise = { name: string; muscle: string; weight: number; sets: number; reps: string; rir: number };

const day: DayExercise[] = [
  { name: 'بنش برس مستوي', muscle: 'الصدر', weight: 80, sets: 4, reps: '8-10', rir: 2 },
  { name: 'سحب أرضي بالبار', muscle: 'الظهر', weight: 60, sets: 4, reps: '10', rir: 2 },
  { name: 'كتف أمامي بالدمبل', muscle: 'الكتف', weight: 14, sets: 3, reps: '10', rir: 2 },
  { name: 'فلاي دمبل', muscle: 'الصدر', weight: 20, sets: 3, reps: '12', rir: 2 },
  { name: 'سحب علوي', muscle: 'الظهر', weight: 55, sets: 3, reps: '10-12', rir: 3 },
  { name: 'بايسبس بار', muscle: 'الذراع', weight: 25, sets: 3, reps: '12', rir: 2 },
];

/** One exercise of today's session: its picture, name, the work, and the weight for the bar. */
function TargetRow({ exercise, index, onPress }: { exercise: DayExercise; index: number; onPress?: () => void }) {
  const t = useTokens();
  return (
    <Pressable
      testID={`plan-exercise-${index}`}
      accessibilityRole="button"
      onPress={onPress}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingVertical: 4,
        paddingHorizontal: 10,
        borderRadius: t.radius.md,
        backgroundColor: t.color.surfaceGlass,
        borderWidth: 1,
        borderColor: t.color.lineSoft,
      }}
    >
      <View
        testID={`plan-media-${index}`}
        style={{
          width: 38,
          height: 38,
          borderRadius: t.radius.sm,
          backgroundColor: 'rgba(20, 23, 26, 0.5)',
          borderWidth: 1,
          borderStyle: 'dashed',
          borderColor: t.color.lineStrong,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <DumbbellGlyph size={17} color={t.color.textDim} />
      </View>
      <View
        style={{
          width: 18,
          height: 18,
          borderRadius: 9,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 1.5,
          borderColor: t.color.lineStrong,
        }}
      >
        <Num size={10} color={t.color.textDim}>{index}</Num>
      </View>
      <View style={{ flex: 1, gap: 1 }}>
        <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.label, color: t.color.text }}>{exercise.name}</Text>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
          {`${exercise.muscle} · `}
          <Num size={11} color={t.color.textDim}>{`${int(exercise.sets)} × ${repsIsolate(exercise.reps)}`}</Num>
          {' · RIR '}
          <Num size={11} color={t.color.textDim}>{int(exercise.rir)}</Num>
        </Text>
      </View>
      <View style={{ alignItems: 'flex-start' }}>
        <Num size={16}>{int(exercise.weight)}</Num>
        <Text style={{ fontFamily: t.fonts.body, fontSize: 10, color: t.color.textDim }}>كجم</Text>
      </View>
      <ChevronGlyph size={11} color={t.color.textDim} dir="start" />
    </Pressable>
  );
}

export function PlanScreen({ go }: { go?: (s: any) => void } = {}) {
  const t = useTokens();
  const [openTracker, setOpenTracker] = React.useState<number | null>(null);
  const totalSets = day.reduce((sum, e) => sum + e.sets, 0);
  const volumeWeeks = [8.2, 9.1, 9.6, 10.4];
  const weekOf = 3;
  const weeks = 8;

  // every row opens its own tracker, pre-filled with that exercise's plan
  if (openTracker !== null) {
    return (
      <ExerciseTracker
        exercise={day[openTracker] as PlannedExercise}
        index={openTracker}
        onClose={() => setOpenTracker(null)}
      />
    );
  }

  return (
    <View style={{ flex: 1 }}>
      <TopAppBar title="الخطة" subtitle="Upper / Lower · متوسّط · 4 أيام · مثبتة" />

      {/* the list scrolls clear of the sticky start button and the tab bar */}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 0, paddingBottom: 132, gap: 10 }} showsVerticalScrollIndicator={false}>
        {/* the pinned plan and where we are in it */}
        <GlassPanel padding="lg" intensity={55}>
          <View style={{ gap: 8 }}>
            <LabeledProgressBar label="تقدّم الخطة · الأسبوع 3 من 8" percent={(weekOf / weeks) * 100} value="" />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted }}>اليوم 2 من 4</Text>
              <View style={{ flex: 1 }} />
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
                <Num size={11} color={t.color.textMuted}>{int(day.length)}</Num>
                {' تمارين · '}
                <Num size={11} color={t.color.textMuted}>{int(totalSets)}</Num>
                {' مجموعة'}
              </Text>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>· راحة</Text>
              <Num size={11} color={t.color.textMuted}>01:30</Num>
            </View>
          </View>
        </GlassPanel>

        {/* performance: weekly training volume for the pinned plan */}
        <View>
          <SectionHeaderRow
            title="حجم التدريب"
            subtitle={`${dec(volumeWeeks[0])} → ${dec(volumeWeeks[volumeWeeks.length - 1])} طن · 4 أسابيع`}
          />
          <View style={{ paddingHorizontal: 4 }}>
            <BarStrip values={volumeWeeks} labels={['أ1', 'أ2', 'أ3', 'أ4']} height={56} printAll plate format={(v) => dec(v, 1)} />
          </View>
        </View>
        <SectionHeaderRow title="تمرين النهارده" subtitle="الصور من exercises-dataset © Gym visual" />
        <View style={{ gap: 5 }}>
          {day.map((e, i) => (
            <TargetRow key={e.name} exercise={e} index={i + 1} onPress={() => setOpenTracker(i)} />
          ))}
        </View>
      </ScrollView>

      <View style={{ position: 'absolute', left: 16, right: 16, bottom: 88 }}>
        <PrimaryButton label="ابدأ تمرين النهارده" fullWidth onPress={() => {}} />
      </View>

      <GlassTabBar
        active={1}
        items={[
          { label: 'الرئيسية', icon: <HouseIcon size={23} color={t.color.textMuted} />, onPress: () => go?.('home') },
          { label: 'الخطة', icon: <ClipboardIcon size={22} color={t.color.accent} />, onPress: () => go?.('plan') },
          { label: 'التقدم', icon: <TrendUp size={23} strokeWidth={2.4} color={t.color.textMuted} />, onPress: () => go?.('home') },
          { label: 'حسابي', icon: <PersonIcon size={24} color={t.color.textMuted} />, onPress: () => go?.('profile') },
        ]}
        fab={{ label: 'ابدأ تمرين', icon: <DumbbellIcon size={23} color={t.color.textInverse} />, onPress: () => go?.('workout') }}
        fabInline
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}
      />
    </View>
  );
}
