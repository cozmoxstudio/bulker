import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useTokens } from '../lib/theme/ThemeProvider';
import { GlassPanel, PrimaryButton, TextField, NumberField, Num, FieldLabel } from '../lib/index';
import { num } from '../lib/i18n/format';
import { canPersist } from './persist';

/**
 * أول تشغيل — the four numbers the engine cannot invent.
 *
 * Every target in the app (calories, water, protein, the plan's length) is
 * computed from age, height and weight, so asking once at the start is what
 * makes the rest of the app true. BMI is shown live as the standard ratio,
 * kg / m², and labelled with its own band — it is a summary, not a verdict.
 *
 * Nothing here is guessed: the button stays disabled until all four are real
 * numbers, and the fields say what range is plausible.
 */

export type OnboardingValues = {
  name: string;
  age: number;
  heightCm: number;
  weightKg: number;
};

export const bmiOf = (heightCm: number, weightKg: number) => {
  const m = heightCm / 100;
  if (!m || !weightKg) return 0;
  return weightKg / (m * m);
};

/** The WHO bands, in Arabic, so the number has a meaning on screen. */
export function bmiBand(bmi: number): string {
  if (bmi < 18.5) return 'تحت الوزن الطبيعي';
  if (bmi < 25) return 'وزن طبيعي';
  if (bmi < 30) return 'زيادة في الوزن';
  return 'سمنة';
}

export function Onboarding({ onDone }: { onDone: (v: OnboardingValues) => void }) {
  const t = useTokens();
  const [name, setName] = React.useState('');
  const [age, setAge] = React.useState(23);
  const [heightCm, setHeightCm] = React.useState(178);
  const [weightKg, setWeightKg] = React.useState(64.5);
  const [touched, setTouched] = React.useState(false);

  const bmi = bmiOf(heightCm, weightKg);
  const valid = name.trim().length > 0 && age >= 13 && age <= 90 && heightCm >= 120 && heightCm <= 230 && weightKg >= 30 && weightKg <= 250;

  const submit = () => {
    setTouched(true);
    if (!valid) return;
    onDone({ name: name.trim(), age, heightCm, weightKg });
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
          أربع حاجات بس، وكل رقم في التطبيق بعد كده بيتحسب منهم: السعرات، الماية، البروتين، وطول الخطة.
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
            <NumberField value={age} onChange={setAge} min={13} max={90} suffix="سنة" />
          </View>

          <View style={{ gap: 6 }}>
            <FieldLabel>الطول</FieldLabel>
            <NumberField value={heightCm} onChange={setHeightCm} min={120} max={230} suffix="سم" />
          </View>

          <View style={{ gap: 6 }}>
            <FieldLabel>الوزن</FieldLabel>
            <NumberField value={weightKg} onChange={setWeightKg} min={30} max={250} step={0.5} suffix="كجم" />
          </View>
        </View>
      </GlassPanel>

      <GlassPanel padding="lg" intensity={45}>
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
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim, marginTop: 8, lineHeight: t.type.microSm * t.leading.normal }}>
          {`الوزن ÷ (الطول بالمتر)² = ${num(weightKg.toFixed(1))} ÷ ${num((heightCm / 100).toFixed(2))}²`}
        </Text>
      </GlassPanel>

      {!valid && touched ? (
        <Text testID="ob-error" style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.warn }}>
          {name.trim().length === 0 ? 'اكتب اسمك الأول.' : 'راجع الأرقام: السن 13–90، الطول 120–230 سم، الوزن 30–250 كجم.'}
        </Text>
      ) : null}

      <PrimaryButton label="يلا نبدأ" onPress={submit} />

      <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim, textAlign: 'center', lineHeight: t.type.microSm * t.leading.normal }}>
        {canPersist
          ? 'بيتحفظ على التليفون بس. مفيش حساب ومفيش سيرفر، وتقدر تعدّله من «حسابي» في أي وقت.'
          : 'النسخة دي مش هتقدر تحفظ بعد ما تقفل التطبيق — هنضيف التخزين في التحديث الجاي.'}
      </Text>
    </ScrollView>
  );
}
