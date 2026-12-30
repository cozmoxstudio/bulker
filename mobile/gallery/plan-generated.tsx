import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useTokens } from '../lib/theme/ThemeProvider';
import { useTabBarInset } from '../lib/theme/insets';
import { GlassPanel, GlassChip, PrimaryButton, SecondaryButton, BackGlyph, IconButton, SectionLabel, Num } from '../lib/index';
import { useLang } from './lang';
import { exerciseNameAr, muscleArabic } from './plan-arabic';
import { PlanStaleBanner } from './PlanStaleBanner';
import { useTrainingLogs } from './store';
import { setLastReview, lastReviewAt } from './logs';
import { planRules } from './plan-data';
import { reviewPlan, applyChangesToPlan } from './review-engine';
import { ReviewFlow } from './review-flow';
import { formatInt, countUnit } from './format-num';
import { rirLabel } from '../lib/i18n/strings';
import type { Plan } from './plan-engine';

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
  upper_lower_x2: 'علوي / سفلي ×2',
  ul_ppl_hybrid: 'علوي / سفلي + دفع / سحب / أرجل',
  ppl_x2: 'دفع / سحب / أرجل ×2',
};

/* Rest is counted in seconds here too: the exercise screen says «150 ث», so the
 * plan says «150 ث» instead of «2.5 دقيقة». Session length stays in minutes - that
 * is how long the session is, not how long you stand between two sets. */
const restLabel = (s: number, lang: 'ar' | 'en') => `${s} ${L(lang, 'ثانية راحة', 's rest')}`;

