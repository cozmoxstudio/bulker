import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useTokens } from '../lib/theme/ThemeProvider';
import { useTabBarInset } from '../lib/theme/insets';
import { GlassPanel, GlassChip, PrimaryButton, SecondaryButton, BackGlyph, IconButton } from '../lib/index';
import { useLang } from './lang';
import { exerciseNameAr, muscleArabic } from './plan-arabic';
import type { Plan } from './plan-engine';
import { planIsStale } from './plan-source';
import { useProfile } from './store';

/**
 * خطتك — the plan the engine just built, session by session.
 *
 * Everything here is the engine's own output: the split, the days, the exercise
 * order, sets, reps, RIR and rest. The engine already refused anything it could not
 * justify, so this screen never has to soften a number.
 *
 * The warnings are not decoration: when the engine says a muscle will fall behind,
 * that sentence is the reason the plan is safe to follow, so it sits above the days.
 */

const L = (lang: 'ar' | 'en', ar: string, en: string) => (lang === 'ar' ? ar : en);

const SPLIT_AR: Record<string, string> = {
  full_body_a_b: 'جسم كامل — أ و ب',
  full_body_a_b_c: 'جسم كامل — أ و ب و ج',
  upper_lower_x2: 'علوي / سفلي ×٢',
  ul_ppl_hybrid: 'علوي / سفلي + دفع / سحب / أرجل',
  ppl_x2: 'دفع / سحب / أرجل ×٢',
};

const restLabel = (s: number, lang: 'ar' | 'en') => (s >= 120
  ? `${Math.round(s / 60 * 10) / 10} ${L(lang, 'دقيقة راحة', 'min rest')}`
  : `${s} ${L(lang, 'ثانية راحة', 's rest')}`);

