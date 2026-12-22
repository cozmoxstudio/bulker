import React from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useTokens } from '../src/theme/ThemeProvider';
import { GlassPanel, GlassChip, IconButton, BackGlyph, Num, ProgressBar, PrimaryButton } from '../src/index';
import { num, formatInt } from '../src/i18n/format';
import { todaySession } from './data';

/**
 * التمرين — today's session, set by set.
 *
 * The session is the plan's own day one (علوي أ). Tapping a set marks it done for
 * this visit; the weights stay empty on purpose, because nothing is persisted for
 * them yet and a remembered weight that was never lifted is worse than a blank.
 * The footer says exactly that instead of showing a fake "last time" column.
 */

export function WorkoutScreen({ onBack }: { onBack?: () => void } = {}) {
  const t = useTokens();
  const session = todaySession;
  const [done, setDone] = React.useState<Record<string, number>>({});

  const totalSets = session.exercises.reduce((s, e) => s + e.sets, 0);
  const doneSets = Object.values(done).reduce((a, b) => a + b, 0);

  const tapSet = (key: string, index: number, sets: number) => {
    setDone((prev) => {
      const current = prev[key] ?? 0;
      const next = current === index + 1 ? index : Math.max(current, index + 1);
      return { ...prev, [key]: Math.min(next, sets) };
    });
  };

  return (
    <ScrollView
      testID="workout-screen"
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 40, gap: 12 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 40 }}>
        <IconButton testID="back" label="رجوع" size="sm" tone="ghost" icon={<BackGlyph size={14} color={t.color.textMuted} />} onPress={() => onBack?.()} />
        <View style={{ flex: 1, alignItems: 'center', gap: 1 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.bodyLg, color: t.color.text }}>التمرين</Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{session.name}</Text>
        </View>
        <View style={{ width: 32 }} />
      </View>

      <GlassPanel padding="lg" intensity={55}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
          <Num size={t.type.title}>{formatInt(doneSets)}</Num>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>{`من ${formatInt(totalSets)} مجموعة`}</Text>
          <View style={{ flex: 1 }} />
          <GlassChip label={`${formatInt(session.exercises.length)} تمرين`} />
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
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
                <Text style={{ fontFamily: t.fonts.bodyMedium, fontSize: t.type.caption, color: t.color.text, flex: 1 }}>{ex.name}</Text>
                <Text style={{ fontFamily: t.fonts.numerals, fontSize: t.type.caption, color: t.color.textMuted }}>{`${formatInt(ex.sets)} × ${ex.reps}`}</Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>{ex.muscle}</Text>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>{`RIR ${ex.rir}`}</Text>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>{`راحة ${formatInt(ex.restS)} ث`}</Text>
              </View>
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
          الأوزان مش محفوظة لسه: الشاشة دي بتسجّل المجموعات اللي خلصتها في الجلسة الحالية بس، ومش بتدّعي إنها فاكرة وزن من مرة فاتت.
        </Text>
      </GlassPanel>

      <PrimaryButton label={doneSets === totalSets ? 'خلصت التمرين' : 'كمّل'} onPress={() => onBack?.()} />
    </ScrollView>
  );
}
