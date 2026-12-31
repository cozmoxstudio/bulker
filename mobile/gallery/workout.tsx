import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useTokens } from '../lib/theme/ThemeProvider';
import { GlassPanel, GlassChip, IconButton, BackGlyph, Num, ProgressBar, PrimaryButton, SecondaryButton } from '../lib/index';
import { num, formatInt, countUnit } from '../lib/i18n/format';
import { Image } from 'react-native';
import { documentSessionFor, whyExercise } from './data';
import { MuscleGlyph } from './muscle-glyph';
import { exerciseArt } from './exercise-art';
import { exerciseGifs } from './exercise-gifs';
import { useSetsToday, setExerciseSets, usePlanChoice, useProfile } from './store';
import { exerciseName, exerciseMuscle } from './data';
import { useLang } from './lang';
import { t as tr, rirLabel } from '../lib/i18n/strings';

/**
 * التمرين — today's session, one exercise at a time.
 *
 * The screen used to stack every exercise of the day as a card of its own with a
 * row of numbered set chips. Mohamed asked for it the way he trains it: the
 * exercise's picture, its name under it, and three buttons under that — السابق,
 * زود مجموعة, التالي. So the day is now one card that the three buttons walk
 * through, and the numbered chips are gone: the middle button is the way a set
 * gets counted.
 *
 * The count is still the store's, keyed the same way, so Home and this screen
 * read one number; the plan's own sets are the ceiling, because a set the plan
 * does not contain is not a set he finished.
 *
 * The weights stay empty on purpose: a remembered weight that was never lifted is
 * worse than a blank, so the footer says so instead of showing a fake "last time".
 */

