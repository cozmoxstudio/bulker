import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useTokens } from '../lib/theme/ThemeProvider';
import { useTabBarInset } from '../lib/theme/insets';
import { GlassPanel, GlassChip, IconButton, BackGlyph, Num, InfoRow, ProgressBar, ChevronGlyph, PrimaryButton } from '../lib/index';
import { num, formatInt, countUnit } from '../lib/i18n/format';
import { plan, planDays, planFor, exerciseName, exerciseMuscle, type PlanExercise } from './data';
import { usePlanChoice, choosePlan, useProfile } from './store';
import { useLang } from './lang';
import { t as tr, rirLabel } from '../lib/i18n/strings';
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

/*
 * Rest, in seconds, on every screen.
 *
 * This used to switch to minutes above two minutes («2.5 د») while the exercise
 * screen ran a mm:ss clock and short rests said «61 ث». One number, three shapes.
 * A rest is counted in seconds on a phone, so the plan says «150 ث» too.
 */
const fmtRest = (s: number, lang: 'ar' | 'en') => tr(lang, 'plan.restSec', { n: formatInt(s) });

export function PlanScreen({ onBack, onOpenExercise, onBuild }: { onBack?: () => void; onOpenExercise?: (ex: PlanExercise) => void; onBuild?: () => void } = {}) {
  const t = useTokens();
  const planChoice = usePlanChoice();
  const lang = useLang();
  const tabBarInset = useTabBarInset();
  const [profile] = useProfile();
  const decision = planFor(profile, lang);
  /* The lines below explain the recommendation. When he is on a different split,
     they would read as a justification for a plan he is not on, so the panel says
     what he chose and what was suggested instead. */
  const planArabic = {
    upperLower: tr(lang, 'plan.name.upperLower'),
    fullBody: tr(lang, 'plan.name.fullBody'),
    ppl: tr(lang, 'plan.name.ppl'),
  } as const;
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
      contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: tabBarInset + 16, gap: 12 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 40 }}>
        <IconButton testID="back" label={tr(lang, 'action.back')} size="sm" tone="ghost" icon={<BackGlyph size={14} color={t.color.textMuted} />} onPress={() => onBack?.()} />
        <View style={{ flex: 1, alignItems: 'center', gap: 1 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.bodyLg, color: t.color.text }}>{tr(lang, 'plan.title')}</Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{`${planArabic[planChoice]} · ${tr(lang, 'pick.level.mid')}`}</Text>
        </View>
        <View style={{ width: 32 }} />
      </View>

      {/* The engine is wired in this build: the plan below is the programme
          document's, and this is the way to the one built from his own answers. */}
      {onBuild ? (
        <PrimaryButton testID="open-builder" label={tr(lang, 'plan.buildOwn')} onPress={onBuild} fullWidth />
      ) : null}

      {/* why this plan, in his own numbers — every line cites one of them */}
      <GlassPanel testID="plan-because" padding="lg" intensity={45}>
        <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.caption, color: t.color.text, marginBottom: 8 }}>
          {onRecommended ? tr(lang, 'plan.builtOn') : tr(lang, 'plan.otherChosen')}
        </Text>
        <View style={{ gap: 6 }}>
          {!onRecommended ? (
            <View style={{ flexDirection: 'row', gap: 6, alignItems: 'flex-start' }}>
              <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: t.color.accent, marginTop: 7 }} />
              <Text style={{ flex: 1, fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted, lineHeight: t.type.micro * t.leading.normal }}>
                {tr(lang, 'plan.otherChosenLine', { chosen: planArabic[planChoice], suggested: decision.arabic })}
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
        {/* the big number used to sit flush against the card's edge: an inset of
            its own keeps it off the padding line in both directions */}
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6, paddingHorizontal: t.space.xs }}>
          <Num size={t.type.title}>{formatInt(plan.daysPerWeek)}</Num>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>{tr(lang, 'plan.daysPerWeek')}</Text>
          <View style={{ flex: 1 }} />
          <GlassChip label={tr(lang, 'plan.weeks', { n: formatInt(plan.weeks), unit: countUnit(lang, plan.weeks, 'weeks') })} />
        </View>
        <View style={{ marginTop: 10, gap: 6 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{tr(lang, 'plan.setsInCycle', { n: formatInt(totalSets), unit: countUnit(lang, totalSets, 'sets') })}</Text>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{tr(lang, 'plan.deload', { n: formatInt(plan.deloadEveryWeeks), unit: countUnit(lang, plan.deloadEveryWeeks, 'weeks') })}</Text>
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
                <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.body, color: t.color.text }}>{lang === 'ar' ? day.name : day.nameEn ?? day.name}</Text>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
                  {tr(lang, 'plan.dayLine', { day: formatInt(day.programDay), ex: formatInt(day.exercises.length), sets: formatInt(day.setsTotal), exUnit: countUnit(lang, day.exercises.length, 'exercises'), setUnit: countUnit(lang, day.setsTotal, 'sets') })}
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
                  /* the row is the way into the tracker: tapping it opens the sets */
                  <Pressable
                    key={ex.mediaId + i}
                    testID={`plan-ex-${i}`}
                    accessibilityRole="button"
                    onPress={() => onOpenExercise?.(ex)}
                    style={{ gap: 4, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: 'rgba(244,245,246,0.07)', paddingTop: i === 0 ? 0 : 10, minHeight: 44, justifyContent: 'center' }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                      <Text style={{ fontFamily: t.fonts.bodyMedium, fontSize: t.type.caption, color: t.color.text, flex: 1 }}>{exerciseName(ex, lang)}</Text>
                      <Text style={{ fontFamily: t.fonts.numerals, fontSize: t.type.caption, color: t.color.textMuted }}>{`${formatInt(ex.sets)} × ${ex.reps}`}</Text>
                    </View>
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>{exerciseMuscle(ex, lang)}</Text>
                      <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>{rirLabel(lang, ex.rir)}</Text>
                      <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>{tr(lang, 'plan.rest', { t: fmtRest(ex.restS, lang) })}</Text>
                    </View>
                  </Pressable>
                ))}
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim, marginTop: 4, lineHeight: t.type.microSm * t.leading.normal }}>
                  {tr(lang, 'plan.noLoadNote')}
                </Text>
              </View>
            ) : null}
          </GlassPanel>
        );
      })}

      <GlassPanel padding="lg" intensity={40}>
        <InfoRow label={tr(lang, 'plan.source')} value={tr(lang, 'plan.sourceValue')} />
        <InfoRow label={tr(lang, 'plan.commitment')} value={tr(lang, 'plan.weeks', { n: formatInt(plan.weeks), unit: countUnit(lang, plan.weeks, 'weeks') })} />
      </GlassPanel>
    </ScrollView>
  );
}
