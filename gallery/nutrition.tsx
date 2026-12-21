import React from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { useTokens } from '../src/theme/ThemeProvider';
import { num, formatInt } from '../src/i18n/format';
import {
  GlassPanel, GlassChip, SectionHeaderRow, LabeledProgressBar, NumberField, SuffixInput,
  PrimaryButton, SecondaryButton, GhostButton, DangerButton, IconButton, HalfGauge, CalorieRing, Rail, BackGlyph, PlusGlyph, MinusGlyph, CheckGlyph,
  TextField, TextAreaField, FieldLabel, ChevronGlyph, CloseGlyph,
} from '../src/index';
import { waterCupMl, waterBottleMl, computeTargets, computeWater, waterSegmentsFor, todaySession } from './data';
import { useProfile, trainingMinutesToday, useMeals, mealTotals, addMeal, updateMeal, removeMeal, resetMeals, waterTargetMl, useWater, waterMlTotal, logWater, undoWater, Meal } from './store';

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
  const waterTarget = waterTargetMl(profile, trainingMinutesToday(true));
  const target = { kcal: computed.kcal, protein: computed.proteinG, water: waterTarget / 1000 };
  const meals = useMeals();
  const totals = mealTotals(meals);
  const water = useWater();
  // The eaten half is his meals and his water, not a fixed log: edit a meal or
  // add a glass and every rail on this screen moves, the same figures Home shows.
  const eaten = { kcal: totals.kcal, protein: totals.protein, water: waterMlTotal(water) / 1000 };
  const [draft, setDraft] = React.useState<Draft | null>(null);
  const [quickKcal, setQuickKcal] = React.useState(0);
  const [quickProtein, setQuickProtein] = React.useState('');
  const weight = profile.weightKg;
  const remaining = target.kcal - eaten.kcal;

  return (
    <View style={{ flex: 1 }}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 20 }} showsVerticalScrollIndicator={false}>
      {/* header */}
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 40 }}>
        <IconButton testID="back" label="رجوع" size="sm" tone="ghost" icon={<BackGlyph size={14} color={t.color.textMuted} />} onPress={() => onBack?.()} />
        <View style={{ flex: 1, alignItems: 'center', gap: 1 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.bodyLg, color: t.color.text }}>التغذية والمياه</Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{`النهارده · تمرين ${todaySession.name}`}</Text>
        </View>
        <View style={{ width: 32 }} />
      </View>

      {/* today's calorie target */}
      <GlassPanel padding="lg" intensity={55} style={{ marginTop: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <HalfGauge percent={Math.min(100, (eaten.kcal / target.kcal) * 100)} size={136} stroke={10}>
            <Num size={29}>{`${int(Math.round(Math.min(1, eaten.kcal / target.kcal) * 100))}%`}</Num>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>من هدف اليوم</Text>
          </HalfGauge>
          <View style={{ flex: 1, gap: 6 }}>
            {eaten.kcal === 0 ? (
              // nothing logged yet: the difference would just print the target a
              // second time, so the line says what is actually true instead
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted }}>لسه ما سجلتش سعرات النهارده</Text>
            ) : (
              <>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.accent }}>
                  {remaining < 0 ? 'فوق هدف اليوم' : 'متبقي من هدف اليوم'}
                </Text>
                <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
                  <Num size={19} color={t.color.textMuted}>{int(Math.abs(remaining))}</Num>
                  <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim, marginBottom: 3 }}>سعرة</Text>
                </View>
              </>
            )}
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
          active={eaten.protein >= target.protein}
        />
        <Rail label="مياه" value={`${dec(eaten.water)} / ${dec(target.water)} لتر`} ratio={eaten.water / target.water} />
      </View>

      {/* manual entry: calories, protein optional */}
      <View style={{ marginTop: 12 }}>
        <SectionHeaderRow title="إدخال يدوي" action="البروتين اختياري" />
        <View style={{ gap: 8, paddingHorizontal: 4 }}>
          <NumberField value={quickKcal} onChange={setQuickKcal} min={0} max={3000} step={50} suffix="سعرة" />
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <TextField
              testID="quick-protein"
              value={quickProtein}
              onChangeText={(v) => setQuickProtein(v.replace(/[^0-9]/g, ''))}
              keyboardType="number-pad"
              placeholder="جم بروتين (اختياري)"
            />
          </View>
          <IconButton
            testID="quick-add"
            label="أضف"
            size="sm"
            tone="primary"
            icon={<PlusGlyph size={12} color={t.color.textInverse} />}
            onPress={() => {
              const protein = quickProtein.trim() === '' ? null : Number(quickProtein);
              if (quickKcal <= 0 && protein === null) return;
              addMeal({ name: 'إدخال سريع', detail: 'اتسجل من الإدخال اليدوي', kcal: quickKcal, protein });
              setQuickKcal(0);
              setQuickProtein('');
            }}
          />
          </View>
        </View>
      </View>

      {/* water: glass, bottle, undo */}
      <View style={{ marginTop: 12 }}>
        <SectionHeaderRow title="المياه" action={`${dec(eaten.water)} من ${dec(target.water)} لتر`} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 }}>
          <View style={{ flex: 1 }}>
            <SecondaryButton label={`كوب ${int(waterCupMl)} مل`} fullWidth onPress={() => logWater(waterCupMl, 'كوب')} />
          </View>
          <View style={{ flex: 1 }}>
            <SecondaryButton label={`زجاجة ${int(waterBottleMl)} مل`} fullWidth onPress={() => logWater(waterBottleMl, 'زجاجة')} />
          </View>
          <GhostButton
            label="تراجع"
            disabled={water.length === 0}
            icon={<MinusGlyph size={10} color={t.color.textMuted} />}
            onPress={() => undoWater()}
          />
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
      {/* the day's meals: a template he can edit, add to and delete */}
      <View style={{ marginTop: 12 }}>
        <SectionHeaderRow title="وجبات اليوم" action={meals.length === 0 ? 'لا وجبات' : `${int(meals.length)} وجبات`} />
        {meals.length === 0 ? (
          <GlassPanel padding="lg" intensity={50} style={{ marginHorizontal: 4 }}>
            <View style={{ alignItems: 'center', gap: 10 }}>
              <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.label, color: t.color.text }}>مفيش وجبات النهارده</Text>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim, textAlign: 'center' }}>
                مفيش سعرات ولا بروتين محسوبين لحد ما تسجّل. ضيف وجبة بنفسك، أو ابدأ من قالب المصدر الخمس وجبات وتعدّلهم.
              </Text>
              <View testID="meal-add" style={{ alignSelf: 'stretch' }}>
                <PrimaryButton label="أضف وجبة" fullWidth icon={<PlusGlyph size={12} color={t.color.textInverse} />} onPress={() => setDraft(blankDraft())} />
              </View>
              <View testID="meal-restore" style={{ alignSelf: 'stretch' }}>
                <GhostButton label="ابدأ من قالب المصدر" fullWidth onPress={() => resetMeals()} />
              </View>
            </View>
          </GlassPanel>
        ) : (
          <View style={{ gap: 6, paddingHorizontal: 4 }}>
            {meals.map((m, i) => (
              <Pressable
                key={m.id}
                testID={`meal-row-${i}`}
                accessibilityRole="button"
                onPress={() => setDraft({ id: m.id, name: m.name, detail: m.detail, kcal: String(m.kcal), protein: m.protein === null ? '' : String(m.protein) })}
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
                <View style={{ flex: 1, gap: 3 }}>
                  <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.label, color: t.color.text }}>{m.name}</Text>
                  {m.fromTemplate ? (
                    <View style={{ alignSelf: 'flex-start', borderWidth: 1, borderColor: t.color.lineSoft, borderRadius: t.radius.pill, paddingHorizontal: 7, paddingVertical: 2 }}>
                      <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>من القالب</Text>
                    </View>
                  ) : null}
                  <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim, lineHeight: t.type.micro * t.leading.normal }}>{m.detail}</Text>
                </View>
                <View style={{ alignItems: 'flex-start' }}>
                  <Num size={13}>{int(m.kcal)}</Num>
                  <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>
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
                <ChevronGlyph size={11} color={t.color.textMuted} />
              </Pressable>
            ))}
            <View testID="meal-add" style={{ marginTop: 4 }}>
              <PrimaryButton label="أضف وجبة" fullWidth icon={<PlusGlyph size={12} color={t.color.textInverse} />} onPress={() => setDraft(blankDraft())} />
            </View>
          </View>
        )}
      </View>

      </ScrollView>
      {draft ? (
        <MealEditor
          draft={draft}
          onChange={setDraft}
          onCancel={() => setDraft(null)}
          onSave={() => {
            const kcal = Number(draft.kcal) || 0;
            const protein = draft.protein.trim() === '' ? null : Number(draft.protein) || 0;
            if (draft.id) updateMeal(draft.id, { name: draft.name.trim() || 'وجبة', detail: draft.detail.trim(), kcal, protein });
            else addMeal({ name: draft.name.trim() || 'وجبة', detail: draft.detail.trim(), kcal, protein });
            setDraft(null);
          }}
          onDelete={() => {
            if (draft.id) removeMeal(draft.id);
            setDraft(null);
          }}
        />
      ) : null}
    </View>
  );
}

