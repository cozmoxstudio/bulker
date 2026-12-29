import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useTokens } from '../src/theme/ThemeProvider';
import { GlassPanel, GlassChip, IconButton, BackGlyph, Num, ProgressBar, PrimaryButton } from '../src/index';
import { num, formatInt, countUnit } from '../src/i18n/format';
import { Image } from 'react-native';
import { todaySession, whyExercise } from './data';
import { MuscleGlyph } from './muscle-glyph';
import { exerciseArt } from './exercise-art';
import { exerciseGifs } from './exercise-gifs';
import { useSetsToday, setExerciseSets, usePlanChoice, useProfile } from './store';
import { exerciseName, exerciseMuscle } from './data';
import { useLang } from './lang';
import { t as tr, rirLabel } from '../src/i18n/strings';

/**
 * التمرين — today's session, set by set.
 *
 * The session is the chosen plan's own day one. Tapping a set writes the count to
 * the store, so the number survives leaving the screen and Home reads the same
 * one; before this it lived in component state and reset on unmount, which is how
 * Home ended up showing a count nobody had tapped.
 * The weights stay empty on purpose: a remembered weight that was never lifted is
 * worse than a blank, so the footer says so instead of showing a fake "last time".
 */

export function WorkoutScreen({ onBack }: { onBack?: () => void } = {}) {
  const t = useTokens();
  const lang = useLang();
  const session = todaySession;
  const planChoice = usePlanChoice();
  const [profile] = useProfile();
  const done = useSetsToday();

  const totalSets = session.exercises.reduce((s, e) => s + e.sets, 0);
  const doneSets = Object.values(done).reduce((a, b) => a + b, 0);

  const tapSet = (key: string, index: number, sets: number) => {
    const current = done[key] ?? 0;
    const next = current === index + 1 ? index : Math.max(current, index + 1);
    setExerciseSets(key, Math.min(next, sets));
  };

  /* No plan, no session: the screen says it instead of counting sets of a plan he
     never chose. */
  if (planChoice === null) {
    return (
      <ScrollView testID="workout-screen" style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 40, gap: 12 }}>
        <GlassPanel padding="lg" intensity={50}>
          <View style={{ gap: 8 }}>
            <Text style={{ fontFamily: t.fonts.bodyBold, fontSize: t.type.bodyLg, color: t.color.text }}>{tr(lang, 'workout.noPlan')}</Text>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>
              {tr(lang, 'workout.noPlanBody')}
            </Text>
            <PrimaryButton label={tr(lang, 'action.back')} onPress={() => onBack?.()} />
          </View>
        </GlassPanel>
      </ScrollView>
    );
  }

  return (
    <ScrollView
      testID="workout-screen"
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 40, gap: 12 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 40 }}>
        <IconButton testID="back" label={tr(lang, 'action.back')} size="sm" tone="ghost" icon={<BackGlyph size={14} color={t.color.textMuted} />} onPress={() => onBack?.()} />
        <View style={{ flex: 1, alignItems: 'center', gap: 1 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.bodyLg, color: t.color.text }}>{tr(lang, 'workout.title')}</Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{lang === 'ar' ? session.name : session.nameEn ?? session.name}</Text>
        </View>
        <View style={{ width: 32 }} />
      </View>

      <GlassPanel padding="lg" intensity={55}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
          <Num size={t.type.title}>{formatInt(doneSets)}</Num>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>{tr(lang, 'workout.ofSets', { n: formatInt(totalSets), unit: countUnit(lang, totalSets, 'sets') })}</Text>
          {/* the counter read backwards in RTL: number first in reading order, then
              the unit, as one isolated run */}
          <View style={{ flex: 1 }} />
          <GlassChip label={tr(lang, 'workout.nExercises', { n: formatInt(session.exercises.length), unit: countUnit(lang, session.exercises.length, 'exercises') })} />
        </View>
        <View style={{ marginTop: 10 }}>
          <ProgressBar percent={(doneSets / totalSets) * 100} />
        </View>
      </GlassPanel>

      {session.exercises.map((ex, i) => {
        const key = `${ex.mediaId}-${i}`;
        const doneHere = done[key] ?? 0;
        return (
          <GlassPanel key={key} padding="lg" intensity={45}>
            <View style={{ gap: 8 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                {/* the real picture for this exercise, from the credited set */}
                {exerciseGifs[ex.mediaId] || exerciseArt[ex.mediaId] ? (
                  <Image source={exerciseGifs[ex.mediaId] ?? exerciseArt[ex.mediaId]} style={{ width: 52, height: 52, borderRadius: t.radius.sm }} resizeMode="cover" />
                ) : (
                  <MuscleGlyph target={ex.target} size={52} />
                )}
                <Text style={{ fontFamily: t.fonts.bodyMedium, fontSize: t.type.caption, color: t.color.text, flex: 1 }}>{exerciseName(ex, lang)}</Text>
                <Text style={{ fontFamily: t.fonts.numerals, fontSize: t.type.caption, color: t.color.textMuted }}>{`${formatInt(ex.sets)} × ${ex.reps}`}</Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>{exerciseMuscle(ex, lang)}</Text>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>{rirLabel(lang, ex.rir)}</Text>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>{tr(lang, 'workout.restSec', { n: formatInt(ex.restS) })}</Text>
              </View>
              {/* why this exercise is here, from its place in the day and his own numbers */}
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textMuted, lineHeight: t.type.microSm * t.leading.normal }}>
                {whyExercise(ex, i, session, profile)}
              </Text>
              <View style={{ flexDirection: 'row', gap: 6, marginTop: 2 }}>
                {Array.from({ length: ex.sets }).map((_, s) => {
                  const on = s < doneHere;
                  return (
                    <Pressable
                      key={s}
                      testID={`set-${key}-${s}`}
                      onPress={() => tapSet(key, s, ex.sets)}
                      style={{
                        flex: 1,
                        height: 34,
                        borderRadius: t.radius.sm,
                        borderWidth: 1,
                        borderColor: on ? t.color.accentLine : 'rgba(244, 245, 246, 0.22)',
                        // a resting set still has to read as a button: a faint fill and a
                        // visible edge, quieter than the accent but not empty
                        backgroundColor: on ? t.color.accentSoft : 'rgba(244, 245, 246, 0.05)',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Text style={{ fontFamily: t.fonts.numerals, fontSize: t.type.micro, color: on ? t.color.accent : t.color.textMuted }}>
                        {formatInt(s + 1)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </GlassPanel>
        );
      })}

      <GlassPanel padding="lg" intensity={40}>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim, lineHeight: t.type.microSm * t.leading.normal }}>
          {tr(lang, 'workout.noWeightsNote')}
        </Text>
      </GlassPanel>

      <PrimaryButton label={doneSets === totalSets ? tr(lang, 'workout.finish') : tr(lang, 'workout.continue')} onPress={() => onBack?.()} />
    </ScrollView>
  );
}
