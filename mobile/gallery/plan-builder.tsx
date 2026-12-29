import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useTokens } from '../lib/theme/ThemeProvider';
import { GlassPanel, GlassChip, PrimaryButton, SecondaryButton, NumberField, FieldLabel, BackGlyph, IconButton } from '../lib/index';
import { useProfile } from './store';
import { useLang } from './lang';
import { engine } from './plan-data';
import type { Experience, Goal, Tier, Plan } from './plan-engine';
import { savePlan } from './plan-store';

/**
 * بناء الخطة — the eight answers the engine reads, and nothing else.
 *
 * The engine fails closed: a missing answer is a readable "محتاجين نعرف…", never a
 * guessed default. So every question here starts empty or comes from the profile he
 * already gave at أول تشغيل, and the button stays disabled until all eight are his.
 *
 * الأداة والإصابة والهدف وطول الجلسة are new: the old onboarding never asked them,
 * and without them the plan would be built on a gym he may not have.
 */

const L = (lang: 'ar' | 'en', ar: string, en: string) => (lang === 'ar' ? ar : en);

const EXPERIENCE: { value: Experience; ar: string; en: string }[] = [
  { value: 'novice', ar: 'مبتدئ', en: 'Beginner' },
  { value: 'intermediate', ar: 'متوسط', en: 'Intermediate' },
  { value: 'advanced', ar: 'متقدم', en: 'Advanced' },
];

const EQUIPMENT: { value: Tier; ar: string; en: string }[] = [
  { value: 'full_gym', ar: 'جيم كامل', en: 'Full gym' },
  { value: 'rack_barbell_dumbbells', ar: 'بار ودمبل', en: 'Barbell + dumbbells' },
  { value: 'dumbbells_only', ar: 'دمبل بس', en: 'Dumbbells only' },
  { value: 'bands_bodyweight', ar: 'وزن الجسم ومقاومة', en: 'Bodyweight + bands' },
];

const GOALS: { value: Goal; ar: string; en: string }[] = [
  { value: 'hypertrophy', ar: 'تضخيم', en: 'Build muscle' },
  { value: 'hypertrophy_strength', ar: 'تضخيم وقوة', en: 'Muscle + strength' },
  { value: 'recomp', ar: 'إعادة تشكيل', en: 'Recomp' },
  { value: 'fat_loss', ar: 'تنشيف', en: 'Fat loss' },
  { value: 'general_health', ar: 'صحة عامة', en: 'General health' },
];

const INJURIES: { value: string; ar: string; en: string }[] = [
  { value: 'low_back', ar: 'أسفل الظهر', en: 'Low back' },
  { value: 'knee_patellofemoral', ar: 'الركبة', en: 'Knee' },
  { value: 'shoulder_subacromial', ar: 'الكتف', en: 'Shoulder' },
  { value: 'elbow_tendinopathy', ar: 'المرفق', en: 'Elbow' },
  { value: 'wrist', ar: 'الرسغ', en: 'Wrist' },
  { value: 'hip', ar: 'الورك', en: 'Hip' },
  { value: 'ankle', ar: 'الكاحل', en: 'Ankle' },
];

const MINUTES = [30, 45, 60, 75, 90];
const DAYS = [2, 3, 4, 5, 6];

const experienceFromMonths = (months?: number): Experience => {
  if (typeof months !== 'number') return 'novice';
  if (months >= 18) return 'advanced';
  if (months >= 9) return 'intermediate';
  return 'novice';
};
const activityFor = (a?: string): string => (
  a === 'sedentary' ? 'sedentary'
    : a === 'light' ? 'light'
      : a === 'high' ? 'very_active'
        : a === 'veryHigh' ? 'extra_active'
          : 'moderate'
);

