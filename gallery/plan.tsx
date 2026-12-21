import React from 'react';
import { View, Text, ScrollView, Pressable, Image } from 'react-native';
import { useTokens } from '../src/theme/ThemeProvider';
import { num, formatInt, repsIsolate, ltrRun } from '../src/i18n/format';
import {
  GlassPanel, GlassTabBar, TopAppBar, SectionHeaderRow, BarStrip, LabeledProgressBar,
  PrimaryButton, HouseIcon, ClipboardIcon, TrendIcon, PersonIcon, DumbbellIcon, TrendIcon as TrendUp,
  ChevronGlyph,
} from '../src/index';
import { ExerciseTracker } from './exercise';
import { todaySession, plan, weeklyVolumeSets, exerciseMedia, PlanExercise } from './data';

/**
 * الخطة — the plan screen once a plan is pinned.
 *
 * The build prompt says: after a plan is chosen the screen pins to it and shows
 * the progress in it, today's session, the weight required for every exercise,
 * sets, reps, RIR, the rest timer and performance charts. That is this screen,
 * in that order. The plan picker (before a plan is chosen, with the recommended
 * plan and the reason for it) is a separate state of the same tab.
 *
 * Everything here is read from gallery/data.ts: the session, its exercises, the
 * sets and reps and RIR, and the per-muscle weekly volume. The source sets no
 * absolute weight — week one is a calibration week — so the weight column says
 * «معايرة» and the tracker is where the real number is entered.
 */

const int = (v: number) => formatInt(v);
const dec = (v: number, d = 1) => num(v.toFixed(d));

/** «سحب علوي (Lat Pulldown، قبضة متوسطة)» is «سحب علوي» in a one-line row. */
/** The dataset art with its white knocked out, so it sits on the card. */
const ART_DIR = 'assets/exercises/art';

const shortName = (name: string) => {
  const cut = name.indexOf('(');
  return cut > 0 ? name.slice(0, cut).trim() : name;
};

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

/** The plan's volume as sets per muscle per week, in the order S1 §4 lists it. */
const muscleVolume = [
  { label: 'صدر', value: weeklyVolumeSets.chest },
  { label: 'ظهر', value: weeklyVolumeSets.back },
  { label: 'فخذ', value: weeklyVolumeSets.quads },
  { label: 'خلفية', value: weeklyVolumeSets.hamstrings },
  { label: 'سمانة', value: weeklyVolumeSets.calves },
  { label: 'بطن', value: weeklyVolumeSets.abs },
];

/** One exercise of today's session: its picture, name, the work, and the weight for the bar. */
function TargetRow({ exercise, index, onPress }: { exercise: PlanExercise; index: number; onPress?: () => void }) {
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
      <Image
        testID={`plan-media-${index}`}
        source={{ uri: `./${ART_DIR}/${exercise.mediaId}.png` }}
        style={{ width: 38, height: 38, borderRadius: t.radius.sm, backgroundColor: 'rgba(20, 23, 26, 0.5)' }}
        resizeMode="cover"
      />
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
        <Text numberOfLines={1} style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.label, color: t.color.text }}>{shortName(exercise.name)}</Text>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
          {`${exercise.muscle} · `}
          <Num size={11} color={t.color.textDim}>{`${int(exercise.sets)} × ${repsIsolate(exercise.reps)}`}</Num>
          {' · RIR '}
          <Num size={11} color={t.color.textDim}>{ltrRun(exercise.rir)}</Num>
        </Text>
      </View>
      {exercise.weight === null ? (
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted }}>معايرة</Text>
      ) : (
        <View style={{ alignItems: 'flex-start' }}>
          <Num size={16}>{int(exercise.weight)}</Num>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>كجم</Text>
        </View>
      )}
      <ChevronGlyph size={11} color={t.color.textDim} dir="start" />
    </Pressable>
  );
}

export function PlanScreen({ go }: { go?: (s: any) => void } = {}) {
  const t = useTokens();
  const [openTracker, setOpenTracker] = React.useState<number | null>(null);
  const day = todaySession.exercises;
  const totalSets = day.reduce((sum, e) => sum + e.sets, 0);
  const rests = day.map((e) => e.restS);
  const restRange = `${int(Math.min(...rests))}–${int(Math.max(...rests))}`;
  const weekOf = 3;
  const weeks = plan.weeks;

  // every row opens its own tracker, pre-filled with that exercise's plan
  if (openTracker !== null) {
    return <ExerciseTracker exercise={day[openTracker]} index={openTracker} onClose={() => setOpenTracker(null)} />;
  }

  return (
    <View style={{ flex: 1 }}>
      <TopAppBar title="الخطة" subtitle={`${plan.name} · ${plan.level} · ${int(plan.daysPerWeek)} أيام · مثبتة`} />

      {/* the list scrolls clear of the sticky start button and the tab bar */}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 0, paddingBottom: 138, gap: 10 }} showsVerticalScrollIndicator={false}>
        {/* the pinned plan and where we are in it */}
        <GlassPanel padding="lg" intensity={55}>
          <View style={{ gap: 8 }}>
            <LabeledProgressBar label={`تقدّم الخطة · الأسبوع ${int(weekOf)} من ${int(weeks)}`} percent={(weekOf / weeks) * 100} value="" />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted }}>
                {`الجلسة ${int(todaySession.session)} من ${int(plan.daysPerWeek)} · ${todaySession.name}`}
              </Text>
              <View style={{ flex: 1 }} />
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
                <Num size={11} color={t.color.textMuted}>{int(day.length)}</Num>
                {' تمارين · '}
                <Num size={11} color={t.color.textMuted}>{int(totalSets)}</Num>
                {' مجموعة'}
              </Text>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>· راحة</Text>
              <Num size={11} color={t.color.textMuted}>{`${restRange} ث`}</Num>
            </View>
          </View>
        </GlassPanel>

        {/* the plan's own volume: hard sets per muscle per week, against the source's floor */}
        <View>
          <SectionHeaderRow
            title="حجم التدريب"
            subtitle="مجموعات صعبة لكل عضلة في الأسبوع · الخط المتقطع هو الحد الأدنى 10"
          />
          <View style={{ paddingHorizontal: 4 }}>
            <BarStrip
              values={muscleVolume.map((m) => m.value)}
              labels={muscleVolume.map((m) => m.label)}
              height={48}
              printAll
              plate
              accentIndex={null}
              target={10}
              format={(v) => int(v)}
            />
          </View>
        </View>
        <SectionHeaderRow title="تمرين النهارده" subtitle={`الصور ${exerciseMedia.attribution}`} />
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
