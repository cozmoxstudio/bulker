import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { useTokens } from '../src/theme/ThemeProvider';
import { num, formatInt } from '../src/i18n/format';
import {
  GlassPanel, GlassChip, SectionHeaderRow, LabeledProgressBar, NumberField, SuffixInput,
  PrimaryButton, SecondaryButton, GhostButton, IconButton, HalfGauge, CalorieRing, Rail, BackGlyph, PlusGlyph, MinusGlyph, CheckGlyph,
} from '../src/index';
import { activity, meals as mealPresets, waterCupMl, waterBottleMl, computeTargets, computeWater, waterSegmentsFor } from './data';
import { useProfile, trainingMinutesToday } from './store';

/**
 * التغذية والمياه.
 *
 * The build prompt asks for three things on this screen: the day's targets for
 * calories, protein and water with a progress bar each; manual calorie entry
 * (protein optional) plus saved meals added with one tap, a home shake among
 * them; and a water tracker with a glass button, a bottle button and undo.
 *
 * The calorie and water numbers are the same ones Home shows, so the two screens
 * cannot disagree: 2,180 of 2,600 kcal and 1.5 of 2.5 L.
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


export function NutritionScreen({ onBack }: { onBack?: () => void } = {}) {
  const t = useTokens();
  // Every target is computed for the profile on حسابي; the eaten/drunk halves are logs.
  const [profile] = useProfile();
  const computed = computeTargets(profile);
  const waterTarget = computeWater(profile, trainingMinutesToday(true));
  const target = { kcal: computed.kcal, protein: computed.proteinG, water: waterTarget / 1000 };
  const eaten = { kcal: activity.calories.eaten, protein: 96, water: activity.water.ml / 1000 };
  const weight = profile.weightKg;
  const remaining = target.kcal - eaten.kcal;
  const meals = mealPresets;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 20 }} showsVerticalScrollIndicator={false}>
      {/* header */}
      <View style={{ flexDirection: 'row', alignItems: 'center', height: 40 }}>
        <IconButton testID="back" label="رجوع" size="sm" tone="ghost" icon={<BackGlyph size={14} color={t.color.textMuted} />} onPress={() => onBack?.()} />
        <View style={{ flex: 1, alignItems: 'center', gap: 1 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.bodyLg, color: t.color.text }}>التغذية والمياه</Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>النهارده · الجزء العلوي</Text>
        </View>
        <View style={{ width: 32 }} />
      </View>

      {/* today's calorie target */}
      <GlassPanel padding="lg" intensity={55} style={{ marginTop: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <HalfGauge percent={(eaten.kcal / target.kcal) * 100} size={136} stroke={10}>
            <Num size={29}>{int(eaten.kcal)}</Num>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
              {'من '}
              <Num size={10} color={t.color.textDim}>{int(target.kcal)}</Num>
              {' سعرة'}
            </Text>
          </HalfGauge>
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.accent }}>متبقي من هدف اليوم</Text>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
              <Num size={19} color={t.color.textMuted}>{int(remaining)}</Num>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim, marginBottom: 3 }}>سعرة</Text>
            </View>
          </View>
        </View>
      </GlassPanel>

      {/* the three targets, one bar each */}
      <View style={{ gap: 10, marginTop: 12 }}>
        <Rail label="سعرات" value={`${int(eaten.kcal)} / ${int(target.kcal)}`} ratio={eaten.kcal / target.kcal} active />
        <Rail
          label={`بروتين · ${dec(computed.proteinG / profile.weightKg)} جم/كجم من ${dec(weight)}`}
          value={`${int(eaten.protein)} / ${int(target.protein)} جم`}
          ratio={eaten.protein / target.protein}
        />
        <Rail label="مياه" value={`${dec(eaten.water)} / ${dec(target.water)} لتر`} ratio={eaten.water / target.water} />
      </View>

      {/* manual entry: calories, protein optional */}
      <View style={{ marginTop: 12 }}>
        <SectionHeaderRow title="إدخال يدوي" action="البروتين اختياري" />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 }}>
          <View style={{ flex: 1 }}>
            <NumberField value={0} onChange={() => {}} min={0} max={3000} step={50} suffix="سعرة" />
          </View>
          <View style={{ flex: 1 }}>
            <SuffixInput value="" suffix="جم بروتين" placeholder="اختياري" />
          </View>
          <IconButton label="أضف" size="sm" tone="primary" icon={<PlusGlyph size={12} color={t.color.textInverse} />} onPress={() => {}} />
        </View>
      </View>

      {/* water: glass, bottle, undo */}
      <View style={{ marginTop: 12 }}>
        <SectionHeaderRow title="المياه" action={`${dec(eaten.water)} من ${dec(target.water)} لتر`} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 }}>
          <View style={{ flex: 1 }}>
            <SecondaryButton label={`كوب ${int(waterCupMl)} مل`} fullWidth onPress={() => {}} />
          </View>
          <View style={{ flex: 1 }}>
            <SecondaryButton label={`زجاجة ${int(waterBottleMl)} مل`} fullWidth onPress={() => {}} />
          </View>
          <GhostButton label="تراجع" icon={<MinusGlyph size={10} color={t.color.textMuted} />} onPress={() => {}} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 4, marginTop: 6 }}>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
            {'الهدف '}
            <Num size={11} color={t.color.textMuted}>{dec(target.water)}</Num>
            {' لتر · '}
            <Num size={11} color={t.color.textMuted}>{int(waterSegmentsFor(waterTarget))}</Num>
            {' أجزاء من '}
            <Num size={11} color={t.color.textMuted}>{int(waterCupMl)}</Num>
            {' مل'}
          </Text>
        </View>
      </View>
      {/* saved meals, one tap each */}
      <View style={{ marginTop: 12 }}>
        <SectionHeaderRow title="وجبات محفوظة" action={`${int(meals.length)} وجبات`} />
        <View style={{ gap: 6, paddingHorizontal: 4 }}>
          {meals.map((m) => (
            <View
              key={m.name}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                paddingVertical: 8,
                paddingHorizontal: 12,
                borderRadius: t.radius.md,
                backgroundColor: t.color.surfaceGlass,
                borderWidth: 1,
                borderColor: t.color.lineSoft,
              }}
            >
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.label, color: t.color.text }}>{m.name}</Text>
                <Text numberOfLines={1} style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{m.detail}</Text>
              </View>
              <View style={{ alignItems: 'flex-start' }}>
                <Num size={13}>{int(m.kcal)}</Num>
                <Text style={{ fontFamily: t.fonts.body, fontSize: 10, color: t.color.textDim }}>
                  {'سعرة'}
                  {m.protein === null ? null : (
                    <>
                      {' · '}
                      <Num size={10} color={t.color.textDim}>{int(m.protein)}</Num>
                      {' جم'}
                    </>
                  )}
                </Text>
              </View>
              <View
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 14,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 1,
                  borderColor: t.color.accentLine,
                }}
              >
                <PlusGlyph size={11} color={t.color.accent} />
              </View>
            </View>
          ))}
        </View>
      </View>

      {/* saved meals, one tap each */}
      <View style={{ marginTop: 12 }}>
        <SectionHeaderRow title="وجبات محفوظة" action={`${int(meals.length)} وجبات`} />
        <View style={{ gap: 6, paddingHorizontal: 4 }}>
          {meals.map((m) => (
            <View
              key={m.name}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 10,
                paddingVertical: 8,
                paddingHorizontal: 12,
                borderRadius: t.radius.md,
                backgroundColor: t.color.surfaceGlass,
                borderWidth: 1,
                borderColor: t.color.lineSoft,
              }}
            >
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.label, color: t.color.text }}>{m.name}</Text>
                <Text numberOfLines={1} style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{m.detail}</Text>
              </View>
              <View style={{ alignItems: 'flex-start' }}>
                <Num size={13}>{int(m.kcal)}</Num>
                <Text style={{ fontFamily: t.fonts.body, fontSize: 10, color: t.color.textDim }}>
                  {'سعرة'}
                  {m.protein === null ? null : (
                    <>
                      {' · '}
                      <Num size={10} color={t.color.textDim}>{int(m.protein)}</Num>
                      {' جم'}
                    </>
                  )}
                </Text>
              </View>
              <View
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: 14,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 1,
                  borderColor: t.color.accentLine,
                }}
              >
                <PlusGlyph size={11} color={t.color.accent} />
              </View>
            </View>
          ))}
        </View>
      </View>

      </ScrollView>
    </View>
  );
}