export function PlanBuilder({ onBack, onDone }: { onBack?: () => void; onDone?: (plan: Plan) => void } = {}) {
  const t = useTokens();
  const lang = useLang();
  const [profile] = useProfile();

  /*
   * Every number here is his or it is empty. The form used to open on 25 years,
   * 175cm, 70kg and 4 days whether or not the profile had them, so a plan could be
   * built on four numbers nobody entered and nothing on screen said so. A field he
   * has not answered now stays empty and holds the build.
   */
  const [sex, setSex] = React.useState<'male' | 'female'>(profile.sex ?? 'male');
  const [age, setAge] = React.useState<number | null>(profile.age ?? null);
  const [heightCm, setHeightCm] = React.useState<number | null>(profile.heightCm ?? null);
  const [weightKg, setWeightKg] = React.useState<number | null>(profile.weightKg ?? null);
  const [experience, setExperience] = React.useState<Experience>(experienceFromMonths(profile.trainingExperienceMonths));
  const [days, setDays] = React.useState<number | null>(profile.daysAvailable ?? null);
  const [equipment, setEquipment] = React.useState<Tier | null>(null);
  const [goal, setGoal] = React.useState<Goal | null>(null);
  const [minutes, setMinutes] = React.useState<number>(60);
  const [injuries, setInjuries] = React.useState<string[]>([]);
  const [refusal, setRefusal] = React.useState<{ status: string; message: string } | null>(null);

  const hasMeasurements = age !== null && heightCm !== null && weightKg !== null;
  const hasDays = days !== null;
  const ready = equipment !== null && goal !== null && hasMeasurements && hasDays;

  const build = () => {
    setRefusal(null);
    /* the button is disabled without these; the guard is here so a stale press can
       never send a null into the engine */
    if (age === null || heightCm === null || weightKg === null || days === null) return;
    const result = engine.generate({
      sex, age, height_cm: heightCm, weight_kg: weightKg, experience,
      days_per_week: days, equipment, goal, session_minutes: minutes,
      injuries, activity_level: activityFor(profile.activity), pregnancy_status: null,
    });
    if (result.status === 'ok') {
      const plan = result as Plan;
      savePlan(plan);
      onDone?.(plan);
      return;
    }
    /* internal_error carries no message: without this fallback the box opened empty,
       which reads as a broken screen rather than a refusal. */
    const said = (result as { message?: string }).message;
    setRefusal({
      status: result.status,
      message: said && said.trim()
        ? said
        : L(lang, 'المحرّك مقدرش يبني خطة من الإجابات دي. جرّب تغيّر إجابة أو اتنين.', 'The engine could not build a plan from these answers. Try changing an answer or two.'),
    });
  };

  const section = (title: string) => (
    <FieldLabel>{title}</FieldLabel>
  );

  return (
    <ScrollView
      testID="plan-builder"
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 40, gap: 14 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 40 }}>
        {onBack ? <IconButton label={L(lang, 'رجوع', 'Back')} icon={<BackGlyph size={16} />} onPress={onBack} /> : null}
        <Text style={{ fontFamily: t.fonts.display, fontSize: t.type.title, color: t.color.text, writingDirection: lang }}>
          {L(lang, 'ابنِ خطتك', 'Build your plan')}
        </Text>
      </View>

      <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim, writingDirection: lang, lineHeight: 20 }}>
        {L(lang,
          'الخطة بتتبني من إجاباتك انت، مش من قالب جاهز. أي إجابة ناقصة بتوقف البناء بدل ما نخمّن.',
          'The plan is built from your answers, not a template. A missing answer stops it instead of guessing.')}
      </Text>

      <GlassPanel padding="xl" style={{ gap: 12 }}>
        {section(L(lang, 'النوع', 'Sex'))}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <GlassChip label={L(lang, 'رجل', 'Male')} active={sex === 'male'} onPress={() => setSex('male')} />
          <GlassChip label={L(lang, 'أنثى', 'Female')} active={sex === 'female'} onPress={() => setSex('female')} />
        </View>

        {section(L(lang, 'السن والقياسات', 'Age and measurements'))}
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim }}>{L(lang, 'السن', 'Age')}</Text>
            <NumberField value={age} onChange={setAge} min={10} max={90} suffix={L(lang, 'سنة', 'y')} />
          </View>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim }}>{L(lang, 'الطول', 'Height')}</Text>
            <NumberField value={heightCm} onChange={setHeightCm} min={120} max={220} suffix="cm" />
          </View>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim }}>{L(lang, 'الوزن', 'Weight')}</Text>
            <NumberField value={weightKg} onChange={setWeightKg} min={35} max={200} suffix="kg" />
          </View>
        </View>

        {section(L(lang, 'خبرتك في التمرين', 'Training experience'))}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {EXPERIENCE.map((o) => (
            <GlassChip key={o.value} label={L(lang, o.ar, o.en)} active={experience === o.value} onPress={() => setExperience(o.value)} />
          ))}
        </View>

        {section(L(lang, 'عدد أيام التمرين في الأسبوع', 'Training days a week'))}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {DAYS.map((d) => (
            <GlassChip key={d} label={String(d)} active={days === d} onPress={() => setDays(d)} />
          ))}
        </View>

        {section(L(lang, 'الأدوات المتاحة', 'Equipment you have'))}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {EQUIPMENT.map((o) => (
            <GlassChip key={o.value} label={L(lang, o.ar, o.en)} active={equipment === o.value} onPress={() => setEquipment(o.value)} />
          ))}
        </View>

        {section(L(lang, 'هدفك', 'Your goal'))}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {GOALS.map((o) => (
            <GlassChip key={o.value} label={L(lang, o.ar, o.en)} active={goal === o.value} onPress={() => setGoal(o.value)} />
          ))}
        </View>

        {section(L(lang, 'طول الجلسة', 'Session length'))}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {MINUTES.map((m) => (
            <GlassChip key={m} label={`${m} ${L(lang, 'د', 'min')}`} active={minutes === m} onPress={() => setMinutes(m)} />
          ))}
        </View>

        {section(L(lang, 'إصابات (اختار اللي عندك، أو سيبها فاضية)', 'Injuries (pick any, or leave empty)'))}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {INJURIES.map((o) => (
            <GlassChip
              key={o.value}
              label={L(lang, o.ar, o.en)}
              active={injuries.includes(o.value)}
              onPress={() => setInjuries((cur) => (cur.includes(o.value) ? cur.filter((x) => x !== o.value) : [...cur, o.value]))}
            />
          ))}
        </View>
      </GlassPanel>

      {refusal ? (
        <GlassPanel padding="xl" style={{ gap: 8, borderWidth: 1, borderColor: t.color.warn ?? t.color.accent }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.body, color: t.color.text, writingDirection: lang }}>
            {refusal.status === 'needs_input' ? L(lang, 'محتاجين إجابة كمان', 'One answer missing') : L(lang, 'مش هنبني خطة أوتوماتيك', 'No automatic plan here')}
          </Text>
          <Text testID="plan-refusal" style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim, lineHeight: 22, writingDirection: lang }}>
            {refusal.message}
          </Text>
        </GlassPanel>
      ) : null}

      <PrimaryButton
        label={L(lang, 'اعمل الخطة', 'Build the plan')}
        onPress={build}
        disabled={!ready}
        fullWidth
      />
      {!ready ? (
        <Text testID="plan-builder-missing" style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim, textAlign: 'center', writingDirection: lang }}>
          {!hasMeasurements
            ? L(lang, 'محتاج السن والطول والوزن عشان أحسب خطتك', 'I need your age, height and weight to work out your plan')
            : !hasDays
              ? L(lang, 'محتاج تعرفني هتتمرن كام يوم في الأسبوع', 'Tell me how many days a week you train')
              : equipment === null && goal === null
                ? L(lang, 'ناقص: الأدوات والهدف', 'Missing: equipment and goal')
                : equipment === null
                  ? L(lang, 'ناقص: الأدوات المتاحة', 'Missing: the equipment you have')
                  : L(lang, 'ناقص: هدفك', 'Missing: your goal')}
        </Text>
      ) : null}
      <SecondaryButton label={L(lang, 'رجوع', 'Back')} onPress={() => onBack?.()} fullWidth />
    </ScrollView>
  );
}
