import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useTokens } from '../src/theme/ThemeProvider';
import { GlassPanel, GlassChip, PrimaryButton, TextField, NumberField, Num, FieldLabel } from '../src/index';
import type { ActivityLevel } from './data';
import { num } from '../src/i18n/format';
import { canPersist } from './persist';

/**
 * أول تشغيل — the five answers the engine cannot invent.
 *
 * Every target in the app (calories, water, protein, the plan's length) is
 * computed from age, height, weight and how active his day is, so asking once at
 * the start is what makes the rest of the app true. BMI is shown live as the
 * standard ratio, kg / m², and labelled with its own band — it is a summary, not
 * a verdict.
 *
 * Nothing here is guessed: the button stays disabled until every answer is his,
 * including the activity level, and there is no fallback — closing the screen
 * saves nothing, so the app cannot start on a level it picked for him.
 */

export type OnboardingValues = {
  name: string;
  age: number;
  heightCm: number;
  weightKg: number;
  activity: ActivityLevel;
  /** Days a week he can train, and how long he has trained — the plan's two inputs. */
  daysAvailable: number;
  trainingExperienceMonths: number;
  /** The BMR formula needs it; asking beats assuming. */
  sex: 'male' | 'female';
  /** Optional: no goal means no progress bar, not a bar toward someone else's number. */
  goalWeightKg: number | null;
};

/**
 * The five levels the engine knows, in his words.
 *
 * The calorie target is BMR × one of these, so without this answer the target is
 * computed from a level the app picked for him. It is one tap, and it is the only
 * input the four numbers could not supply.
 */
/** The plan is chosen from these two answers, so both are asked, not assumed. */
const dayOptions = [3, 4, 5, 6];
const experienceOptions: { months: number; label: string }[] = [
  { months: 0, label: 'مبتدئ تمامًا' },
  { months: 3, label: 'أقل من ٦ شهور' },
  { months: 9, label: '٦–١٢ شهر' },
  { months: 18, label: 'أكتر من سنة' },
];

const activityOptions: { value: ActivityLevel; label: string }[] = [
  { value: 'sedentary', label: 'قاعد معظم اليوم' },
  { value: 'light', label: 'خفيف' },
  { value: 'moderate', label: 'متوسط' },
  { value: 'high', label: 'عالي' },
  { value: 'veryHigh', label: 'عالي جدًا' },
];

export const bmiOf = (heightCm: number, weightKg: number) => {
  const m = heightCm / 100;
  if (!m || !weightKg) return 0;
  return weightKg / (m * m);
};

/** The WHO bands, in Arabic, so the number has a meaning on screen. */
export function bmiBand(bmi: number, lang: 'ar' | 'en' = 'ar'): string {
  const bands = {
    ar: { low: 'تحت الوزن الطبيعي', normal: 'وزن طبيعي', high: 'زيادة في الوزن', obese: 'سمنة' },
    en: { low: 'Below normal', normal: 'Normal weight', high: 'Overweight', obese: 'Obese' },
  }[lang];
  if (bmi < 18.5) return bands.low;
  if (bmi < 25) return bands.normal;
  if (bmi < 30) return bands.high;
  return bands.obese;
}

