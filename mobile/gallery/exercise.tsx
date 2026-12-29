import React, { useEffect, useState } from 'react';
import { View, Text, Pressable, Image, ScrollView, Vibration } from 'react-native';
import { useTokens } from '../lib/theme/ThemeProvider';
import { num, formatInt, formatClock, repsIsolate } from '../lib/i18n/format';
import {
  GlassPanel, SectionHeaderRow, IconButton, Stepper, TimerStepper, ChipToggle, PrimaryButton,
  CheckGlyph, CloseGlyph,
  Num,
} from '../lib/index';
import { PlanExercise, progression, exerciseName, exerciseMuscle } from './data';
import { MuscleGlyph } from './muscle-glyph';
import { exerciseArt } from './exercise-art';
import { exerciseGifs } from './exercise-gifs';
import { lastSet, saveLastSet } from './exercise-log';
import { useLang } from './lang';
import { t as tr } from '../lib/i18n/strings';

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

/* weight is null until he enters it: 0kg is a weight, and the row must not claim one */
type SetEntry = { weight: number | null; reps: number; rir: number; done: boolean };

const int = (v: number) => formatInt(v);

/**
 * The plan's target, the same for every set.
 *
 * It used to give set one the top of the plan's range and the rest the bottom,
 * which invented a ramp the plan does not contain: "6-10" became 10, 6, 6. The
 * range is the target; the start of it is the row's value, on every row.
 */
