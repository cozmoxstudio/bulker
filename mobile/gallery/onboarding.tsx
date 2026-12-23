import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useTokens } from '../lib/theme/ThemeProvider';
import { useLang } from './lang';
import { t as tr } from '../lib/i18n/strings';
import { GlassPanel, GlassChip, PrimaryButton, TextField, NumberField, Num, FieldLabel } from '../lib/index';
import type { ActivityLevel } from './data';
import { num } from '../lib/i18n/format';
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
  /** The weekdays he trains, as Date.getDay() values (0 = Sunday). */
  trainingDays: number[];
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
/** Saturday first, the same order the week strip draws. */
const WEEK_ORDER = [6, 0, 1, 2, 3, 4, 5];
const WEEKDAY_SHORT = { ar: ['حد', 'اتنين', 'تلات', 'أربع', 'خميس', 'جمعة', 'سبت'], en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] };
const weekdayShort = (jsDay: number, lang: 'ar' | 'en') => WEEKDAY_SHORT[lang][jsDay];
const experienceOptions: { months: number; key: 'pick.exp.none' | 'pick.exp.lt6' | 'pick.exp.6to12' | 'pick.exp.gt1y' }[] = [
  { months: 0, key: 'pick.exp.none' },
  { months: 3, key: 'pick.exp.lt6' },
  { months: 9, key: 'pick.exp.6to12' },
  { months: 18, key: 'pick.exp.gt1y' },
];

