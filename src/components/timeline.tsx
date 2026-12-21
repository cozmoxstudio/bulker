import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { row as dirRow, textAlign as dirTextAlign } from '../rtl';
import { num } from '../i18n/format';

/** Vertical rail with dots. Children are TimelineItem. */
export function Timeline({ children }: { children: React.ReactNode }) {
  const { tokens } = useTheme();
  return <View style={{ gap: 0, borderLeftWidth: 0, borderColor: tokens.color.line }}>{children}</View>;
}

export function TimelineItem({
  time,
  title,
  body,
  last,
  active,
}: {
  time: string;
  title: string;
  body?: string;
  last?: boolean;
  active?: boolean;
}) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), gap: tokens.space.lg }}>
      <View style={{ alignItems: 'center', width: 18 }}>
        <View
          style={{
            width: active ? 12 : 9,
            height: active ? 12 : 9,
            borderRadius: 6,
            backgroundColor: active ? tokens.color.accent : tokens.color.lineStrong,
            marginTop: 4,
          }}
        />
        {!last ? <View style={{ width: 1.5, flex: 1, backgroundColor: tokens.color.line, marginTop: 3 }} /> : null}
      </View>
      <View style={{ flex: 1, paddingBottom: last ? 0 : tokens.space.xl, gap: 2 }}>
        <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.microSm, color: tokens.color.textDim }}>{time}</Text>
        <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.body, color: tokens.color.text, textAlign: dirTextAlign(direction) }}>
          {title}
        </Text>
        {body ? (
          <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.caption, color: tokens.color.textMuted, textAlign: dirTextAlign(direction) }}>
            {body}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

export function ActivityFeed({ children }: { children: React.ReactNode }) {
  const { tokens } = useTheme();
  return <View style={{ gap: tokens.space.md }}>{children}</View>;
}

export function ActivityItem({
  actor,
  action,
  time,
  icon,
}: {
  actor: string;
  action: string;
  time: string;
  icon?: React.ReactNode;
}) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), alignItems: 'center', gap: tokens.space.lg }}>
      <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: tokens.color.surfaceRaised, alignItems: 'center', justifyContent: 'center' }}>
        {icon}
      </View>
      <Text style={{ flex: 1, fontFamily: tokens.fonts.body, fontSize: tokens.type.caption, color: tokens.color.textMuted, textAlign: dirTextAlign(direction) }}>
        <Text style={{ color: tokens.color.text, fontFamily: tokens.fonts.bodySemibold }}>{actor}</Text> {action}
      </Text>
      <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.microSm, color: tokens.color.textDim }}>{time}</Text>
    </View>
  );
}

export function DateDivider({ label }: { label: string }) {
  const { tokens } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: tokens.space.md }}>
      <View style={{ flex: 1, height: 1, backgroundColor: tokens.color.line }} />
      <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.microSm, color: tokens.color.textDim }}>{label}</Text>
      <View style={{ flex: 1, height: 1, backgroundColor: tokens.color.line }} />
    </View>
  );
}

/** Numbered vertical steps with a completed state. */
export function StepTimeline({ steps, current }: { steps: string[]; current: number }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ gap: 0 }}>
      {steps.map((s, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <View key={s} style={{ flexDirection: dirRow(direction), gap: tokens.space.lg }}>
            <View style={{ alignItems: 'center', width: 22 }}>
              <View
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 11,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: done ? tokens.color.accent : active ? tokens.color.accentSoft : tokens.color.surfaceRaised,
                  borderWidth: active ? 1.5 : 0,
                  borderColor: tokens.color.accent,
                }}
              >
                <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.microSm, color: done ? tokens.color.textInverse : active ? tokens.color.accent : tokens.color.textDim }}>
                  {num(i + 1)}
                </Text>
              </View>
              {i < steps.length - 1 ? <View style={{ width: 1.5, flex: 1, backgroundColor: done ? tokens.color.accentLine : tokens.color.line, marginVertical: 3 }} /> : null}
            </View>
            <View style={{ flex: 1, paddingBottom: tokens.space.xl }}>
              <Text style={{ fontFamily: active ? tokens.fonts.bodySemibold : tokens.fonts.body, fontSize: tokens.type.label, color: active ? tokens.color.text : tokens.color.textMuted, textAlign: dirTextAlign(direction) }}>
                {s}
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

export function NoteTimeline({ notes }: { notes: { time: string; text: string }[] }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ gap: tokens.space.lg }}>
      {notes.map((n) => (
        <View key={n.time} style={{ flexDirection: dirRow(direction), gap: tokens.space.lg, alignItems: 'flex-start' }}>
          <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.microSm, color: tokens.color.textDim, width: 40, textAlign: 'right' }}>{n.time}</Text>
          <View style={{ flex: 1, backgroundColor: tokens.color.surfaceSunken, borderRadius: tokens.radius.sm, padding: tokens.space.lg }}>
            <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.caption, color: tokens.color.textMuted, textAlign: dirTextAlign(direction) }}>{n.text}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

export function ProgressTimeline({ stages, reached }: { stages: string[]; reached: number }) {
  const { tokens } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', gap: 3 }}>
        {stages.map((s, i) => (
          <View key={s} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i <= reached ? tokens.color.accent : tokens.color.line }} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.microSm, color: tokens.color.textDim }}>{stages[0]}</Text>
        <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.microSm, color: tokens.color.accent }}>{stages[reached]}</Text>
        <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.microSm, color: tokens.color.textDim }}>{stages[stages.length - 1]}</Text>
      </View>
    </View>
  );
}

/** One day of a training log, as a rail of set entries. */
export function SessionTimeline({ entries }: { entries: { time: string; name: string; detail: string }[] }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ gap: tokens.space.lg }}>
      {entries.map((e) => (
        <View key={e.time + e.name} style={{ flexDirection: dirRow(direction), alignItems: 'center', gap: tokens.space.lg }}>
          <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.microSm, color: tokens.color.textDim, width: 36 }}>{e.time}</Text>
          <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: tokens.color.accent }} />
          <Text style={{ flex: 1, fontFamily: tokens.fonts.bodyMedium, fontSize: tokens.type.caption, color: tokens.color.text, textAlign: dirTextAlign(direction) }}>{e.name}</Text>
          <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.microSm, color: tokens.color.textMuted }}>{e.detail}</Text>
        </View>
      ))}
    </View>
  );
}