function planReps(reps: string): number {
  const parts = reps.split(/[-–—]/).map((v) => parseInt(v, 10)).filter((v) => Number.isFinite(v));
  return parts.length ? parts[0] : 0;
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
      // his own last set for this exercise if he has one, otherwise nothing: a
      // weight he did not lift is the one number this screen may never invent, so
      // the row starts unset (a dash) and the weight is what he enters
      weight: lastSet(exercise.mediaId)?.weight ?? null,
      reps: lastSet(exercise.mediaId)?.reps ?? planReps(exercise.reps),
      rir: progression.weekOneRir,
      done: false,
      ...(recorded?.[i] ?? {}),
    })),
  );
  const [selected, setSelected] = useState(() => {
    const firstOpen = entries.findIndex((e) => !e.done);
    return firstOpen === -1 ? entries.length - 1 : firstOpen;
  });
  /*
   * The rest is the plan's, not a setting: it is what the exercise prescribes and
   * it is the same number in the header, in the rows and on the countdown. The
   * countdown starts when a set is logged and runs down; «تخطي» ends it early.
   */
  const [restLeft, setRestLeft] = useState<number | null>(null);
  useEffect(() => {
    if (restLeft === null) return;
    if (restLeft <= 0) {
      // the phone is in his hand between sets: a buzz says the rest is over without
      // him having to look
      try { Vibration.vibrate([0, 180, 120, 180]); } catch { /* a browser has no motor */ }
      setRestLeft(null);
      return;
    }
    const id = setTimeout(() => setRestLeft((v) => (v === null ? null : v - 1)), 1000);
    return () => clearTimeout(id);
  }, [restLeft]);

  const current = entries[selected];
  const done = entries.filter((e) => e.done);
  /* Volume is weight x reps, so a set with no weight contributes nothing - and a
     total of 0kg is not a fact about his training, it is the absence of one. Only
     sets that carry a weight are summed, and with none the row says «—». */
  const weighted = done.filter((e): e is SetEntry & { weight: number } => e.weight !== null);
  const volume = weighted.reduce((sum, e) => sum + e.weight * e.reps, 0);
  const avgRir = done.length ? num((done.reduce((sum, e) => sum + e.rir, 0) / done.length).toFixed(1)) : '—';

  const setEntry = (patch: Partial<SetEntry>) =>
    setEntries((list) => list.map((e, i) => (i === selected ? { ...e, ...patch } : e)));
  const tick = () => {
    const wasDone = entries[selected]?.done;
    setEntries((list) => {
      const next = list.map((e, i) => (i === selected ? { ...e, done: !e.done } : e));
      const open = next.findIndex((e) => !e.done);
      setSelected(open === -1 ? selected : open);
      return next;
    });
    // logging a set starts the rest; undoing one ends it
    setRestLeft(wasDone ? null : exercise.restS);
    /* only a weight he actually entered is remembered as his last set: storing
       the empty 0 would come back as a real "last weight" on the next visit */
    const logged = entries[selected]?.weight ?? null;
    if (!wasDone && logged !== null && logged > 0) saveLastSet(exercise.mediaId, { weight: logged, reps: entries[selected]?.reps ?? 0 });
  };

  return (
    <View style={{ flex: 1, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 12 }}>
      {/* the header stays put; everything below it scrolls, because on a 360x800
          phone with the system bars inset the sets, the totals, the editor and the
          button do not fit at once, and a fixed column cut the button off */}
      {/* header: the exercise this tracker belongs to */}
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 40 }}>
        <IconButton testID="tracker-close" label={tr(lang, 'ex.close')} size="sm" tone="ghost" icon={<CloseGlyph size={13} color={t.color.textMuted} />} onPress={() => onClose?.()} />
        <View style={{ flex: 1, alignItems: 'center', gap: 1 }}>
          <Text numberOfLines={2} style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.bodyLg, color: t.color.text }}>{exerciseName(exercise, lang)}</Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
            {`${exerciseMuscle(exercise, lang)} · ${tr(lang, 'ex.setsRest', { n: formatInt(exercise.sets), t: formatClock(exercise.restS) })}`}
          </Text>
        </View>
        <View style={{ width: 32 }} />
      </View>

      {restLeft !== null ? (
        <View
          testID="rest-countdown"
          style={{
            marginTop: 10,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 12,
            paddingVertical: 10,
            paddingHorizontal: 12,
            borderRadius: t.radius.md,
            backgroundColor: t.color.accentSoft,
            borderWidth: 1,
            borderColor: t.color.accentLine,
          }}
        >
          <Num size={30} color={t.color.accent}>{formatClock(restLeft)}</Num>
          <View style={{ flex: 1, gap: 1 }}>
            <Text style={{ fontFamily: t.fonts.bodyMedium, fontSize: t.type.caption, color: t.color.accent }}>{tr(lang, 'ex.restRunning')}</Text>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted }}>{tr(lang, 'ex.setN', { n: String(selected + 1) })}</Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => setRestLeft(null)}
            style={{ height: 36, paddingHorizontal: 16, borderRadius: t.radius.sm, borderWidth: 1, borderColor: t.color.accentLine, alignItems: 'center', justifyContent: 'center' }}
          >
            <Text style={{ fontFamily: t.fonts.bodyMedium, fontSize: t.type.caption, color: t.color.accent }}>{tr(lang, 'ex.skipRest')}</Text>
          </Pressable>
        </View>
      ) : null}

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingTop: 4, paddingBottom: 10 }} showsVerticalScrollIndicator={false}>

      {/* the exercise's picture, and the plan's target for it */}
      <GlassPanel padding="lg" intensity={55} style={{ marginTop: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ gap: 4 }}>
            {exerciseGifs[exercise.mediaId] || exerciseArt[exercise.mediaId] ? (
              <Image
                testID="exercise-art"
                source={exerciseGifs[exercise.mediaId] ?? exerciseArt[exercise.mediaId]}
                style={{ width: 104, height: 104, borderRadius: t.radius.md, backgroundColor: '#2B3035' }}
                resizeMode="cover"
              />
            ) : (
              <MuscleGlyph target={exercise.target} size={104} />
            )}
            {/* the pictures are AI-generated and unchecked by a coach: the note sits
                with the picture, not only in the repo's attribution file */}
            <Text style={{ width: 104, fontFamily: t.fonts.body, fontSize: 9, lineHeight: 12, color: t.color.textDim, textAlign: 'center' }}>
              {tr(lang, 'ex.illustrationNote')}
            </Text>
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim }}>
              <Num size={19}>{`${int(exercise.sets)} × ${repsIsolate(exercise.reps)}`}</Num>
              {` ${tr(lang, 'ex.reps')}`}
            </Text>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
              {`${tr(lang, 'ex.rest')} `}
              <Num size={11} color={t.color.textMuted}>{formatClock(exercise.restS)}</Num>
            </Text>
            {/*
              * One target RIR, once. The week badge carries no number, and the
              * per-set rows carry none until a set is recorded, so the only target
              * on the screen is this one and nothing has to be reconciled.
              */}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 1 }}>
              <View style={{ paddingHorizontal: 7, paddingVertical: 2, borderRadius: t.radius.sm, backgroundColor: t.color.accentSoft, borderWidth: 1, borderColor: t.color.accentLine }}>
                <Text style={{ fontFamily: t.fonts.bodyMedium, fontSize: 10, color: t.color.accent }}>{tr(lang, 'ex.calibration')}</Text>
              </View>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted }}>
                {`${tr(lang, 'ex.targetRir', { n: '' })}`}
                <Num size={11} color={t.color.textMuted}>{int(progression.weekOneRir)}</Num>
              </Text>
            </View>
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
                  paddingVertical: 9,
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
                  {e.weight !== null && e.weight > 0 ? (
                    <>
                      <Num size={15} color={e.done ? t.color.text : t.color.textMuted}>{dec(e.weight)}</Num>
                      <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>{tr(lang, 'unit.kg')}</Text>
                    </>
                  ) : (
                    // an unset weight is one dash, not the word «معايرة»: that is a
                    // week-level label and on a set row it read as a value
                    <Num size={15} color={t.color.textDim}>{'—'}</Num>
                  )}
                </View>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>×</Text>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 3, width: 60 }}>
                  <Num size={15} color={e.done ? t.color.text : t.color.textMuted}>{int(e.reps)}</Num>
                  <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>{tr(lang, 'ex.reps')}</Text>
                </View>
                <View style={{ flex: 1 }} />
                {e.done ? (
                  <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>
                    {'RIR '}
                    <Num size={10} color={t.color.textMuted}>{int(e.rir)}</Num>
                  </Text>
                ) : null}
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
          { label: tr(lang, 'ex.volume'), value: weighted.length ? `${int(volume)} ${tr(lang, 'unit.kg')}` : '—' },
          { label: tr(lang, 'ex.avgRir'), value: avgRir },
        ].map((s, i) => (
          <View key={s.label} style={{ flex: 1, gap: 2, alignItems: i === 0 ? 'flex-start' : i === 2 ? 'flex-end' : 'center' }}>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{s.label}</Text>
            <Text style={{ fontFamily: t.fonts.numerals, fontSize: t.type.caption, color: t.color.text, fontVariant: ['tabular-nums'] }}>{s.value}</Text>
          </View>
        ))}
      </View>

      </ScrollView>
      {/* the controls stay pinned: at 360x800 in English the list above grows
          enough to push them under the footer, and these are the things he touches */}
      <View style={{ paddingTop: 6 }}>
      {/* edit the selected set: the plan's reps and RIR are the starting point */}
      <View style={{ marginTop: 14, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 4 }}>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted }}>
            {`${tr(lang, 'ex.setN', { n: '' }).replace(' {n}', '')} `}
            <Num size={11} color={t.color.textMuted}>{int(selected + 1)}</Num>
          </Text>
          <View style={{ flex: 1 }} />
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          {/* «— كجم» is the honest state: he has not told us what he lifted, so the
              control shows no weight and the first tap starts the scale at zero plus
              one plate rather than claiming a number for him */}
          <Stepper
            fluid
            testID="set-weight"
            value={current.weight ?? 0}
            display={current.weight === null ? '—' : undefined}
            unit={tr(lang, 'unit.kg')}
            onDecrement={() => setEntry({ weight: Math.max(0, (current.weight ?? 0) - 2.5) })}
            onIncrement={() => setEntry({ weight: (current.weight ?? 0) + 2.5 })}
          />
          <Stepper
            fluid
            testID="set-reps"
            value={current.reps}
            unit={tr(lang, 'unit.reps')}
            onDecrement={() => setEntry({ reps: Math.max(1, current.reps - 1) })}
            onIncrement={() => setEntry({ reps: current.reps + 1 })}
          />
        </View>
        {/*
          * The selector is the RIR he actually finished the set at, not the plan's:
          * labelled as such, and starting at the plan's target so the two never
          * disagree before he touches anything.
          */}
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8, paddingHorizontal: 4 }}>
          <Text style={{ fontFamily: t.fonts.bodyMedium, fontSize: t.type.caption, color: t.color.textMuted }}>{tr(lang, 'ex.actualRir')}</Text>
          <View style={{ flex: 1 }} />
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{tr(lang, 'ex.rirHint')}</Text>
        </View>
        {/* RIR counts down towards the end of the set, so it reads 3 · 2 · 1 in
            Arabic and 1 · 2 · 3 in English */}
        <View style={{ flexDirection: 'row', direction: 'ltr', alignItems: 'center', gap: 8, paddingHorizontal: 4 }}>
          {(lang === 'ar' ? [3, 2, 1] : [1, 2, 3]).map((r) => (
            <ChipToggle key={r} label={String(r)} selected={r === current.rir} onPress={() => setEntry({ rir: r })} />
          ))}
          <View style={{ flex: 1 }} />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 4 }}>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
            {`${tr(lang, 'ex.rest')} `}
            <Num size={11} color={t.color.textDim}>{formatClock(exercise.restS)}</Num>
            {` · ${tr(lang, 'ex.restStartsOnLog')}`}
          </Text>
        </View>
      </View>

      </View>
      <View style={{ paddingTop: 8 }}>
        <PrimaryButton label={current.done ? tr(lang, 'ex.undoSet') : tr(lang, 'ex.logSet')} onPress={tick} />
      </View>
    </View>
  );
}

/** 40 -> "40", 42.5 -> "42.5": a weight never shows a decimal it does not have. */
const dec = (v: number, d = 1) => (Number.isInteger(v) ? num(String(v)) : num(v.toFixed(d)));