export function WorkoutScreen({ onBack }: { onBack?: () => void } = {}) {
  const t = useTokens();
  const lang = useLang();
  /*
   * The session of the day, from the week he answered - this screen read
   * `todaySession`, which was the first session of the document plan on every day
   * of the week.
   */
  const [profile] = useProfile();
  const session = documentSessionFor(profile.trainingDays);
  const planChoice = usePlanChoice();
  const done = useSetsToday();
  /* this page is pushed over the tabs, so the tab bar is not under it: the old
     reserve left a band of dead space below the finish button */
  /* which exercise of the day is on screen; the buttons below walk this */
  const [active, setActive] = React.useState(0);

  const totalSets = session.exercises.reduce((s, e) => s + e.sets, 0);
  const doneSets = Object.values(done).reduce((a, b) => a + b, 0);

  const count = session.exercises.length;
  /* a plan can change under the screen; clamp rather than read past the end */
  const at = Math.min(Math.max(active, 0), Math.max(0, count - 1));
  const ex = session.exercises[at];
  const key = ex ? `${ex.mediaId}-${at}` : '';
  const doneHere = done[key] ?? 0;

  /* one set at a time, and never past what the plan prescribes */
  const addSet = () => {
    if (!ex) return;
    setExerciseSets(key, Math.min(ex.sets, doneHere + 1));
  };
  const prev = () => setActive(Math.max(0, at - 1));
  const next = () => setActive(Math.min(count - 1, at + 1));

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

  const art = ex ? exerciseGifs[ex.mediaId] ?? exerciseArt[ex.mediaId] : undefined;
  const buttonStyle = { flex: 1, alignSelf: 'stretch' as const, paddingHorizontal: 6 };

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
          <GlassChip label={tr(lang, 'workout.nExercises', { n: formatInt(count), unit: countUnit(lang, count, 'exercises') })} />
        </View>
        <View style={{ marginTop: 10 }}>
          <ProgressBar percent={(doneSets / totalSets) * 100} />
        </View>
      </GlassPanel>

      {ex ? (
        <GlassPanel padding="lg" intensity={45}>
          <View style={{ gap: 10 }}>
            {/* 1. the exercise's own picture, the biggest thing on the screen */}
            {art ? (
              /* Portrait frame, whole body inside it. The picture itself is square
                 (360x360, the CC0 set's own frames) and the body runs to its left and
                 right edges — the barbell reaches one side, the feet the other — so
                 `cover` in a tall frame cut both ends off. `contain` keeps every limb
                 and puts the spare height into the studio's own near-black background,
                 which is the colour of the frame behind it: no bands, no crop. 4:5 is
                 the least tall ratio that still reads vertical, so the empty part is
                 as small as it can be. */
              <View
                testID="workout-ex-image"
                style={{ width: '100%', aspectRatio: 4 / 5, borderRadius: t.radius.sm, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}
              >
                {/* The spare height is the studio's own dark, not a flat black panel.
                    The picture is square (360x360) and the body reaches both of its
                    side edges - the barbell one side, the feet the other - so filling a
                    tall frame with `cover` cut limbs off. It is `contain`ed instead, and
                    the gap fades from the set's median top row (#0a0a0c) to its median
                    floor (#1b1c20), which it holds before the picture's own edge. */}
                <Svg style={StyleSheet.absoluteFill} width="100%" height="100%">
                  <Defs>
                    <LinearGradient id="ex-frame" x1="0" y1="0" x2="0" y2="1">
                      <Stop offset="0" stopColor="#0a0a0c" />
                      <Stop offset="0.8" stopColor="#1b1c20" />
                      <Stop offset="1" stopColor="#1b1c20" />
                    </LinearGradient>
                  </Defs>
                  <Rect x="0" y="0" width="100%" height="100%" fill="url(#ex-frame)" />
                </Svg>
                <Image source={art} style={{ width: '100%', height: '100%' }} resizeMode="contain" />
              </View>
            ) : (
              <View testID="workout-ex-image" style={{ width: '100%', aspectRatio: 4 / 5, borderRadius: t.radius.sm, alignItems: 'center', justifyContent: 'center', backgroundColor: '#08090b' }}>
                <MuscleGlyph target={ex.target} size={150} />
              </View>
            )}

            {/* 2. its name, directly under the picture */}
            <Text
              testID="workout-ex-name"
              style={{ fontFamily: t.fonts.bodyBold, fontSize: t.type.bodyLg, color: t.color.text, textAlign: 'center', writingDirection: lang === 'ar' ? 'rtl' : 'ltr' }}
            >
              {exerciseName(ex, lang)}
            </Text>

            {/* 3. three buttons, in the order he asked for: السابق, زود مجموعة, التالي */}
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 2 }}>
              <SecondaryButton
                testID="workout-prev"
                label={tr(lang, 'action.prev')}
                size="sm"
                onPress={prev}
                disabled={at === 0}
                style={buttonStyle}
              />
              <PrimaryButton
                testID="workout-add-set"
                label={tr(lang, 'workout.addSet')}
                size="sm"
                onPress={addSet}
                disabled={doneHere >= ex.sets}
                style={buttonStyle}
              />
              <SecondaryButton
                testID="workout-next"
                label={tr(lang, 'action.next')}
                size="sm"
                onPress={next}
                disabled={at === count - 1}
                style={buttonStyle}
              />
            </View>

            {/* what the set he just added is worth, and where he is in the day */}
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, flexWrap: 'wrap' }}>
              <Text testID="workout-count" style={{ fontFamily: t.fonts.bodyMedium, fontSize: t.type.caption, color: doneHere >= ex.sets ? t.color.accent : t.color.text }}>
                {`${formatInt(doneHere)} ${tr(lang, 'workout.ofSets', { n: formatInt(ex.sets), unit: countUnit(lang, ex.sets, 'sets') })}`}
              </Text>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>{`${formatInt(ex.sets)} × ${ex.reps}`}</Text>
            </View>

            <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>{tr(lang, 'workout.exerciseOf', { n: formatInt(at + 1), m: formatInt(count) })}</Text>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>{exerciseMuscle(ex, lang)}</Text>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>{rirLabel(lang, ex.rir)}</Text>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>{tr(lang, 'workout.restSec', { n: formatInt(ex.restS) })}</Text>
            </View>

            {/* why this exercise is here, from its place in the day and his own numbers */}
            <Text testID="workout-why" style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textMuted, lineHeight: t.type.microSm * t.leading.normal }}>
              {whyExercise(ex, at, session, profile, lang)}
            </Text>
          </View>
        </GlassPanel>
      ) : null}

      <GlassPanel padding="lg" intensity={40}>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim, lineHeight: t.type.microSm * t.leading.normal }}>
          {tr(lang, 'workout.noWeightsNote')}
        </Text>
      </GlassPanel>

      <PrimaryButton label={doneSets === totalSets ? tr(lang, 'workout.finish') : tr(lang, 'workout.continue')} onPress={() => onBack?.()} />
    </ScrollView>
  );
}
