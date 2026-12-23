import React, { useState } from 'react';
import { View, Text, Pressable, Image } from 'react-native';
import { useTokens } from '../src/theme/ThemeProvider';
import { num, formatInt, formatClock, repsIsolate, ltrRun } from '../src/i18n/format';
import {
  GlassPanel, SectionHeaderRow, IconButton, Stepper, TimerStepper, ChipToggle, PrimaryButton,
  CheckGlyph, CloseGlyph,
  Num,
} from '../src/index';
import { PlanExercise, progression, exerciseName, exerciseMuscle } from './data';
import { MuscleGlyph } from './muscle-glyph';
import { exerciseArt } from './exercise-art';
import { exerciseGifs } from './exercise-gifs';
import { useLang } from './lang';
import { t as tr } from '../src/i18n/strings';

/**
 * تمرين — the tracker for one exercise of the plan.
 *
 * The plan knows the target; this screen is where the target becomes the record.
 * Every set row carries the real weight, reps and RIR, the plan's reps and RIR
 * are the row's starting point and can be overwritten, and a tick marks a set as
 * done. It opens from any row of the plan, not only the current exercise, so the
 * numbers the app keeps come from the bar and not from the programme.
 *
 * The weight is the one value the source does not give: week one is a
 * calibration week, so the rows start empty and the weight is what he lifts.
 *
 * The picture beside the numbers is the exercise's own illustration from a CC0 set;
 * a geometric muscle-group mark stands in if an exercise has no image.
 */

type SetEntry = { weight: number; reps: number; rir: number; done: boolean };

const int = (v: number) => formatInt(v);

/** The plan's target for the set, which is also the row's starting value. */
function planReps(reps: string, setIndex: number): number {
  const parts = reps.split(/[-–—]/).map((v) => parseInt(v, 10)).filter((v) => Number.isFinite(v));
  if (!parts.length) return 0;
  return parts.length > 1 ? (setIndex === 0 ? parts[1] : parts[0]) : parts[0];
}

/** "1–2" -> 1: the start of the RIR range is the row's value. */
function planRir(rir: string): number {
  const first = parseInt(String(rir).split(/[-–—]/)[0], 10);
  return Number.isFinite(first) ? first : 0;
}

