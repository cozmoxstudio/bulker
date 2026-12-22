import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useTokens } from '../src/theme/ThemeProvider';
import { GlassPanel, GlassChip, IconButton, BackGlyph, Num, ProgressBar, LabeledProgressBar } from '../src/index';
import { num, formatInt } from '../src/i18n/format';
import { computeTargets } from './data';
import { useProfile, useMeals, mealTotals, addMeal, removeMeal } from './store';

/**
 * التغذية — the day's food against the targets the engine computed.
 *
 * The target is not a constant: it comes from the profile (weight, height, age,
 * activity, surplus), so a user who edits حسابي sees this screen move with it.
 * Meals come from the store, which is the same list التغذية writes and Home reads
 * for its "سعرات متبقية" card — one number, one source.
 */

export function NutritionScreen({ onBack }: { onBack?: () => void } = {}) {
  const t = useTokens();
  const [profile] = useProfile();
  const targets = computeTargets(profile);
  const meals = useMeals();
  const totals = mealTotals(meals);
  const left = Math.max(0, targets.kcal - totals.kcal);
  const proteinLeft = Math.max(0, targets.proteinG - (totals.proteinG ?? 0));

  return (
    <ScrollView
      testID="nutrition-screen"
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 40, gap: 12 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 40 }}>
        <IconButton testID="back" label="رجوع" size="sm" tone="ghost" icon={<BackGlyph size={14} color={t.color.textMuted} />} onPress={() => onBack?.()} />
        <View style={{ flex: 1, alignItems: 'center', gap: 1 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.bodyLg, color: t.color.text }}>التغذية</Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{`الهدف ${formatInt(targets.kcal)} سعرة`}</Text>
        </View>
        <View style={{ width: 32 }} />
      </View>

      <GlassPanel padding="lg" intensity={55}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
          <Num size={t.type.title}>{formatInt(left)}</Num>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>سعرة متبقية</Text>
          <View style={{ flex: 1 }} />
          <GlassChip label={`${formatInt(totals.kcal)} اتاكلت`} />
        </View>
        <View style={{ marginTop: 10, gap: 10 }}>
          <LabeledProgressBar label="السعرات" percent={(totals.kcal / targets.kcal) * 100} value={`${formatInt(totals.kcal)} / ${formatInt(targets.kcal)}`} />
          <LabeledProgressBar
            label="البروتين"
            percent={((totals.proteinG ?? 0) / targets.proteinG) * 100}
            value={`${formatInt(totals.proteinG ?? 0)} / ${formatInt(targets.proteinG)} جم`}
          />
        </View>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim, marginTop: 10 }}>
          {`فاضل ${formatInt(proteinLeft)} جم بروتين على الهدف`}
        </Text>
      </GlassPanel>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.label, color: t.color.text }}>وجبات النهارده</Text>
        <View style={{ flex: 1 }} />
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{`${formatInt(meals.length)} وجبة`}</Text>
      </View>

      {meals.map((m) => (
        <GlassPanel key={m.id} padding="lg" intensity={40}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontFamily: t.fonts.bodyMedium, fontSize: t.type.caption, color: t.color.text }}>{m.name}</Text>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{m.detail}</Text>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 2 }}>
              <Text style={{ fontFamily: t.fonts.numerals, fontSize: t.type.caption, color: t.color.text }}>{formatInt(m.kcal)}</Text>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>{m.protein === null ? 'بروتين —' : `${formatInt(m.protein)} جم`}</Text>
            </View>
            <Pressable testID={`meal-remove-${m.id}`} onPress={() => removeMeal(m.id)} style={{ padding: 6 }}>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim }}>×</Text>
            </Pressable>
          </View>
        </GlassPanel>
      ))}

      <Pressable testID="meal-add" onPress={() => addMeal({ name: 'وجبة', detail: 'مضافة من التغذية', kcal: 400, protein: 30 })}>
        <GlassPanel padding="lg" intensity={35}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.body, color: t.color.accent }}>+</Text>
            <Text style={{ fontFamily: t.fonts.bodyMedium, fontSize: t.type.caption, color: t.color.text }}>ضيف وجبة</Text>
            <View style={{ flex: 1 }} />
            {/* the two numbers are what this quick-add writes, so it says so instead of
                reading like a fact about a meal he ate */}
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>اقتراح سريع · 400 سعرة · 30 جم</Text>
          </View>
        </GlassPanel>
      </Pressable>

      <GlassPanel padding="lg" intensity={40}>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim, lineHeight: t.type.microSm * t.leading.normal }}>
          {`الهدف محسوب من بياناتك: ${num(profile.weightKg.toFixed(1))} كجم، ${formatInt(profile.heightCm)} سم، ${formatInt(profile.age)} سنة. غيّرها من «حسابي» والأرقام هنا بتتغير معاها.`}
        </Text>
      </GlassPanel>
    </ScrollView>
  );
}
