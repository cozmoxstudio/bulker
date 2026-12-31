import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useTokens } from '../lib/theme/ThemeProvider';
import { useTabBarInset } from '../lib/theme/insets';
import {
  GlassPanel, GlassChip, IconButton, BackGlyph, Num, ProgressBar, LabeledProgressBar,
  BottomSheet, TextField, FieldLabel, PrimaryButton, GhostButton,
} from '../lib/index';
import { num, formatInt, countUnit } from '../lib/i18n/format';
import { computeTargets } from './data';
import { useProfile, useMeals, mealTotals, addMeal, updateMeal, removeMeal, useTrainingLogs } from './store';
import { tdeeFromLogs } from './logs';
import { useLang } from './lang';
import { t as tr } from '../lib/i18n/strings';

/**
 * التغذية — the day's food against the targets the engine computed.
 *
 * The target is not a constant: it comes from the profile (weight, height, age,
 * activity, surplus), so a user who edits حسابي sees this screen move with it.
 * Meals come from the store, which is the same list التغذية writes and Home reads
 * for its "سعرات متبقية" card — one number, one source.
 */

export function NutritionScreen({ onBack }: { onBack?: () => void } = {}) {
  const tabBarInset = useTabBarInset();
  const t = useTokens();
  const lang = useLang();
  const [profile] = useProfile();
  const targets = computeTargets(profile);
  const meals = useMeals();
  /*
   * The meal he is editing, or a blank one he is adding. It used to be impossible:
   * «ضيف وجبة» wrote a fixed 400 kcal / 30 g row, which is where three identical
   * meals with no relation to his day came from.
   */
  const [edit, setEdit] = React.useState<null | { id?: string; name: string; kcal: string; protein: string }>(null);
  const saveMeal = () => {
    if (!edit) return;
    const name = edit.name.trim() || tr(lang, 'unit.meal');
    const kcal = Math.max(0, Math.round(Number(edit.kcal.replace(',', '.')) || 0));
    const protein = edit.protein.trim() === '' ? null : Math.max(0, Math.round(Number(edit.protein.replace(',', '.')) || 0));
    if (edit.id) updateMeal(edit.id, { name, kcal, protein });
    else addMeal({ name, detail: '', kcal, protein });
    setEdit(null);
  };
  const totals = mealTotals(meals);
  /*
   * The measured burn rate beside the calculated one. nutrition.energy.tdee_back_calculation reads
   * the dated log, so this is the number that comes from what actually happened; when there is not
   * enough record it says what is missing instead of showing the calculated number twice.
   */
  const datedLogs = useTrainingLogs();
  const measured = tdeeFromLogs(datedLogs);
  const measuredLine = measured.status === 'ok'
    ? `حرقك المقاس ${formatInt(measured.tdee)} ${countUnit(lang, measured.tdee, 'kcal')} من ${formatInt(measured.days)} ${countUnit(lang, measured.days, 'days')} مسجّل، والمحسوب ${formatInt(targets.tdee)}`
    : `حرقك المقاس لسه مش جاهز: ${measured.why}`;
  const left = Math.max(0, targets.kcal - totals.kcal);
  const proteinLeft = Math.max(0, targets.proteinG - totals.protein);

  return (
    <ScrollView
      testID="nutrition-screen"
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: tabBarInset + 16, gap: 12, flexGrow: 1 }}
      showsVerticalScrollIndicator={false}
    >
      {/* the column takes the whole screen and the cards are what grow into it: the
          day's meals are the content, so no half screen of dead space under them */}
      <View style={{ flexGrow: 1, gap: 12 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 40 }}>
        <IconButton testID="back" label="رجوع" size="sm" tone="ghost" icon={<BackGlyph size={14} color={t.color.textMuted} />} onPress={() => onBack?.()} />
        <View style={{ flex: 1, alignItems: 'center', gap: 1 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.bodyLg, color: t.color.text }}>{tr(lang, 'nutrition.title')}</Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{`${tr(lang, 'nutrition.target')} ${formatInt(targets.kcal)} ${tr(lang, 'unit.kcal')}`}</Text>
        </View>
        <View style={{ width: 32 }} />
      </View>

      <GlassPanel padding="lg" intensity={55}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
          <Num size={t.type.title}>{formatInt(left)}</Num>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>{countUnit(lang, left, 'kcalLeft')}</Text>
          <View style={{ flex: 1 }} />
          <GlassChip label={`${formatInt(totals.kcal)} ${countUnit(lang, totals.kcal, 'kcalEaten')}`} />
        </View>
        <View style={{ marginTop: 10, gap: 10 }}>
          <LabeledProgressBar label="السعرات" percent={(totals.kcal / targets.kcal) * 100} value={`${formatInt(totals.kcal)} / ${formatInt(targets.kcal)}`} />
          <LabeledProgressBar
            label="البروتين"
            percent={(totals.protein / targets.proteinG) * 100}
            value={`${formatInt(totals.protein)} / ${formatInt(targets.proteinG)} جم`}
          />
        </View>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim, marginTop: 10 }}>
          {`فاضل ${formatInt(proteinLeft)} جم بروتين على الهدف`}
        </Text>
        <Text testID="measured-tdee" style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim, marginTop: 4 }}>
          {measuredLine}
        </Text>
      </GlassPanel>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.label, color: t.color.text }}>{tr(lang, 'nutrition.mealsToday')}</Text>
        <View style={{ flex: 1 }} />
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{`${formatInt(meals.length)} ${tr(lang, 'unit.meal')}`}</Text>
      </View>

      {/* an empty day says so: no sample meals, no zero rows pretending to be his */}
      {meals.length === 0 ? (
        <GlassPanel padding="lg" intensity={35} style={{ flexGrow: 1, justifyContent: 'center' }}>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted, lineHeight: t.type.caption * t.leading.normal }}>
            {tr(lang, 'nutrition.noMeals')}
          </Text>
        </GlassPanel>
      ) : null}

      {meals.length > 0 ? (
      <View style={{ flexGrow: 1, gap: 12 }}>
      {meals.map((m) => (
        <Pressable
          key={m.id}
          testID={`meal-edit-${m.id}`}
          style={{ flexGrow: 1 }}
          onPress={() => setEdit({ id: m.id, name: m.name, kcal: String(m.kcal), protein: m.protein === null ? '' : String(m.protein) })}
        >
        <GlassPanel padding="lg" intensity={40} style={{ flexGrow: 1, justifyContent: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontFamily: t.fonts.bodyMedium, fontSize: t.type.caption, color: t.color.text }}>{m.name}</Text>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{m.detail}</Text>
            </View>
            <View style={{ alignItems: 'flex-end', gap: 2 }}>
              <Text style={{ fontFamily: t.fonts.numerals, fontSize: t.type.caption, color: t.color.text }}>{formatInt(m.kcal)}</Text>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>{m.protein === null ? tr(lang, 'nutrition.noProtein') : `${formatInt(m.protein)} ${tr(lang, 'unit.gram')}`}</Text>
            </View>
            <Pressable testID={`meal-remove-${m.id}`} onPress={() => removeMeal(m.id)} style={{ padding: 6 }}>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim }}>×</Text>
            </Pressable>
          </View>
        </GlassPanel>
        </Pressable>
      ))}
      </View>
      ) : null}

      <Pressable testID="meal-add" onPress={() => setEdit({ name: '', kcal: '', protein: '' })}>
        <GlassPanel padding="lg" intensity={35}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.body, color: t.color.accent }}>+</Text>
            <Text style={{ fontFamily: t.fonts.bodyMedium, fontSize: t.type.caption, color: t.color.text }}>{tr(lang, 'nutrition.addMeal')}</Text>
            <View style={{ flex: 1 }} />
            {/* the two numbers are what this quick-add writes, so it says so instead of
                reading like a fact about a meal he ate */}
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>{tr(lang, 'nutrition.addMealHint')}</Text>
          </View>
        </GlassPanel>
      </Pressable>

      <GlassPanel padding="lg" intensity={40}>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim, lineHeight: t.type.microSm * t.leading.normal }}>
          {`الهدف محسوب من بياناتك: ${num(profile.weightKg.toFixed(1))} كجم، ${formatInt(profile.heightCm)} سم، ${formatInt(profile.age)} سنة. غيّرها من حسابي والأرقام هنا بتتغير معاها.`}
        </Text>
      </GlassPanel>

      </View>

      {/* the editor: the same sheet for a new meal and for one he tapped */}
      {edit ? (
        <BottomSheet title={edit.id ? tr(lang, 'nutrition.editMeal') : tr(lang, 'nutrition.newMeal')}>
          <View style={{ gap: 14 }}>
            <View style={{ gap: 6 }}>
              <FieldLabel>{tr(lang, 'nutrition.name')}</FieldLabel>
              <TextField
                testID="meal-name"
                value={edit.name}
                onChangeText={(v) => setEdit({ ...edit, name: v })}
                placeholder="مثال: فطار"
                maxLength={30}
              />
            </View>
            <View style={{ gap: 6 }}>
              <FieldLabel>{tr(lang, 'nutrition.kcal')}</FieldLabel>
              <TextField
                testID="meal-kcal"
                value={edit.kcal}
                onChangeText={(v) => setEdit({ ...edit, kcal: v })}
                placeholder="مثال 520"
                keyboardType="number-pad"
                maxLength={5}
              />
            </View>
            <View style={{ gap: 6 }}>
              <FieldLabel>{tr(lang, 'nutrition.protein')}</FieldLabel>
              <TextField
                testID="meal-protein"
                value={edit.protein}
                onChangeText={(v) => setEdit({ ...edit, protein: v })}
                placeholder="مثال 35"
                keyboardType="number-pad"
                maxLength={4}
              />
            </View>
            <PrimaryButton testID="meal-save" label={edit.id ? tr(lang, 'nutrition.save') : tr(lang, 'nutrition.add')} onPress={saveMeal} fullWidth />
            <GhostButton label="إلغاء" onPress={() => setEdit(null)} fullWidth />
          </View>
        </BottomSheet>
      ) : null}
    </ScrollView>
  );
}
