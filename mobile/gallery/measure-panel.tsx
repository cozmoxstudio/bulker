import React from 'react';
import { Text, View } from 'react-native';
import { useTokens } from '../lib/theme/ThemeProvider';
import { GlassPanel, GlassChip, NumberField, GhostButton } from '../lib/index';
import { useTrainingLogs } from './store';
import { addWaist, setPain, setSleep, latestWaist, latestPain, sleepAverage, dateKey } from './logs';
import { INJURY_AR } from './plan-engine';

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

export function MeasurePanel() {
  const t = useTokens();
  const logs = useTrainingLogs();
  const lastWaist = latestWaist(logs);
  const [waist, setWaistDraft] = React.useState<number>(lastWaist?.cm ?? 80);
  const [joint, setJoint] = React.useState<string>(JOINTS[0]);
  const lastPain = latestPain(logs, joint);
  const [score, setScore] = React.useState<number>(lastPain?.score ?? 0);
  const lastSleep = logs.sleep.length ? logs.sleep[logs.sleep.length - 1] : null;
  const [sleep, setSleepDraft] = React.useState<number>(lastSleep?.hours ?? 7);
  const sleepWeek = sleepAverage(logs);

  /* The log loads a moment after the first render, so the fields start on a default and then follow
     what was actually recorded. Without this the panel shows 80 cm beside "آخر تسجيل: 84" and a save
     overwrites the real number with the default. */
  React.useEffect(() => { if (lastWaist) setWaistDraft(lastWaist.cm); }, [lastWaist?.date, lastWaist?.cm]);
  React.useEffect(() => { if (lastSleep) setSleepDraft(lastSleep.hours); }, [lastSleep?.date, lastSleep?.hours]);
  React.useEffect(() => { if (lastPain) setScore(lastPain.score); }, [lastPain?.date, lastPain?.score, joint]);

  return (
    <GlassPanel padding="lg" intensity={45}>
      <View testID="measure-panel" style={{ gap: 10 }}>
        <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.caption, color: t.color.text }}>
          قياسات الأسبوع
        </Text>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted, flex: 1 }}>
            محيط الخصر
          </Text>
          <View testID="waist-field" style={{ width: 110 }}>
            <NumberField value={waist} onChange={setWaistDraft} min={50} max={180} step={0.5} suffix="سم" />
          </View>
          <GhostButton testID="waist-save" label="سجّل" onPress={() => addWaist({ date: dateKey(), cm: waist })} />
        </View>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>
          {lastWaist ? `آخر تسجيل: ${lastWaist.cm} سم · ${lastWaist.date}` : 'لسه مفيش تسجيل'}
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
            وجع في المفصل (٠–١٠)
          </Text>
          <View testID="pain-field" style={{ width: 90 }}>
            <NumberField value={score} onChange={setScore} min={0} max={10} />
          </View>
          <GhostButton testID="pain-save" label="سجّل" onPress={() => setPain({ date: dateKey(), joint, score })} />
        </View>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim, lineHeight: t.type.microSm * t.leading.normal }}>
          {lastPain ? `آخر تسجيل للـ${INJURY_AR[joint]}: ${lastPain.score}/10 · ${lastPain.date}` : `لسه مفيش تسجيل للـ${INJURY_AR[joint]}`}
        </Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 }}>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted, flex: 1 }}>
            نوم آخر ليلة (ساعات)
          </Text>
          <View testID="sleep-field" style={{ width: 110 }}>
            <NumberField value={sleep} onChange={setSleepDraft} min={0} max={14} step={0.5} />
          </View>
          <GhostButton testID="sleep-save" label="سجّل" onPress={() => setSleep({ date: dateKey(), hours: sleep })} />
        </View>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>
          {lastSleep ? `آخر تسجيل: ${lastSleep.hours} ساعة · ${lastSleep.date}` : 'لسه مفيش تسجيل'}
          {sleepWeek ? ` · متوسط آخر ٧ ليالي: ${sleepWeek.avg} ساعة (${sleepWeek.nights} ليلة)` : ''}
        </Text>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>
          المرجع بيقرا الوجع فوق ٣/١٠، والخصر مرة في الأسبوع، والنوم ≥٧ ساعات قبل ما يزوّد مجموعات.
        </Text>
      </View>
    </GlassPanel>
  );
}