export function ExerciseTracker({
  exercise,
  index,
  onClose,
  recorded,
}: {
  exercise: PlanExercise;
  index?: number;
  onClose?: () => void;
  /** Sets already recorded for this exercise, by position — a log, not a plan. */
  recorded?: SetEntry[];
}) {
  const t = useTokens();
  const lang = useLang();
  const [entries, setEntries] = useState<SetEntry[]>(() =>
    Array.from({ length: exercise.sets }, (_, i) => ({
      weight: 0,
      reps: planReps(exercise.reps, i),
      rir: planRir(exercise.rir),
      done: false,
      ...(recorded?.[i] ?? {}),
    })),
  );
  const [selected, setSelected] = useState(() => {
    const firstOpen = entries.findIndex((e) => !e.done);
    return firstOpen === -1 ? entries.length - 1 : firstOpen;
  });

  const current = entries[selected];
  const done = entries.filter((e) => e.done);
  const volume = done.reduce((sum, e) => sum + e.weight * e.reps, 0);
  const avgRir = done.length ? num((done.reduce((sum, e) => sum + e.rir, 0) / done.length).toFixed(1)) : '—';

  const setEntry = (patch: Partial<SetEntry>) =>
    setEntries((list) => list.map((e, i) => (i === selected ? { ...e, ...patch } : e)));
  const tick = () => {
    setEntries((list) => {
      const next = list.map((e, i) => (i === selected ? { ...e, done: !e.done } : e));
      const open = next.findIndex((e) => !e.done);
      setSelected(open === -1 ? selected : open);
      return next;
    });
  };

  return (
    <View style={{ flex: 1, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 14, justifyContent: 'space-between' }}>
      {/* header: the exercise this tracker belongs to */}
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 40 }}>
        <IconButton testID="tracker-close" label={tr(lang, 'ex.close')} size="sm" tone="ghost" icon={<CloseGlyph size={13} color={t.color.textMuted} />} onPress={() => onClose?.()} />
        <View style={{ flex: 1, alignItems: 'center', gap: 1 }}>
          <Text numberOfLines={2} style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.bodyLg, color: t.color.text }}>{exerciseName(exercise, lang)}</Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
            {`${exerciseMuscle(exercise, lang)} · `}
            <Num size={11} color={t.color.textDim}>{int(exercise.sets)}</Num>
            {` ${tr(lang, 'ex.sets')} · ${tr(lang, 'ex.rest')} `}
            <Num size={11} color={t.color.textDim}>{formatClock(exercise.restS)}</Num>
          </Text>
        </View>
        <View style={{ width: 32 }} />
      </View>

      {/* the exercise's picture, and the plan's target for it */}
      <GlassPanel padding="lg" intensity={55} style={{ marginTop: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ gap: 4 }}>
            {exerciseGifs[exercise.mediaId] || exerciseArt[exercise.mediaId] ? (
              <Image
                testID="exercise-art"
                source={exerciseGifs[exercise.mediaId] ?? exerciseArt[exercise.mediaId]}
                style={{ width: 132, height: 132, borderRadius: t.radius.md, backgroundColor: '#2B3035' }}
                resizeMode="cover"
              />
            ) : (
              <MuscleGlyph target={exercise.target} size={132} />
            )}
            {/* the pictures are AI-generated and unchecked by a coach: the note sits
                with the picture, not only in the repo's attribution file */}
            <Text style={{ width: 132, fontFamily: t.fonts.body, fontSize: 10, lineHeight: 13, color: t.color.textDim, textAlign: 'center' }}>
              {tr(lang, 'ex.illustrationNote')}
            </Text>
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim }}>
              <Num size={19}>{`${int(exercise.sets)} × ${repsIsolate(exercise.reps)}`}</Num>
              {` ${tr(lang, 'ex.reps')}`}
            </Text>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
              {'RIR '}
              <Num size={11} color={t.color.textMuted}>{ltrRun(exercise.rir)}</Num>
              {` · ${tr(lang, 'ex.rest')} `}
              <Num size={11} color={t.color.textMuted}>{formatClock(exercise.restS)}</Num>
            </Text>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted }}>
              {exercise.weight === null ? (lang === 'ar' ? progression.weekOne : progression.weekOneEn) : `${int(exercise.weight)} ${tr(lang, 'unit.kg')}`}
            </Text>
          </View>
        </View>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim, marginTop: 8 }}>
          {`${exercise.target} · ${exercise.equipment}`}
        </Text>
      </GlassPanel>

      {/* the sets, as recorded */}
      <View style={{ marginTop: 12 }}>
        <SectionHeaderRow
          title={tr(lang, 'ex.sets')}
          action={`${int(done.length)} ${tr(lang, 'unit.of')} ${int(entries.length)}`}
          subtitle={tr(lang, 'ex.setsSubtitle')}
        />
        <View style={{ gap: 5 }}>
          {entries.map((e, i) => {
            const isSel = i === selected;
            return (
              <Pressable
                key={i}
                testID={`set-${i + 1}`}
                onPress={() => setSelected(i)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  paddingVertical: 13,
                  paddingHorizontal: 10,
                  borderRadius: t.radius.md,
                  backgroundColor: isSel ? t.color.accentSoft : t.color.surfaceGlass,
                  borderWidth: 1,
                  borderColor: isSel ? t.color.accentLine : t.color.lineSoft,
                }}
              >
                <View
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: 9,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 1,
                    borderColor: isSel ? t.color.accent : t.color.lineStrong,
                  }}
                >
                  <Num size={9} color={isSel ? t.color.accent : t.color.textDim}>{i + 1}</Num>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 3, width: 64 }}>
                  {e.weight > 0 ? (
                    <>
                      <Num size={15} color={e.done ? t.color.text : t.color.textMuted}>{dec(e.weight)}</Num>
                      <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>{tr(lang, 'unit.kg')}</Text>
                    </>
                  ) : (
                    <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{tr(lang, 'ex.calibration')}</Text>
                  )}
                </View>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>×</Text>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 3, width: 60 }}>
                  <Num size={15} color={e.done ? t.color.text : t.color.textMuted}>{int(e.reps)}</Num>
                  <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>{tr(lang, 'ex.reps')}</Text>
                </View>
                <View style={{ flex: 1 }} />
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>
                  {'RIR '}
                  <Num size={10} color={t.color.textMuted}>{int(e.rir)}</Num>
                </Text>
                <View
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 11,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: e.done ? t.color.accent : 'transparent',
                    borderWidth: e.done ? 0 : 1.5,
                    borderColor: isSel ? t.color.accent : t.color.lineStrong,
                  }}
                >
                  {e.done ? <CheckGlyph size={10} color={t.color.textInverse} /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* what the recorded sets add up to */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          marginTop: 14,
          paddingVertical: 10,
          borderTopWidth: 1,
          borderTopColor: t.color.lineSoft,
        }}
      >
        {[
          { label: tr(lang, 'ex.logged'), value: `${int(done.length)} ${tr(lang, 'unit.of')} ${int(entries.length)}` },
          { label: tr(lang, 'ex.volume'), value: `${int(volume)} ${tr(lang, 'unit.kg')}` },
          { label: tr(lang, 'ex.avgRir'), value: avgRir },
        ].map((s, i) => (
          <View key={s.label} style={{ flex: 1, gap: 2, alignItems: i === 0 ? 'flex-start' : i === 2 ? 'flex-end' : 'center' }}>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{s.label}</Text>
            <Text style={{ fontFamily: t.fonts.numerals, fontSize: t.type.caption, color: t.color.text, fontVariant: ['tabular-nums'] }}>{s.value}</Text>
          </View>
        ))}
      </View>

      {/* edit the selected set: the plan's reps and RIR are the starting point */}
      <View style={{ marginTop: 14, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 4 }}>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted }}>
            {`${tr(lang, 'ex.setN', { n: '' }).replace(' {n}', '')} `}
            <Num size={11} color={t.color.textMuted}>{int(selected + 1)}</Num>
          </Text>
          <View style={{ flex: 1 }} />
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
            {`${tr(lang, 'ex.planned')} `}
            <Num size={11} color={t.color.textDim}>{repsIsolate(exercise.reps)}</Num>
            {` ${tr(lang, 'ex.reps')} · RIR `}
            <Num size={11} color={t.color.textDim}>{ltrRun(exercise.rir)}</Num>
          </Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Stepper
              value={current.weight}
              display={current.weight === 0 ? '—' : undefined}
              unit={tr(lang, 'unit.kg')}
              onDecrement={() => setEntry({ weight: Math.max(0, current.weight - 2.5) })}
              onIncrement={() => setEntry({ weight: current.weight + 2.5 })}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Stepper
              value={current.reps}
              unit={tr(lang, 'unit.reps')}
              onDecrement={() => setEntry({ reps: Math.max(1, current.reps - 1) })}
              onIncrement={() => setEntry({ reps: current.reps + 1 })}
            />
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 }}>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>RIR</Text>
          {[1, 2, 3].map((r) => (
            <ChipToggle key={r} label={String(r)} selected={r === current.rir} onPress={() => setEntry({ rir: r })} />
          ))}
          <View style={{ flex: 1 }} />
          <View style={{ width: 150 }}>
            <TimerStepper seconds={exercise.restS} label={tr(lang, 'ex.rest')} />
          </View>
        </View>
      </View>

      <PrimaryButton label={current.done ? tr(lang, 'ex.undoSet') : tr(lang, 'ex.logSet')} onPress={tick} />
    </View>
  );
}

/** 40 -> "40", 42.5 -> "42.5": a weight never shows a decimal it does not have. */
const dec = (v: number, d = 1) => (Number.isInteger(v) ? num(String(v)) : num(v.toFixed(d)));

