import React from 'react';
import { View, Text, Pressable } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { useTokens } from '../src/theme/ThemeProvider';
import { num, formatInt } from '../src/i18n/format';
import {
  GlassPanel, GlassChip, IconButton, SectionHeaderRow, LineChart, TrendLine, Stepper, TimerStepper, ChipToggle,
  PrimaryButton, GhostButton, StepDots, CloseGlyph, CheckGlyph,
} from '../src/index';
import { todaySession, progression } from './data';

/**
 * التمرين — the session screen, the one the action circle opens.
 *
 * The build prompt puts the session inside the plan screen and names what it has
 * to carry: today's exercise with the weight for it, sets and reps and RIR, a
 * rest timer, performance charts, logging each set, then finishing the session.
 * It also says to use the big-number treatment of the reference's running screen
 * here — and only here, since the app is for building muscle, not running.
 *
 * So this screen is one exercise at a time, with the working weight as the
 * largest thing on it, the sets you have already logged under it, the rest timer
 * beside the set you are about to do, and the exercise's own progression chart
 * underneath. Everything on it is one session of one plan day.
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

/** One logged (or pending) set: index, weight x reps, and whether it is done. */
function SetRow({
  index,
  weight,
  reps,
  state,
}: {
  index: number;
  weight: number;
  reps: number;
  state: 'done' | 'now' | 'next';
}) {
  const t = useTokens();
  const done = state === 'done';
  const now = state === 'now';
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        paddingVertical: 9,
        paddingHorizontal: 12,
        borderRadius: t.radius.md,
        backgroundColor: now ? t.color.accentSoft : 'transparent',
        borderWidth: now ? 1 : 0,
        borderColor: now ? t.color.accentLine : 'transparent',
      }}
    >
      <View
        style={{
          width: 20,
          height: 20,
          borderRadius: 10,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: done ? t.color.accent : 'transparent',
          borderWidth: done ? 0 : 1.5,
          borderColor: now ? t.color.accent : t.color.lineStrong,
        }}
      >
        {done ? <CheckGlyph size={10} color={t.color.textInverse} /> : <Num size={10} color={now ? t.color.accent : t.color.textDim}>{index}</Num>}
      </View>
      <Text
        style={{
          flex: 1,
          fontFamily: t.fonts.body,
          fontSize: t.type.caption,
          color: done ? t.color.textMuted : t.color.textDim,
        }}
      >
        {done ? 'مسجّلة' : now ? 'المجموعة الحالية' : 'بعد كده'}
      </Text>
      <Num size={14} color={done ? t.color.text : now ? t.color.accent : t.color.textMuted}>
        {weight > 0 ? `${int(weight)} × ${int(reps)}` : `— × ${int(reps)}`}
      </Num>
    </View>
  );
}