export function Onboarding({
  onDone,
  initial,
}: {
  onDone: (v: OnboardingValues) => void;
  /**
   * Values already saved on the phone, when the profile predates a question this
   * screen asks (the activity level). Prefilled, not re-typed, and still editable.
   */
  initial?: { name: string; age: number; heightCm: number; weightKg: number };
}) {
  const t = useTokens();
  // nothing is prefilled on a first run: every number on this screen is his
  const [name, setName] = React.useState(initial?.name ?? '');
  const [ageText, setAgeText] = React.useState(initial ? String(initial.age) : '');
  const [heightText, setHeightText] = React.useState(initial ? String(initial.heightCm) : '');
  const [weightText, setWeightText] = React.useState(initial ? String(initial.weightKg) : '');
  const [activity, setActivity] = React.useState<ActivityLevel | null>(null);
  const [days, setDays] = React.useState<number | null>(null);
  const [months, setMonths] = React.useState<number | null>(null);
  const [sex, setSex] = React.useState<'male' | 'female' | null>(null);
  const [goalText, setGoalText] = React.useState('');

  const age = Number(ageText.replace(',', '.'));
  const heightCm = Number(heightText.replace(',', '.'));
  const weightKg = Number(weightText.replace(',', '.'));

  const hasAge = ageText.trim() !== '' && Number.isFinite(age) && age >= 13 && age <= 90;
  const hasHeight = heightText.trim() !== '' && Number.isFinite(heightCm) && heightCm >= 120 && heightCm <= 230;
  const hasWeight = weightText.trim() !== '' && Number.isFinite(weightKg) && weightKg >= 30 && weightKg <= 250;
  const allNumbers = hasAge && hasHeight && hasWeight;

  // the BMI only exists once all three are his own numbers
  const bmi = allNumbers ? bmiOf(heightCm, weightKg) : null;
  const goal = goalText.trim() === '' ? null : Number(goalText.replace(',', '.'));
  const goalOk = goal === null || (Number.isFinite(goal) && goal >= 30 && goal <= 250);
  const valid = name.trim().length > 0 && allNumbers && activity !== null && days !== null && months !== null && sex !== null && goalOk;

  const submit = () => {
    if (!valid) return;
    if (activity === null || days === null || months === null || sex === null || !goalOk) return;
    onDone({ name: name.trim(), age, heightCm, weightKg, activity, daysAvailable: days, trainingExperienceMonths: months, sex, goalWeightKg: goal });
  };

  return (
    <ScrollView
      testID="onboarding"
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 40, paddingBottom: 40, gap: 16 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ gap: 6 }}>
        <Text style={{ fontFamily: t.fonts.display, fontSize: t.type.titleLg, color: t.color.text }}>بولكر</Text>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted, lineHeight: t.type.caption * t.leading.normal }}>
          خمس حاجات بس، وكل رقم في التطبيق بعد كده بيتحسب منهم: السعرات، المياه، البروتين، وطول الخطة.
        </Text>
      </View>

      <GlassPanel padding="lg" intensity={55}>
        <View style={{ gap: 14 }}>
          <View style={{ gap: 6 }}>
            <FieldLabel>الاسم</FieldLabel>
            <TextField value={name} onChangeText={setName} placeholder="اسمك" maxLength={24} testID="ob-name" />
          </View>

          <View style={{ gap: 6 }}>
            <FieldLabel>السن</FieldLabel>
            <TextField value={ageText} onChangeText={setAgeText} placeholder="مثال 23" keyboardType="number-pad" maxLength={2} testID="ob-age" />
            {ageText !== '' && !hasAge ? <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.warn }}>السن من 13 لـ90.</Text> : null}
          </View>

          <View style={{ gap: 6 }}>
            <FieldLabel>الطول (سم)</FieldLabel>
            <TextField value={heightText} onChangeText={setHeightText} placeholder="مثال 178" keyboardType="number-pad" maxLength={3} testID="ob-height" />
            {heightText !== '' && !hasHeight ? <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.warn }}>الطول من 120 لـ230 سم.</Text> : null}
          </View>

          <View style={{ gap: 6 }}>
            <FieldLabel>الوزن (كجم)</FieldLabel>
            <TextField value={weightText} onChangeText={setWeightText} placeholder="مثال 64.5" keyboardType="decimal-pad" maxLength={5} testID="ob-weight" />
            {weightText !== '' && !hasWeight ? <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.warn }}>الوزن من 30 لـ250 كجم.</Text> : null}
          </View>

          <View style={{ gap: 8 }}>
            <FieldLabel>نشاطك في اليوم</FieldLabel>
            {/* an explicit full width and shrinking chips: the row used to push the card
                wider than the screen, which cut every label on the right edge */}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignSelf: 'stretch' }}>
              {activityOptions.map((o) => (
                <GlassChip
                  key={o.value}
                  label={o.label}
                  active={activity === o.value}
                  onPress={() => setActivity(o.value)}
                  testID={`ob-activity-${o.value}`}
                />
              ))}
            </View>
            {activity === null ? (
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>اختار واحد، والسعرات بتتحسب عليه.</Text>
            ) : null}
          </View>

          <View style={{ gap: 8 }}>
            <FieldLabel>الجنس</FieldLabel>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignSelf: 'stretch' }}>
              <GlassChip label="ذكر" active={sex === 'male'} onPress={() => setSex('male')} testID="ob-sex-male" />
              <GlassChip label="أنثى" active={sex === 'female'} onPress={() => setSex('female')} testID="ob-sex-female" />
            </View>
            {sex === null ? (
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>السعرات بتتحسب بيه، مش هنفترضه.</Text>
            ) : null}
          </View>

          {/* the two answers the plan is chosen from */}
          <View style={{ gap: 8 }}>
            <FieldLabel>كام يوم تقدر تتمرن في الأسبوع؟</FieldLabel>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignSelf: 'stretch' }}>
              {dayOptions.map((d) => (
                <GlassChip key={d} label={String(d)} active={days === d} onPress={() => setDays(d)} testID={`ob-days-${d}`} />
              ))}
            </View>
            {days === null ? (
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>الخطة بتتبني على عدد الأيام ده.</Text>
            ) : null}
          </View>

          <View style={{ gap: 6 }}>
            <FieldLabel>وزنك المستهدف (اختياري)</FieldLabel>
            <TextField value={goalText} onChangeText={setGoalText} placeholder="سيبه فاضي لو مش عايز هدف" keyboardType="decimal-pad" maxLength={5} testID="ob-goal" />
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>
              من غير هدف، شريط التقدم مش هيظهر — مش هنرسمه على رقم مختارناه.
            </Text>
          </View>

          <View style={{ gap: 8 }}>
            <FieldLabel>بتتمرن بقالك قد إيه؟</FieldLabel>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignSelf: 'stretch' }}>
              {experienceOptions.map((o) => (
                <GlassChip
                  key={o.months}
                  label={o.label}
                  active={months === o.months}
                  onPress={() => setMonths(o.months)}
                  testID={`ob-exp-${o.months}`}
                />
              ))}
            </View>
            {months === null ? (
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>خبرتك بتحدد شكل التقسيم.</Text>
            ) : null}
          </View>
        </View>
      </GlassPanel>

      <GlassPanel padding="lg" intensity={45}>
        {bmi === null ? (
          <Text testID="bmi-empty" style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted, lineHeight: t.type.caption * t.leading.normal }}>
            مؤشر كتلة الجسم هيظهر هنا لما تكتب السن والطول والوزن.
          </Text>
        ) : (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <View style={{ gap: 2 }}>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>مؤشر كتلة الجسم</Text>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
                  <Num size={t.type.titleLg}>{num(bmi.toFixed(1))}</Num>
                  <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>BMI</Text>
                </View>
              </View>
              <View style={{ flex: 1 }} />
              <Text style={{ fontFamily: t.fonts.bodyMedium, fontSize: t.type.caption, color: t.color.textMuted }}>{bmiBand(bmi)}</Text>
            </View>
            {/* the arithmetic is one LTR run: without the isolate, bidi reorders it into nonsense */}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8, flexWrap: 'wrap' }}>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>{'الوزن ÷ (الطول بالمتر)² ='}</Text>
              <Text style={{ fontFamily: t.fonts.numerals, fontSize: t.type.microSm, color: t.color.textDim, writingDirection: 'ltr' }}>
                {`\u2066${num(weightKg.toFixed(1))} ÷ ${num((heightCm / 100).toFixed(2))}²\u2069`}
              </Text>
            </View>
          </>
        )}
      </GlassPanel>

      {name.trim().length === 0 ? (
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>اكتب اسمك عشان نكمل.</Text>
      ) : null}

      <PrimaryButton label="يلا نبدأ" onPress={submit} disabled={!valid} />

      <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim, textAlign: 'center', lineHeight: t.type.microSm * t.leading.normal }}>
        {canPersist
          ? 'بيتحفظ على التليفون بس. مفيش حساب ومفيش سيرفر، وتقدر تعدّله من «حسابي» في أي وقت.'
          : 'النسخة دي مش هتقدر تحفظ بعد ما تقفل التطبيق — هنضيف التخزين في التحديث الجاي.'}
      </Text>
    </ScrollView>
  );
}