export function GeneratedPlan({ plan: builtPlan, onBack, onNew, showReview = true }: { plan: Plan; onBack?: () => void; onNew?: () => void; showReview?: boolean }) {
  const t = useTokens();
  /* The log first: what the person accepted is applied to the numbers they see, and survives a
     reload because it lives in bulker.logs.v1. */
  const logs = useTrainingLogs();
  const plan = React.useMemo(
    () => applyChangesToPlan(builtPlan, logs.reviews?.applied ?? null),
    [builtPlan, logs],
  );
  const lang = useLang();
  const tabBarInset = useTabBarInset();
  const [open, setOpen] = React.useState<number>(0);
  const totalSets = plan.days.reduce((s, d) => s + d.exercises.reduce((a, x) => a + x.sets, 0), 0);
  const nutrition = plan.nutrition as Record<string, number>;
  /* A declared injury no longer stops the plan; it either leaves exercises out or,
     while the data records no conflict for it, leaves everything in. The line says
     which of the two happened, so the plan is not mistaken for an injury-adjusted one. */
  /* Every value below comes from the plan; where the engine produced nothing, the screen says "—". */
  const meso = (plan.mesocycle ?? {}) as Record<string, any>;
  const cardio = (plan.cardio ?? {}) as Record<string, any>;
  const goalPlan = (plan.goal_plan ?? {}) as Record<string, any>;
  const programmeLength = Number.isFinite(meso.length_weeks) ? String(meso.length_weeks) : '—';
  /* Each week number sits inside its own LTR isolate (U+2066 … U+2069) so Arabic bidi
     cannot swap their order: week 5 always reads first, week 9 second. */
  /* One self-describing token per deload week. A single "5 و 9" string gets reordered by Arabic
     bidi, so the order cannot be trusted; "أسبوع 5" cannot be misread as week 9. */
  const deloadWeeks: number[] = Array.isArray(meso.deload_weeks)
    ? (meso.deload_weeks as number[]).slice().sort((a, b) => a - b)
    : [];
  /* The words sit next to each number so the RTL line cannot be read as "20 × 2": sessions first, minutes second. */
  const cardioLabel = Number.isFinite(cardio.sessions_per_week) && Number.isFinite(cardio.minutes_per_session)
    ? L(lang,
      `\u2066${formatInt(cardio.sessions_per_week)}\u2069 ${countUnit(lang, cardio.sessions_per_week, 'sessions')} × \u2066${formatInt(cardio.minutes_per_session)}\u2069 ${countUnit(lang, cardio.minutes_per_session, 'minutes')}`,
      `${cardio.sessions_per_week} × ${cardio.minutes_per_session} min`)
    : '—';
  const cardioNote = String(cardio.range_ar ?? '') || (Number.isFinite(cardio.separation_hours)
    ? L(lang, `وبفاصل ${formatInt(cardio.separation_hours)} ${countUnit(lang, cardio.separation_hours, 'hours')} عن تمرين الحديد`, `${formatInt(cardio.separation_hours)} h away from lifting`)
    : L(lang, 'مدة التمرين الهوائي مش محددة، خليها على حسب وقتك.', 'the reference sets no cardio length'));
  const goalRule = String(goalPlan.rule_ar ?? '') || L(lang, '—', '—');

  /* Numbers the engine computed that no screen showed: uncovered muscles, muscles with no exercise
     for the user's equipment, the shortfall against the target, and how much of the reference volume
     the session time allows. Empty means the line (and the whole panel) is not drawn at all. */
  const gapEntries = Object.entries((plan.gaps ?? {}) as Record<string, number>)
    .filter(([, n]) => Number.isFinite(n) && n > 0)
    .sort((a, b) => b[1] - a[1]);
  const budget = (plan.volume_budget ?? {}) as { achievable?: number; evidence_target_total?: number; scale?: number };
  const budgetShort = Number.isFinite(budget.scale) && Number(budget.scale) < 1
    && Number.isFinite(budget.achievable) && Number.isFinite(budget.evidence_target_total);
  const showNumbers = gapEntries.length > 0 || budgetShort;
  /* The review reads the same log the panels write to. lastReviewDate is not stored yet, so an
     empty log set is reviewed as due — the cadence itself comes from the dataset. */
  const review = React.useMemo(
    () => reviewPlan({ plan, logs, rules: planRules }),
    [plan, logs],
  );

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
        'مفيش تمارين معروفة إنها بتتعارض مع الإصابة اللي اخترتها، فمفيش حاجة اتشالت من الخطة. الخطة مش بديل عن رأي مختص.',
        'We have no exercises recorded as conflicting with the injury you picked, so nothing was left out. A plan is not a substitute for a specialist.');

  return (
    <ScrollView
      testID="plan-generated"
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: tabBarInset, gap: 24 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 40 }}>
        {onBack ? <IconButton label={L(lang, 'رجوع', 'Back')} icon={<BackGlyph size={16} />} onPress={onBack} /> : null}
        <Text style={{ fontFamily: t.fonts.display, fontSize: t.type.title, color: t.color.text, writingDirection: lang }}>
          {L(lang, 'خطتك', 'Your plan')}
        </Text>
      </View>

      {/* The plan against the profile as it is now: a banner, never a silent rebuild. */}
      <PlanStaleBanner plan={plan} onNew={onNew} />

      {/* rules.tracking.review_cadence_days.training = 14: ask before changing the plan, never silently. */}
      {showReview && review.due && logs.reviews?.dismissed !== review.fingerprint ? <ReviewFlow review={review} /> : null}

      <GlassPanel padding="xl" style={{ gap: 10 }}>
        <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.body, color: t.color.text, writingDirection: lang }}>
          {SPLIT_AR[plan.split] ?? plan.split}
        </Text>
        {/* The four figures of the plan, as the home screen sets a figure: the name
            above in small grey, the number under it, the unit beside it. They were
            four chips, which read as filters rather than as the plan's numbers. */}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', columnGap: 20, rowGap: 18 }}>
          {[
            { label: L(lang, 'أيام التمرين', 'Training days'), value: formatInt(plan.days.length), unit: countUnit(lang, plan.days.length, 'days') },
            { label: L(lang, 'مجموعات في الأسبوع', 'Sets a week'), value: formatInt(totalSets), unit: countUnit(lang, totalSets, 'sets') },
            { label: L(lang, 'سعرات اليوم', 'Calories a day'), value: formatInt(nutrition.kcal), unit: countUnit(lang, nutrition.kcal, 'kcal') },
            { label: L(lang, 'بروتين اليوم', 'Protein a day'), value: formatInt(nutrition.protein_g), unit: L(lang, 'جم', 'g') },
          ].map((f) => (
            <View key={f.label} style={{ width: '44%', gap: 2 }}>
              <Text numberOfLines={1} style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim, letterSpacing: 0.2 }}>
                {f.label}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
                <Num size={t.type.title} style={{ fontWeight: '700' }}>{f.value}</Num>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted }}>{f.unit}</Text>
              </View>
            </View>
          ))}
        </View>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim, lineHeight: 21, writingDirection: lang }}>
          {L(lang,
            'الخطة دي اتعملت حسب إجاباتك عن خبرتك والأدوات والهدف ووقت التمرين. أي تغيير في إجاباتك هيغيّر الخطة.',
            'This plan is built from your own answers: experience, equipment, goal and session length. Change an answer and the plan changes with it.')}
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
              {formatInt(day.est_minutes)} {countUnit(lang, day.est_minutes, 'minutes')}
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
                  {x.sets} × {x.mode === 'time' ? x.reps : `${x.reps}`} · {rirLabel(lang, x.rir)} · {restLabel(x.rest_sec, lang)}
                </Text>
              </View>
            </View>
          ))}
        </GlassPanel>
      ))}

      {/* What the engine computed about the programme itself: how long it runs, when it deloads,
          what cardio it asks for, and why the goal changed the training. Every line reads the plan
          object; a value the engine did not produce shows "—" rather than a zero. */}
      <GlassPanel testID="plan-programme" padding="xl" style={{ gap: 6 }}>
        <SectionLabel>{L(lang, 'البرنامج', 'The programme')}</SectionLabel>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim }}>{L(lang, 'المدة', 'Length')}</Text>
          <View style={{ flex: 1 }} />
          <Text style={{ fontFamily: t.fonts.numerals, fontSize: t.type.caption, color: t.color.text }}>{formatInt(programmeLength)}</Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{L(lang, 'أسبوع', 'weeks')}</Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim }}>{L(lang, 'أسابيع أخف', 'Deload weeks')}</Text>
          <View style={{ flex: 1 }} />
          <View style={{ flexDirection: 'row', gap: 6 }}>
            {deloadWeeks.length ? deloadWeeks.map((w) => (
              <Text key={w} style={{ fontFamily: t.fonts.numerals, fontSize: t.type.caption, color: t.color.text, writingDirection: lang }}>
                {L(lang, `أسبوع ${formatInt(w)}`, `week ${formatInt(w)}`)}
              </Text>
            )) : (
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim, writingDirection: lang }}>
                {L(lang, 'مفيش أسبوع أخف مجدول', 'none scheduled')}
              </Text>
            )}
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim }}>{L(lang, 'التمرين الهوائي', 'Cardio')}</Text>
          <View style={{ flex: 1 }} />
          <Text style={{ fontFamily: t.fonts.numerals, fontSize: t.type.caption, color: t.color.text, writingDirection: lang }}>{cardioLabel}</Text>
        </View>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim, lineHeight: 18, writingDirection: lang }}>
          {cardioNote}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim }}>{L(lang, 'غيّر هدفك', 'Your goal changed')}</Text>
          <View style={{ flex: 1 }} />
        </View>
        <Text testID="plan-goal-rule" style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted, lineHeight: 20, writingDirection: lang }}>
          {goalRule}
        </Text>
      </GlassPanel>

      <GlassPanel padding="xl" style={{ gap: 8 }}>
        <SectionLabel>{L(lang, 'إزاي تزود مستواك', 'How to progress')}</SectionLabel>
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


      {showNumbers ? (
        <GlassPanel testID="plan-numbers" padding="xl" style={{ gap: 6 }}>
          <SectionLabel>{L(lang, 'تفاصيل الخطة', 'Plan numbers')}</SectionLabel>
          {gapEntries.length ? (
            <>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim, writingDirection: lang }}>
                {L(lang, 'اللي فاضل عشان تحقق هدف الأسبوع', 'Still short of the weekly target')}
              </Text>
              {gapEntries.map(([m, n]) => (
                <View key={`gp-${m}`} style={{ flexDirection: 'row', gap: 6 }}>
                  <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.text, writingDirection: lang }}>
                    · {muscleArabic[m] ?? m}
                  </Text>
                  <Text style={{ fontFamily: t.fonts.numerals, fontSize: t.type.caption, color: t.color.textDim, writingDirection: lang }}>
                    {L(lang, `ناقص ${formatInt(n)} ${countUnit(lang, n, 'sets')}`, `${formatInt(n)} ${countUnit(lang, n, 'sets')} short`)}
                  </Text>
                </View>
              ))}
            </>
          ) : null}
          {budgetShort ? (
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim, writingDirection: lang, lineHeight: 20 }}>
              {L(lang,
                `وقت الجلسة يكفي لـ${formatInt(budget.achievable)} ${countUnit(lang, budget.achievable, 'sets')} في الأسبوع، والخطة بتطلب ${formatInt(budget.evidence_target_total)}. قلّل التمارين أو طوّل الجلسة لو عايز تقفل الفرق.`,
                `Session time allows ${formatInt(budget.achievable)} ${countUnit(lang, budget.achievable, 'sets')} a week; the plan asks for ${formatInt(budget.evidence_target_total)}.`)}
            </Text>
          ) : null}
        </GlassPanel>
      ) : null}

      {/* The engine's own diagnostics stay in the plan object (they are the audit trail) and are no
          longer printed here: «MRV ceiling», «volume budget» and pattern names are developer words. */}
      {plan.guidance.length ? (
        <GlassPanel padding="xl" style={{ gap: 6 }}>
          <SectionLabel>{L(lang, 'نصايح حسب أدواتك', 'Notes for your equipment')}</SectionLabel>
          {plan.guidance.map((g) => (
            <Text key={g} style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim, lineHeight: 22, writingDirection: lang }}>
              · {g}
            </Text>
          ))}
        </GlassPanel>
      ) : null}

      <GlassPanel padding="xl" style={{ gap: 6 }}>
        <SectionLabel>{L(lang, 'العضلات اللي بتتمرن كل أسبوع', 'Weekly sets per muscle')}</SectionLabel>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {Object.keys(plan.weekly_sets).map((m) => (
            <GlassChip key={m} label={`${muscleArabic[m] ?? m} ${formatInt(plan.weekly_sets[m])}`} />
          ))}
        </View>
      </GlassPanel>

      <PrimaryButton label={L(lang, 'غيّر إجابة وابني خطة جديدة', 'Change an answer and rebuild')} onPress={() => onNew?.()} fullWidth />
      <SecondaryButton label={L(lang, 'رجوع', 'Back')} onPress={() => onBack?.()} fullWidth />
    </ScrollView>
  );
}
