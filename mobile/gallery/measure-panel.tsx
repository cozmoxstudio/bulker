import React from 'react';
import { Text, View } from 'react-native';
import { useTokens } from '../lib/theme/ThemeProvider';
import { GlassChip, NumberField, OutlineButton } from '../lib/index';
import { useTrainingLogs } from './store';
import { useLang } from './lang';
import { num, formatDate, countUnit } from './format-num';
import { addWeighIn, addWaist, setPain, setSleep, latestWaist, latestPain, sleepAverage, dateKey } from './logs';
import { INJURY_AR } from './plan-engine';
import { useTodayNumbers, monthTitle } from './progress-data';
import { useWeightHistory } from './store';

/**
 * The two measurements nothing else in the app records, and the adjustment rules read.
 *
 * nutrition.adjustment_algorithm names waist circumference as one of its four inputs, and the rule
 * that removes calories when "waist grows faster than the weight trend predicts" cannot run without
 * it. deload.triggers and progression.when_to_add_sets both test joint pain above 3/10, so a plan
 * that never asks is a plan that can never take a deload for the reason the reference gives.
 *
 * The reference sets the scale (0-10) and the threshold (above 3/10) and says waist is weekly; it
 * names no measuring protocol, so this stores the raw number and adds nothing to it.
 */

const JOINTS = Object.keys(INJURY_AR);

