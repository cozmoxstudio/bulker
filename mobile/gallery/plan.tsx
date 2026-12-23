import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useTokens } from '../lib/theme/ThemeProvider';
import { GlassPanel, GlassChip, IconButton, BackGlyph, Num, InfoRow, ProgressBar, ChevronGlyph } from '../lib/index';
import { num, formatInt } from '../lib/i18n/format';
import { plan, planDays, planFor } from './data';
import { usePlanChoice, choosePlan, useProfile } from './store';
import { PlanPicker } from './plan-pick';

/**
 * الخطة — the programme itself, session by session.
 *
 * Everything on this screen is the source document's own: the split, the days,
 * the exercise order, sets, rep ranges, RIR and rest. The weight column is
 * deliberately empty — the document sets no absolute load, and week one is a
 * calibration week, so inventing a number here would be a lie the app then
 * repeats on every set.
 */

const fmtRest = (s: number) => (s >= 120 ? `${num((s / 60).toFixed(s % 60 === 0 ? 0 : 1))} د` : `${formatInt(s)} ث`);

export function PlanScreen({ onBack }: { onBack?: () => void } = {}) {
  const t = useTokens();
  const planChoice = usePlanChoice();
  const [profile] = useProfile();
  const decision = planFor(profile);
  /* The lines below explain the recommendation. When he is on a different split,
     they would read as a justification for a plan he is not on, so the panel says
     what he chose and what was suggested instead. */
  const planArabic = { upperLower: 'علوي / سفلي', fullBody: 'جسم كامل', ppl: 'دفع / سحب / أرجل' } as const;
  const onRecommended = planChoice === decision.id;
  const [open, setOpen] = React.useState<number>(planDays[0].session);

  /* Before a plan is chosen this tab is the picker, not a plan: the programme
     below is the one the guide recommends, and showing it as his before he picks
     it is the app deciding for him. */
  if (planChoice === null) {
    return <PlanPicker onBack={onBack} onChoose={(id) => choosePlan(id)} />;
  }

  const totalSets = planDays.reduce((sum, d) => sum + d.setsTotal, 0);

  return (
    <ScrollView
      testID="plan-screen"
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 40, gap: 12 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 40 }}>
        <IconButton testID="back" label="رجوع" size="sm" tone="ghost" icon={<BackGlyph size={14} color={t.color.textMuted} />} onPress={() => onBack?.()} />
        <View style={{ flex: 1, alignItems: 'center', gap: 1 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.bodyLg, color: t.color.text }}>الخطة</Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{`${plan.name} · ${plan.level}`}</Text>
        </View>
        <View style={{ width: 32 }} />
      </View>

      {/* why this plan, in his own numbers — every line cites one of them */}
      <GlassPanel testID="plan-because" padding="lg" intensity={45}>
        <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.caption, color: t.color.text, marginBottom: 8 }}>
          {onRecommended ? 'الخطة دي مبنية على' : 'انت اخترت خطة غير المقترحة'}
        </Text>
        <View style={{ gap: 6 }}>
          {!onRecommended ? (
            <View style={{ flexDirection: 'row', gap: 6, alignItems: 'flex-start' }}>
              <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: t.color.accent, marginTop: 7 }} />
              <Text style={{ flex: 1, fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted, lineHeight: t.type.micro * t.leading.normal }}>
                {`شغّال على «${planArabic[planChoice]}» — والمقترح على أرقامك كان «${decision.arabic}»:`}
              </Text>
            </View>
          ) : null}
          {decision.because.map((line) => (
            <View key={line} style={{ flexDirection: 'row', gap: 6, alignItems: 'flex-start' }}>
              <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: t.color.accent, marginTop: 7 }} />
              <Text style={{ flex: 1, fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted, lineHeight: t.type.micro * t.leading.normal }}>{line}</Text>
            </View>
          ))}
        </View>
      </GlassPanel>

      <GlassPanel padding="lg" intensity={55}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
          <Num size={t.type.title}>{formatInt(plan.daysPerWeek)}</Num>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>أيام في الأسبوع</Text>
          <View style={{ flex: 1 }} />
          <GlassChip label={`${formatInt(plan.weeks)} أسبوع`} />
        </View>
        <View style={{ marginTop: 10, gap: 6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{`${formatInt(totalSets)} مجموعة في الدورة`}</Text>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{`ديلود كل ${formatInt(plan.deloadEveryWeeks)} أسابيع`}</Text>
          </View>
          <ProgressBar percent={100} />
        </View>
      </GlassPanel>

      {planDays.map((day) => {
        const expanded = open === day.session;
        return (
          <GlassPanel key={day.session} padding="lg" intensity={expanded ? 55 : 40}>
            <View
              testID={`plan-day-${day.session}`}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}
              onStartShouldSetResponder={() => true}
              onResponderRelease={() => setOpen(expanded ? -1 : day.session)}
            >
              <View style={{ gap: 2 }}>
                <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.body, color: t.color.text }}>{day.name}</Text>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
                  {`اليوم ${formatInt(day.programDay)} · ${formatInt(day.exercises.length)} تمرين · ${formatInt(day.setsTotal)} مجموعة`}
                </Text>
              </View>
              <View style={{ flex: 1 }} />
              {/* a chevron, not a "−": the dash read as part of the counter beside it */}
              <View style={{ transform: [{ rotate: expanded ? '90deg' : '0deg' }] }}>
                <ChevronGlyph size={14} dir="end" color={t.color.textMuted} />
              </View>
            </View>

            {expanded ? (
              <View style={{ marginTop: 12, gap: 10 }}>
                {day.exercises.map((ex, i) => (
                  <View key={ex.mediaId + i} style={{ gap: 4, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: 'rgba(244,245,246,0.07)', paddingTop: i === 0 ? 0 : 10 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                      <Text style={{ fontFamily: t.fonts.bodyMedium, fontSize: t.type.caption, color: t.color.text, flex: 1 }}>{ex.name}</Text>
                      <Text style={{ fontFamily: t.fonts.numerals, fontSize: t.type.caption, color: t.color.textMuted }}>{`${formatInt(ex.sets)} × ${ex.reps}`}</Text>
                    </View>
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>{ex.muscle}</Text>
                      <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>{`RIR ${ex.rir}`}</Text>
                      <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>{`راحة ${fmtRest(ex.restS)}`}</Text>
                    </View>
                  </View>
                ))}
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim, marginTop: 4, lineHeight: t.type.microSm * t.leading.normal }}>
                  الوزن مش محدد في الخطة عن قصد: الأسبوع الأول معايرة، والوزن بيتسجل من اللي بترفعه فعلًا.
                </Text>
              </View>
            ) : null}
          </GlassPanel>
        );
      })}

      <GlassPanel padding="lg" intensity={40}>
        <InfoRow label="المصدر" value="نموذج علوي/سفلي 4 أيام" />
        <InfoRow label="مدة الالتزام" value={`${formatInt(plan.weeks)} أسبوع`} />
      </GlassPanel>
    </ScrollView>
  );
}