/* ── the meal editor ─────────────────────────────────────────────────────── */

type Draft = { id: string | null; name: string; detail: string; kcal: string; protein: string };

const blankDraft = (): Draft => ({ id: null, name: '', detail: '', kcal: '', protein: '' });

function MealEditor({
  draft,
  onChange,
  onCancel,
  onSave,
  onDelete,
}: {
  draft: Draft;
  onChange: (d: Draft) => void;
  onCancel: () => void;
  onSave: () => void;
  onDelete: () => void;
}) {
  const t = useTokens();
  const editing = draft.id !== null;
  const [confirming, setConfirming] = React.useState(false);
  return (
    <View testID="meal-editor" style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: 'rgba(12, 14, 16, 0.72)', justifyContent: 'flex-end' }}>
      <View style={{ backgroundColor: t.color.surface, borderTopLeftRadius: t.radius.xl, borderTopRightRadius: t.radius.xl, borderWidth: 1, borderColor: t.color.line, padding: 16, gap: 12 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ flex: 1, fontFamily: t.fonts.bodySemibold, fontSize: t.type.bodyLg, color: t.color.text }}>{editing ? 'تعديل الوجبة' : 'وجبة جديدة'}</Text>
          <IconButton testID="meal-cancel-x" label="إغلاق" size="sm" tone="ghost" icon={<CloseGlyph size={12} color={t.color.textMuted} />} onPress={onCancel} />
        </View>

        <View style={{ gap: 5 }}>
          <FieldLabel>اسم الوجبة</FieldLabel>
          <TextField testID="meal-name" value={draft.name} onChangeText={(v) => onChange({ ...draft, name: v })} placeholder="مثال: الإفطار" />
        </View>

        <View style={{ gap: 5 }}>
          <FieldLabel>المكونات</FieldLabel>
          <TextAreaField testID="meal-detail" value={draft.detail} onChangeText={(v) => onChange({ ...draft, detail: v })} placeholder="سطر لكل مكوّن أو كله في سطر" minHeight={78} />
        </View>

        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1, gap: 5 }}>
            <FieldLabel>سعرات</FieldLabel>
            <TextField testID="meal-kcal" value={draft.kcal} onChangeText={(v) => onChange({ ...draft, kcal: v.replace(/[^0-9]/g, '') })} keyboardType="number-pad" placeholder="0" />
          </View>
          <View style={{ flex: 1, gap: 5 }}>
            <FieldLabel>بروتين (جم)</FieldLabel>
            <TextField testID="meal-protein" value={draft.protein} onChangeText={(v) => onChange({ ...draft, protein: v.replace(/[^0-9]/g, '') })} keyboardType="number-pad" placeholder="اختياري" />
          </View>
        </View>

        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim, lineHeight: t.type.microSm * t.leading.normal }}>
          السعرات والبروتين بتكتبهم بإيدك — مش بيتحسبوا أوتوماتيك من المكونات.
        </Text>

        <View testID="meal-save" style={{ marginTop: 2 }}>
          <PrimaryButton label={editing ? 'حفظ التعديل' : 'أضف الوجبة'} fullWidth onPress={onSave} />
        </View>
        <View testID="meal-cancel">
          <SecondaryButton label="إلغاء" fullWidth onPress={onCancel} />
        </View>
        {editing ? (
          <>
            <View style={{ height: 1, backgroundColor: t.color.lineSoft }} />
            <View testID="meal-delete">
              <DangerButton
                label={
                  confirming
                    ? `متأكد؟ احذف «${draft.name.trim() || 'الوجبة'}»`
                    : `احذف «${draft.name.trim() || 'الوجبة'}»`
                }
                fullWidth
                onPress={() => (confirming ? onDelete() : setConfirming(true))}
              />
            </View>
          </>
        ) : null}
      </View>
    </View>
  );
}