export function WorkoutSession({ onClose }: { onClose?: () => void } = {}) {
  const t = useTokens();
  // the session's first exercise, as the programme has it (S1 §4)
  const planned = todaySession.exercises[0];
  const repRange = planned.reps.split(/[-–—]/).map((v) => parseInt(v, 10)).filter((v) => Number.isFinite(v));
  const exercise = {
    name: planned.name,
    muscle: planned.muscle,
    sets: planned.sets,
    lowReps: repRange[0],
    highReps: repRange.length > 1 ? repRange[1] : repRange[0],
    rir: parseInt(String(planned.rir).split(/[-–—]/)[0], 10),
    weight: planned.weight, // null: the calibration week sets no absolute weight
    restS: planned.restS,
  };
  // a log, not a plan: the sets already put in this session
  const logged = [
    { weight: 40, reps: 9 },
    { weight: 40, reps: 8 },
  ];
  // a log: the top set of each of the last eight sessions
  const history = [30, 32.5, 35, 35, 37.5, 40, 40, 40];
  const volume = logged.reduce((sum, s) => sum + s.weight * s.reps, 0);

  return (
    <View style={{ flex: 1, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 14 }}>
      {/* session header */}
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 40 }}>
        <IconButton testID="back" label="إغلاق" size="sm" tone="ghost" icon={<CloseGlyph size={13} color={t.color.textMuted} />} onPress={() => onClose?.()} />
        <View style={{ flex: 1, alignItems: 'center', gap: 1 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.bodyLg, color: t.color.text }}>تمرين النهارده</Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{`الأسبوع 3 · ${todaySession.name}`}</Text>
        </View>
        <Pressable onPress={() => {}} accessibilityRole="button" style={{ width: 44, alignItems: 'flex-end', paddingVertical: 6 }}>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>إنهاء</Text>
        </Pressable>
      </View>

      {/* where we are in the session */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 }}>
        <StepDots count={6} current={3} />
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
          {'التمرين '}
          <Num size={11} color={t.color.textMuted}>{int(3)}</Num>
          {' من '}
          <Num size={11} color={t.color.textMuted}>{int(6)}</Num>
        </Text>
        <View style={{ flex: 1 }} />
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>مضى</Text>
        <GlassChip label="22:00" />
      </View>

      {/* the working set: biggest numbers on the screen */}
      <GlassPanel padding="lg" intensity={55} style={{ marginTop: 12 }}>
        <View style={{ gap: 2 }}>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.accent }}>التمرين الحالي</Text>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.title, color: t.color.text }}>{exercise.name}</Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim }}>
            {`${exercise.muscle} · ${int(exercise.sets)} مجموعات`}
          </Text>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', marginTop: 6 }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
            {exercise.weight === null ? (
              <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.title, color: t.color.text, marginBottom: 3 }}>معايرة</Text>
            ) : (
              <>
                <Num size={39}>{int(exercise.weight)}</Num>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted, marginBottom: 7 }}>كجم</Text>
              </>
            )}
          </View>
          <View style={{ flex: 1 }} />
          <View style={{ alignItems: 'flex-start', gap: 4, paddingBottom: 4 }}>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>المتبقي</Text>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted }}>
                <Num size={11} color={t.color.textMuted}>{int(exercise.sets - logged.length)}</Num>
                {' مجموعات'}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', gap: 6 }}>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>الحجم المسجّل</Text>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted }}>
                <Num size={11} color={t.color.textMuted}>{int(volume)}</Num>
                {' كجم'}
              </Text>
            </View>
          </View>
        </View>
        {exercise.weight === null ? (
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim, marginTop: 2 }}>{progression.weekOne}</Text>
        ) : null}
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim, marginTop: 2 }}>
          {'الهدف '}
          <Num size={11} color={t.color.textMuted}>{`${int(exercise.lowReps)}-${int(exercise.highReps)}`}</Num>
          {' تكرار · RIR '}
          <Num size={11} color={t.color.textMuted}>{int(exercise.rir)}</Num>
        </Text>
      </GlassPanel>

      {/* sets: logged, current, remaining */}
      <View style={{ marginTop: 12, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 2, paddingBottom: 4 }}>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>المجموعات</Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
            <Num size={11} color={t.color.textMuted}>{int(logged.length)}</Num>
            {' من '}
            <Num size={11} color={t.color.textMuted}>{int(exercise.sets)}</Num>
          </Text>
        </View>
        {Array.from({ length: exercise.sets }).map((_, i) => {
          const row = logged[i];
          const state = i < logged.length ? 'done' : i === logged.length ? 'now' : 'next';
          return (
            <SetRow
              key={i}
              index={i + 1}
              weight={row ? row.weight : exercise.weight ?? 0}
              reps={row ? row.reps : i === logged.length ? exercise.highReps : exercise.lowReps}
              state={state}
            />
          );
        })}
      </View>

      {/* next set entry */}
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 10 }}>
        <View style={{ flex: 1 }}>
          <Stepper value={exercise.weight ?? 0} display={exercise.weight === null ? '—' : undefined} unit="كجم" />
        </View>
        <View style={{ flex: 1 }}>
          <Stepper value={exercise.highReps} unit="تكرار" />
        </View>
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10 }}>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>RIR</Text>
        {[1, 2, 3].map((r) => (
          <ChipToggle key={r} label={String(r)} selected={r === exercise.rir} />
        ))}
        <View style={{ flex: 1 }} />
        <View style={{ width: 156 }}>
          <TimerStepper seconds={exercise.restS} />
        </View>
      </View>

      {/* this exercise's own progression */}
      <View style={{ marginTop: 12 }}>
        <SectionHeaderRow title="أداء التمرين" action="آخر 8 جلسات" />
        <View style={{ paddingHorizontal: 4 }}>
          <TrendLine
            values={history}
            start={history[0]}
            height={94}
            caption="أعلى وزن في كل جلسة"
            unit="كجم"
            format={(v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1))}
          />
        </View>

      </View>

      <View style={{ flex: 1 }} />

      <PrimaryButton label="سجّل المجموعة" onPress={() => {}} />
    </View>
  );
}

const StyleSheetAbsolute = { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 } as const;