export function MeasurePanel({ focus, onWeightLayout }: { focus?: string | null; onWeightLayout?: (y: number) => void } = {}) {
  const t = useTokens();
  /* the sleep line counts hours and nights; without this the screen threw
     ReferenceError: lang is not defined before it could paint */
  const lang = useLang();
  const logs = useTrainingLogs();
  /* The home weight card routes here with focus='weight'; the panel then marks the weight row so
     the number the person came to change is the one they see first. */
  const focusWeight = focus === 'weight';
  const weighIns = logs.weighIns ?? [];
  const lastWeighIn = weighIns.length ? weighIns[weighIns.length - 1] : null;
  const [weight, setWeightDraft] = React.useState<number>(lastWeighIn?.kg ?? 80);
  /* One decimal, rounded on every change: 0.1 steps accumulate float error (80.4999…). */
  const lastWaist = latestWaist(logs);
  const [waist, setWaistDraft] = React.useState<number>(lastWaist?.cm ?? 80);
  const [joint, setJoint] = React.useState<string>(JOINTS[0]);
  const lastPain = latestPain(logs, joint);
  const [score, setScore] = React.useState<number>(lastPain?.score ?? 0);
  const lastSleep = logs.sleep.length ? logs.sleep[logs.sleep.length - 1] : null;
  const [sleep, setSleepDraft] = React.useState<number>(lastSleep?.hours ?? 7);
  const sleepWeek = sleepAverage(logs);
  /*
   * The screens read Health Connect, so this card reads it too: the same weigh-in and
   * the same night the weight card and «تقدم» print, with the manual entry underneath
   * only when the phone has no reading. Two numbers for one measurement is the one
   * thing a person cannot forgive a health app for.
   */
  const hcWeights = useWeightHistory();
  const hcKeys = Object.keys(hcWeights).sort();
  const hcLastKey = hcKeys.length ? hcKeys[hcKeys.length - 1] : null;
  const hcLastKg = hcLastKey ? hcWeights[hcLastKey] : null;
  const hcDate = (key: string) => `${Number(key.slice(8, 10))} ${monthTitle(lang, Number(key.slice(5, 7)) - 1)}`;
  const hcToday = useTodayNumbers();

  /* The log loads a moment after the first render, so the fields start on a default and then follow
     what was actually recorded. Without this the panel shows 80 cm beside "آخر تسجيل: 84" and a save
     overwrites the real number with the default. */
  React.useEffect(() => { if (lastWeighIn) setWeightDraft(lastWeighIn.kg); }, [lastWeighIn?.date, lastWeighIn?.kg]);
  React.useEffect(() => { if (lastWaist) setWaistDraft(lastWaist.cm); }, [lastWaist?.date, lastWaist?.cm]);
  React.useEffect(() => { if (lastSleep) setSleepDraft(lastSleep.hours); }, [lastSleep?.date, lastSleep?.hours]);
  React.useEffect(() => { if (lastPain) setScore(lastPain.score); }, [lastPain?.date, lastPain?.score, joint]);

  return (
    <View
      style={{
        backgroundColor: t.color.surface,
        borderRadius: t.radius.lg,
        padding: t.space.xl,
        borderTopWidth: 1,
        borderTopColor: 'rgba(244, 242, 239, 0.14)',
      }}
    >
      <View testID="measure-panel" style={{ gap: 10 }}>
        <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.caption, color: t.color.text }}>
          قياسات الأسبوع
        </Text>

        <View
          testID="weight-row"
          onLayout={(e) => onWeightLayout?.(e.nativeEvent.layout.y)}
          style={{
            flexDirection: 'row', alignItems: 'center', gap: 8,
            borderWidth: focusWeight ? 1 : 0, borderColor: focusWeight ? t.color.accent : 'transparent',
            borderRadius: t.radius.md, paddingVertical: focusWeight ? 4 : 0, paddingHorizontal: focusWeight ? 6 : 0,
          }}
        >
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted, flex: 1 }}>
            الوزن
          </Text>
          <View testID="weight-field" style={{ flex: 1, minWidth: 168 }}>
            <NumberField value={weight} onChange={(n) => setWeightDraft(Math.round(n * 10) / 10)} min={30} max={250} step={0.1} suffix="كجم" />
          </View>
          <OutlineButton testID="weight-save" label="سجّل" onPress={() => addWeighIn({ date: dateKey(), kg: Math.round(weight * 10) / 10, source: 'manual' })} />
        </View>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>
          {hcLastKg !== null && hcLastKey
            ? `آخر قياس: ${num(hcLastKg)} كجم · ${hcDate(hcLastKey)} · Health Connect`
            : lastWeighIn
              ? `آخر تسجيل: ${num(lastWeighIn.kg)} كجم · ${formatDate(lastWeighIn.date)}`
              : 'لسه مفيش تسجيل'}
        </Text>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted, flex: 1 }}>
            محيط الخصر
          </Text>
          <View testID="waist-field" style={{ flex: 1, minWidth: 168 }}>
            <NumberField value={waist} onChange={setWaistDraft} min={50} max={180} step={0.5} suffix="سم" />
          </View>
          <OutlineButton testID="waist-save" label="سجّل" onPress={() => addWaist({ date: dateKey(), cm: waist })} />
        </View>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>
          {lastWaist ? `آخر تسجيل: ${num(lastWaist.cm)} سم · ${formatDate(lastWaist.date)}` : 'لسه مفيش تسجيل'}
        </Text>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
          {JOINTS.map((key) => (
            <GlassChip
              key={key}
              testID={`pain-joint-${key}`}
              label={INJURY_AR[key]}
              active={joint === key}
              onPress={() => { setJoint(key); setScore(latestPain(logs, key)?.score ?? 0); }}
            />
          ))}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted, flex: 1 }}>
            وجع المفصل
          </Text>
          <View testID="pain-field" style={{ flex: 1, minWidth: 168 }}>
            <NumberField value={score} onChange={setScore} min={0} max={10} suffix="/10" />
          </View>
          <OutlineButton testID="pain-save" label="سجّل" onPress={() => setPain({ date: dateKey(), joint, score })} />
        </View>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim, lineHeight: t.type.microSm * t.leading.normal }}>
          {lastPain ? `آخر تسجيل للـ${INJURY_AR[joint]}: ${num(`\u2066${lastPain.score}/10\u2069`)} · ${formatDate(lastPain.date)}` : `لسه مفيش تسجيل للـ${INJURY_AR[joint]}`}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted, flex: 1 }}>
            نوم آخر ليلة (ساعات)
          </Text>
          <View testID="sleep-field" style={{ flex: 1, minWidth: 168 }}>
            <NumberField value={sleep} onChange={setSleepDraft} min={0} max={14} step={0.5} />
          </View>
          <OutlineButton testID="sleep-save" label="سجّل" onPress={() => setSleep({ date: dateKey(), hours: sleep })} />
        </View>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>
          {hcToday.sleep !== null
            ? `آخر ليلة: ${num(hcToday.sleep)} ${countUnit(lang, hcToday.sleep, 'hours')} · Health Connect`
            : lastSleep
              ? `آخر تسجيل: ${num(lastSleep.hours)} ${countUnit(lang, lastSleep.hours, 'hours')} · ${formatDate(lastSleep.date)}`
              : 'لسه مفيش تسجيل'}
          {/* the manual average only when Health Connect has no night: otherwise it is a
              second answer to the same question, and the lower one wins in the reader's head */}
          {hcToday.sleep === null && sleepWeek ? ` · متوسط آخر 7 ليالي: ${num(sleepWeek.avg)} ${countUnit(lang, sleepWeek.avg, 'hours')} (${num(sleepWeek.nights)} ${countUnit(lang, sleepWeek.nights, 'nights')})` : ''}
        </Text>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>
          {'بنراجع الوجع لو زاد عن \u20663/10\u2069، ومقاس الخصر مرة في الأسبوع، والنوم 7 ساعات أو أكتر قبل ما نزوّد مجموعات.'}
        </Text>
      </View>
    </View>
  );
}
