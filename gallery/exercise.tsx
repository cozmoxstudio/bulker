import React, { useState } from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTokens } from '../src/theme/ThemeProvider';
import { num, formatInt, repsIsolate } from '../src/i18n/format';
import {
  GlassPanel, SectionHeaderRow, IconButton, Stepper, TimerStepper, ChipToggle, PrimaryButton,
  CheckGlyph, CloseGlyph, DumbbellGlyph,
} from '../src/index';

/**
 * تمرين — the tracker for one exercise of the plan.
 *
 * The build prompt asks for the session to record what was actually done, set by
 * set. The plan only knows the target; this screen is where the target becomes
 * the record: every set row carries the real weight, reps and RIR, the plan's
 * numbers are the row's starting point and can be overwritten, and a tick marks
 * a set as done.
 *
 * It opens from any row of the plan, not only the current exercise, so the
 * numbers the app holds come from the bar and not from the programme.
 *
 * The box at the head of the card is the exercise's picture from the exercises
 * dataset; until the mapping lands it draws a placeholder in the same box, so
 * nothing moves when the media is wired in.
 */

export type PlannedExercise = {
  name: string;
  muscle: string;
  weight: number;
  sets: number;
  reps: string;
  rir: number;
};

type SetEntry = { weight: number; reps: number; rir: number; done: boolean };

const int = (v: number) => formatInt(v);

/** The plan's target for the set, which is also the row's starting value. */
function planReps(reps: string, setIndex: number): number {
  const [lo, hi] = reps.split('-').map((v) => parseInt(v, 10));
  return Number.isFinite(hi) ? (setIndex === 0 ? hi : lo) : lo;
}

export function ExerciseTracker({
  exercise,
  index,
  onClose,
  recorded,
  mediaLabel,
  attribution = 'الصورة من exercises-dataset · © Gym visual',
}: {
  exercise: PlannedExercise;
  index?: number;
  onClose?: () => void;
  /** Sets already recorded for this exercise, by position. */
  recorded?: SetEntry[];
  /** Caption under the thumbnail, e.g. the dataset's English name. */
  mediaLabel?: string;
  attribution?: string;
}) {
  const t = useTokens();
  const [entries, setEntries] = useState<SetEntry[]>(() =>
    Array.from({ length: exercise.sets }, (_, i) => ({
      weight: exercise.weight,
      reps: planReps(exercise.reps, i),
      rir: exercise.rir,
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
    <View style={{ flex: 1, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 14 }}>
      {/* header: the exercise this tracker belongs to */}
      <View style={{ flexDirection: 'row', alignItems: 'center', height: 40 }}>
        <IconButton testID="tracker-close" label="إغلاق" size="sm" tone="ghost" icon={<CloseGlyph size={13} color={t.color.textMuted} />} onPress={() => onClose?.()} />
        <View style={{ flex: 1, alignItems: 'center', gap: 1 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.bodyLg, color: t.color.text }}>{exercise.name}</Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
            {`${exercise.muscle} · `}
            <Num size={11} color={t.color.textDim}>{int(exercise.sets)}</Num>
            {' مجموعات'}
          </Text>
        </View>
        <View style={{ width: 32 }} />
      </View>

      {/* the exercise's visual, the plan's target, and what has been recorded */}
      <GlassPanel padding="lg" intensity={55} style={{ marginTop: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View
            testID="exercise-media"
            style={{
              width: 132,
              height: 132,
              borderRadius: t.radius.md,
              backgroundColor: 'rgba(20, 23, 26, 0.5)',
              borderWidth: 1,
              borderStyle: 'dashed',
              borderColor: t.color.lineStrong,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <DumbbellGlyph size={38} color={t.color.textDim} />
            <Text style={{ fontFamily: t.fonts.body, fontSize: 9, color: t.color.textDim, marginTop: 6 }}>GIF</Text>
          </View>
          <View style={{ flex: 1, gap: 3 }}>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.accent }}>المخطط</Text>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
              <Num size={19}>{`${int(exercise.sets)} × ${repsIsolate(exercise.reps)}`}</Num>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>تكرار</Text>
            </View>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
              <Num size={11} color={t.color.textMuted}>{int(exercise.weight)}</Num>
              {' كجم · RIR '}
              <Num size={11} color={t.color.textMuted}>{int(exercise.rir)}</Num>
            </Text>
          </View>
        </View>
        <Text style={{ fontFamily: t.fonts.body, fontSize: 9, color: t.color.textDim, marginTop: 8 }}>
          {mediaLabel ? `${mediaLabel} · ${attribution}` : attribution}
        </Text>
      </GlassPanel>

      {/* the sets, as recorded */}
      <View style={{ marginTop: 12 }}>
        <SectionHeaderRow
          title="المجموعات"
          action={`${int(done.length)} من ${int(entries.length)}`}
          subtitle="الوزن والتكرار و RIR الفعلي لكل مجموعة"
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
                  <Num size={15} color={e.done ? t.color.text : t.color.textMuted}>{int(e.weight)}</Num>
                  <Text style={{ fontFamily: t.fonts.body, fontSize: 9, color: t.color.textDim }}>كجم</Text>
                </View>
                <Text style={{ fontFamily: t.fonts.body, fontSize: 10, color: t.color.textDim }}>×</Text>
                <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 3, width: 60 }}>
                  <Num size={15} color={e.done ? t.color.text : t.color.textMuted}>{int(e.reps)}</Num>
                  <Text style={{ fontFamily: t.fonts.body, fontSize: 9, color: t.color.textDim }}>تكرار</Text>
                </View>
                <View style={{ flex: 1 }} />
                <Text style={{ fontFamily: t.fonts.body, fontSize: 9, color: t.color.textDim }}>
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
          { label: 'المسجّل', value: `${int(done.length)} من ${int(entries.length)}` },
          { label: 'الحجم الفعلي', value: `${int(volume)} كجم` },
          { label: 'متوسط RIR', value: avgRir },
        ].map((s, i) => (
          <View key={s.label} style={{ flex: 1, gap: 2, alignItems: i === 0 ? 'flex-start' : i === 2 ? 'flex-end' : 'center' }}>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{s.label}</Text>
            <Text style={{ fontFamily: t.fonts.numerals, fontSize: 13, color: t.color.text, fontVariant: ['tabular-nums'] }}>{s.value}</Text>
          </View>
        ))}
      </View>

      {/* edit the selected set: the plan's numbers are the starting point */}
      <View style={{ marginTop: 14, gap: 10 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 4 }}>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted }}>
            {'المجموعة '}
            <Num size={11} color={t.color.textMuted}>{int(selected + 1)}</Num>
          </Text>
          <View style={{ flex: 1 }} />
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
            {'المخطط '}
            <Num size={11} color={t.color.textDim}>{int(exercise.weight)}</Num>
            {' كجم · '}
            <Num size={11} color={t.color.textDim}>{repsIsolate(exercise.reps)}</Num>
            {' تكرار'}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <Stepper
              value={current.weight}
              unit="كجم"
              onDecrement={() => setEntry({ weight: Math.max(0, current.weight - 2.5) })}
              onIncrement={() => setEntry({ weight: current.weight + 2.5 })}
            />
          </View>
          <View style={{ flex: 1 }}>
            <Stepper
              value={current.reps}
              unit="تكرار"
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
            <TimerStepper seconds={90} />
          </View>
        </View>
      </View>

      <View style={{ flex: 1 }} />

      <PrimaryButton label={current.done ? 'تراجع عن المجموعة' : 'سجّل المجموعة'} onPress={tick} />
    </View>
  );
}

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