const activityOptions: { value: ActivityLevel; key: 'ob.activity.sedentary' | 'ob.activity.light' | 'ob.activity.moderate' | 'ob.activity.high' | 'ob.activity.veryHigh' }[] = [
  { value: 'sedentary', key: 'ob.activity.sedentary' },
  { value: 'light', key: 'ob.activity.light' },
  { value: 'moderate', key: 'ob.activity.moderate' },
  { value: 'high', key: 'ob.activity.high' },
  { value: 'veryHigh', key: 'ob.activity.veryHigh' },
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
  const lang = useLang();
  // nothing is prefilled on a first run: every number on this screen is his
  const [name, setName] = React.useState(initial?.name ?? '');
  const [ageText, setAgeText] = React.useState(initial ? String(initial.age) : '');
  const [heightText, setHeightText] = React.useState(initial ? String(initial.heightCm) : '');
  const [weightText, setWeightText] = React.useState(initial ? String(initial.weightKg) : '');
  const [activity, setActivity] = React.useState<ActivityLevel | null>(null);
  const [days, setDays] = React.useState<number | null>(null);
  /* Which weekdays he trains, as Date.getDay() values. The count above pre-selects
     that many; he can move them. */
  const [trainingDays, setTrainingDays] = React.useState<number[]>([]);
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
  const valid = name.trim().length > 0 && allNumbers && activity !== null && days !== null && months !== null && sex !== null && goalOk && trainingDays.length === days;

  const submit = () => {
    if (!valid) return;
    if (activity === null || days === null || months === null || sex === null || !goalOk) return;
    onDone({ name: name.trim(), age, heightCm, weightKg, activity, daysAvailable: days, trainingDays, trainingExperienceMonths: months, sex, goalWeightKg: goal });
  };

  return (
    <ScrollView
      testID="onboarding"
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 40, paddingBottom: 40, gap: 16 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ gap: 6 }}>
        <Text style={{ fontFamily: t.fonts.display, fontSize: t.type.titleLg, color: t.color.text }}>{tr(lang, 'ob.brand')}</Text>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted, lineHeight: t.type.caption * t.leading.normal }}>
          {tr(lang, 'ob.intro')}
        </Text>
      </View>

      <GlassPanel padding="lg" intensity={55}>
        <View style={{ gap: 14 }}>
          <View style={{ gap: 6 }}>
            <FieldLabel>{tr(lang, 'ob.name')}</FieldLabel>
            <TextField value={name} onChangeText={setName} placeholder={tr(lang, 'ob.namePlaceholder')} maxLength={24} testID="ob-name" />
          </View>

          <View style={{ gap: 6 }}>
            <FieldLabel>{tr(lang, 'ob.age')}</FieldLabel>
            <TextField value={ageText} onChangeText={setAgeText} placeholder={tr(lang, 'ob.agePlaceholder')} keyboardType="number-pad" maxLength={2} testID="ob-age" />
            {ageText !== '' && !hasAge ? <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.warn }}>{tr(lang, 'ob.ageRange')}</Text> : null}
          </View>

          <View style={{ gap: 6 }}>
            <FieldLabel>{tr(lang, 'ob.height')}</FieldLabel>
            <TextField value={heightText} onChangeText={setHeightText} placeholder={tr(lang, 'ob.heightPlaceholder')} keyboardType="number-pad" maxLength={3} testID="ob-height" />
            {heightText !== '' && !hasHeight ? <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.warn }}>{tr(lang, 'ob.heightRange')}</Text> : null}
          </View>

          <View style={{ gap: 6 }}>
            <FieldLabel>{tr(lang, 'ob.weight')}</FieldLabel>
            <TextField value={weightText} onChangeText={setWeightText} placeholder={tr(lang, 'ob.weightPlaceholder')} keyboardType="decimal-pad" maxLength={5} testID="ob-weight" />
            {weightText !== '' && !hasWeight ? <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.warn }}>{tr(lang, 'ob.weightRange')}</Text> : null}
          </View>

          <View style={{ gap: 8 }}>
            <FieldLabel>{tr(lang, 'ob.activity')}</FieldLabel>
            {/* an explicit full width and shrinking chips: the row used to push the card
                wider than the screen, which cut every label on the right edge */}
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignSelf: 'stretch' }}>
              {activityOptions.map((o) => (
                <GlassChip
                  key={o.value}
                  label={tr(lang, o.key)}
                  active={activity === o.value}
                  onPress={() => setActivity(o.value)}
                  testID={`ob-activity-${o.value}`}
                />
              ))}
            </View>
            {activity === null ? (
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>{tr(lang, 'ob.activityHint')}</Text>
            ) : null}
          </View>

          <View style={{ gap: 8 }}>
            <FieldLabel>{tr(lang, 'ob.sex')}</FieldLabel>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignSelf: 'stretch' }}>
              <GlassChip label={tr(lang, 'ob.male')} active={sex === 'male'} onPress={() => setSex('male')} testID="ob-sex-male" />
              <GlassChip label={tr(lang, 'ob.female')} active={sex === 'female'} onPress={() => setSex('female')} testID="ob-sex-female" />
            </View>
            {sex === null ? (
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>{tr(lang, 'ob.sexHint')}</Text>
            ) : null}
          </View>

          {/* the two answers the plan is chosen from */}
          <View style={{ gap: 8 }}>
            <FieldLabel>{tr(lang, 'ob.days')}</FieldLabel>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignSelf: 'stretch' }}>
              {dayOptions.map((d) => (
                <GlassChip
                  key={d}
                  label={String(d)}
                  active={days === d}
                  onPress={() => {
                    setDays(d);
                    // pre-select that many, Saturday first like the week strip
                    setTrainingDays(WEEK_ORDER.slice(0, d));
                  }}
                  testID={`ob-days-${d}`}
                />
              ))}
            </View>
            {days === null ? (
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>{tr(lang, 'ob.daysHint')}</Text>
            ) : null}
          </View>

          <View style={{ gap: 6 }}>
            <FieldLabel>{tr(lang, 'ob.goal')}</FieldLabel>
            <TextField value={goalText} onChangeText={setGoalText} placeholder={tr(lang, 'ob.goalPlaceholder')} keyboardType="decimal-pad" maxLength={5} testID="ob-goal" />
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>
              {tr(lang, 'ob.goalHint')}
            </Text>
          </View>

          <View style={{ gap: 8 }}>
            <FieldLabel>{tr(lang, 'ob.experience')}</FieldLabel>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignSelf: 'stretch' }}>
              {experienceOptions.map((o) => (
                <GlassChip
                  key={o.months}
                  label={tr(lang, o.key)}
                  active={months === o.months}
                  onPress={() => setMonths(o.months)}
                  testID={`ob-exp-${o.months}`}
                />
              ))}
            </View>
            {months === null ? (
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>{tr(lang, 'ob.experienceHint')}</Text>
            ) : null}
          </View>
        </View>
      </GlassPanel>

      <GlassPanel padding="lg" intensity={45}>
        {bmi === null ? (
          <Text testID="bmi-empty" style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted, lineHeight: t.type.caption * t.leading.normal }}>
            {tr(lang, 'ob.bmiPending')}
          </Text>
        ) : (
          <>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              <View style={{ gap: 2 }}>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{tr(lang, 'ob.bmi')}</Text>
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
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>{tr(lang, 'ob.bmiFormula')}</Text>
              <Text style={{ fontFamily: t.fonts.numerals, fontSize: t.type.microSm, color: t.color.textDim, writingDirection: 'ltr' }}>
                {`\u2066${num(weightKg.toFixed(1))} ÷ ${num((heightCm / 100).toFixed(2))}²\u2069`}
              </Text>
            </View>
          </>
        )}
      </GlassPanel>

      {name.trim().length === 0 ? (
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>{tr(lang, 'ob.needName')}</Text>
      ) : null}

      <PrimaryButton label={tr(lang, 'ob.start')} onPress={submit} disabled={!valid} />

      <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim, textAlign: 'center', lineHeight: t.type.microSm * t.leading.normal }}>
        {canPersist
          ? tr(lang, 'ob.savedLocally')
          : tr(lang, 'ob.noStorage')}
      </Text>
    </ScrollView>
  );
}