export function GeneratedPlan({ plan, onBack, onNew }: { plan: Plan; onBack?: () => void; onNew?: () => void }) {
  const t = useTokens();
  const lang = useLang();
  const tabBarInset = useTabBarInset();
  const [open, setOpen] = React.useState<number>(0);
  const [profile] = useProfile();
  /* The plan in hand against the profile now: a banner, never a silent rebuild. */
  const stale = planIsStale(plan, profile as unknown as Record<string, unknown>);
  const totalSets = plan.days.reduce((s, d) => s + d.exercises.reduce((a, x) => a + x.sets, 0), 0);
  const nutrition = plan.nutrition as Record<string, number>;
  /* A declared injury no longer stops the plan; it either leaves exercises out or,
     while the data records no conflict for it, leaves everything in. The line says
     which of the two happened, so the plan is not mistaken for an injury-adjusted one. */
  const injuries = (plan.profile.injuries ?? []).filter(Boolean);
  const excluded = plan.excluded_exercises ?? [];
  const shown = excluded.slice(0, 3).join('، ');
  const rest = excluded.length > 3 ? (lang === 'ar' ? ` و${excluded.length - 3} غيرهم` : ` and ${excluded.length - 3} more`) : '';
  const injuryNote = !injuries.length ? null
    : excluded.length
      ? L(lang,
        `التمارين دي مش في الخطة بسبب الإصابة: ${shown}${rest}. الخطة مش بديل عن رأي مختص.`,
        `Not in this plan because of your injury: ${shown}${rest}. A plan is not a substitute for a specialist.`)
      : L(lang,
        'مفيش تمارين مسجّلة عندنا كمتعارضة مع الإصابة اللي اخترتها، فمفيش تمارين اتشالت من الخطة. الخطة مش بديل عن رأي مختص.',
        'We have no exercises recorded as conflicting with the injury you picked, so nothing was left out. A plan is not a substitute for a specialist.');

  return (
    <ScrollView
      testID="plan-generated"
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: tabBarInset, gap: 12 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 40 }}>
        {onBack ? <IconButton label={L(lang, 'رجوع', 'Back')} icon={<BackGlyph size={16} />} onPress={onBack} /> : null}
        <Text style={{ fontFamily: t.fonts.display, fontSize: t.type.title, color: t.color.text, writingDirection: lang }}>
          {L(lang, 'خطتك', 'Your plan')}
        </Text>
      </View>

      {/* Built on numbers he has since changed. It says so instead of quietly
          rebuilding: a plan that changes under him is worse than one that is out
          of date and says it. */}
      {stale ? (
        <GlassPanel testID="plan-stale" padding="lg" intensity={50}>
          <View style={{ gap: 8 }}>
            <Text style={{ fontFamily: t.fonts.bodyBold, fontSize: t.type.body, color: t.color.text, writingDirection: lang }}>
              {L(lang, 'خطتك اتبنت على أرقام قديمة', 'Your plan was built on older numbers')}
            </Text>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted, lineHeight: 21, writingDirection: lang }}>
              {L(lang,
                'الوزن أو أيام التمرين أو الهدف اتغيّر بعد ما اتبنت الخطة دي. ابنِ خطة جديدة تاخد الأرقام الجديدة.',
                'Your weight, training days or goal changed after this plan was built. Build a new one from the new numbers.')}
            </Text>
            <PrimaryButton testID="plan-stale-rebuild" label={L(lang, 'ابنِ خطة جديدة', 'Build a new plan')} onPress={() => onNew?.()} fullWidth />
          </View>
        </GlassPanel>
      ) : null}

      <GlassPanel padding="xl" style={{ gap: 10 }}>
        <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.body, color: t.color.text, writingDirection: lang }}>
          {SPLIT_AR[plan.split] ?? plan.split}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          <GlassChip label={`${plan.days.length} ${L(lang, 'أيام', 'days')}`} />
          <GlassChip label={`${totalSets} ${L(lang, 'مجموعة/أسبوع', 'sets/week')}`} />
          <GlassChip label={`${nutrition.kcal} ${L(lang, 'سعرة', 'kcal')}`} />
          <GlassChip label={`${nutrition.protein_g}g ${L(lang, 'بروتين', 'protein')}`} />
        </View>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim, lineHeight: 21, writingDirection: lang }}>
          {L(lang,
            'الخطة دي اتبنت على إجاباتك انت: الخبرة والأدوات والهدف وطول الجلسة. لو غيّرت أي إجابة، الخطة ما بتتغيّرش لوحدها — ابني خطة جديدة من الزرار اللي تحت.',
            'This plan is built from your own answers: experience, equipment, goal and session length. Changing an answer does not change it on its own - build a new one with the button below.')}
        </Text>
        {injuryNote ? (
          <Text testID="plan-injury-note" style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted, lineHeight: 21, writingDirection: lang }}>
            {injuryNote}
          </Text>
        ) : null}
      </GlassPanel>

      {plan.warnings.length ? (
        <GlassPanel padding="xl" style={{ gap: 6 }}>
          {plan.warnings.map((w) => (
            <Text
              key={w}
              style={{ fontFamily: t.fonts.bodyMedium, fontSize: t.type.caption, color: t.color.warn ?? t.color.accent, lineHeight: 22, writingDirection: lang }}
            >
              {w}
            </Text>
          ))}
        </GlassPanel>
      ) : null}

      {plan.days.map((day, i) => (
        <GlassPanel key={day.day} padding="xl" style={{ gap: 10 }}>
          <View
            style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
          >
            <Text style={{ fontFamily: t.fonts.display, fontSize: t.type.heading, color: t.color.text, writingDirection: lang }}>
              {day.day}
            </Text>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim }}>
              {day.est_minutes} {L(lang, 'دقيقة', 'min')}
            </Text>
          </View>
          {day.exercises.map((x, j) => (
            <View
              key={`${x.name}-${j}`}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                paddingVertical: 8,
                borderTopWidth: j === 0 ? 0 : 1,
                borderTopColor: t.color.hairline ?? 'rgba(255,255,255,0.06)',
                gap: 8,
              }}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontFamily: t.fonts.bodyMedium, fontSize: t.type.body, color: t.color.text, writingDirection: lang }}>
                  {exerciseNameAr(x.name)}
                </Text>
                <Text style={{ fontFamily: t.fonts.mono ?? t.fonts.body, fontSize: t.type.caption, color: t.color.textDim }}>
                  {x.sets} × {x.mode === 'time' ? x.reps : `${x.reps}`} · RIR {x.rir} · {restLabel(x.rest_sec, lang)}
                </Text>
              </View>
            </View>
          ))}
        </GlassPanel>
      ))}

      <GlassPanel padding="xl" style={{ gap: 8 }}>
        <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.body, color: t.color.text, writingDirection: lang }}>
          {L(lang, 'إزاي تتقدم', 'How to progress')}
        </Text>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim, lineHeight: 22, writingDirection: lang }}>
          {String(plan.progression.how_ar ?? '')}
        </Text>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim, lineHeight: 22, writingDirection: lang }}>
          {String(plan.progression.start_load_ar ?? '')}
        </Text>
        {(plan.deload.schedule_weeks as number[])?.length ? (
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim, lineHeight: 22, writingDirection: lang }}>
            {String(plan.deload.how_ar ?? '')}
          </Text>
        ) : null}
      </GlassPanel>

      {plan.guidance.length ? (
        <GlassPanel padding="xl" style={{ gap: 6 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.body, color: t.color.text, writingDirection: lang }}>
            {L(lang, 'نصايح للأدوات اللي عندك', 'Notes for your equipment')}
          </Text>
          {plan.guidance.map((g) => (
            <Text key={g} style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim, lineHeight: 22, writingDirection: lang }}>
              · {g}
            </Text>
          ))}
        </GlassPanel>
      ) : null}

      <GlassPanel padding="xl" style={{ gap: 6 }}>
        <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.body, color: t.color.text, writingDirection: lang }}>
          {L(lang, 'اللي بتدرّبه كل أسبوع', 'Weekly sets per muscle')}
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {Object.keys(plan.weekly_sets).map((m) => (
            <GlassChip key={m} label={`${muscleArabic[m] ?? m} ${plan.weekly_sets[m]}`} />
          ))}
        </View>
      </GlassPanel>

      <PrimaryButton label={L(lang, 'غيّر إجابة وابني خطة تانية', 'Change an answer and rebuild')} onPress={() => onNew?.()} fullWidth />
      <SecondaryButton label={L(lang, 'رجوع', 'Back')} onPress={() => onBack?.()} fullWidth />
    </ScrollView>
  );
}
