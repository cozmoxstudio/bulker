import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { row as dirRow, textAlign as dirTextAlign } from '../rtl';
import { num, formatInt } from '../i18n/format';
import { Body } from '../primitives/base';
import { ChevronGlyph } from '../primitives/glyphs';
import { ProgressRing } from './progress';

/**
 * A number set in the app's numeral face. Below display size the mono face earns
 * its place: equal advances keep rows, charts and tables in line. From 26 up the
 * mono period takes a whole digit's advance, which opens a gap at display size
 * («0 . 0»), so the display face sets the number instead, with tabular figures so
 * a value keeps its width when it changes.
 */
const DISPLAY_NUMERAL_SIZE = 26;

export function Num({ children, size = 13, color }: { children: React.ReactNode; size?: number; color?: string }) {
  const { tokens } = useTheme();
  const display = size >= DISPLAY_NUMERAL_SIZE;
  return (
    <Text
      style={{
        fontFamily: display ? tokens.fonts.display : tokens.fonts.numerals,
        fontSize: size,
        color: color ?? tokens.color.text,
        fontFeatureSettings: '"locl" 0',
        fontVariant: ['tabular-nums'],
      }}
    >
      {children}
    </Text>
  );
}

export function StatTile({ label, value, unit }: { label: string; value: string; unit?: string }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ backgroundColor: tokens.color.surface, borderRadius: tokens.radius.md, borderWidth: 1, borderColor: tokens.color.line, padding: tokens.space.lg, gap: 2 }}>
      <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.micro, color: tokens.color.textDim }}>{label}</Text>
      <View style={{ flexDirection: dirRow(direction), alignItems: 'baseline', gap: 3 }}>
        <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.titleLg, color: tokens.color.text, fontVariant: ['tabular-nums'] }}>{num(value)}</Text>
        {unit ? <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.micro, color: tokens.color.textMuted }}>{unit}</Text> : null}
      </View>
    </View>
  );
}

export function StatTileTrend({
  label,
  value,
  delta,
  up = true,
}: {
  label: string;
  value: string;
  delta: string;
  up?: boolean;
}) {
  const { tokens, direction } = useTheme();
  const fg = up ? tokens.color.success : tokens.color.danger;
  return (
    <View style={{ backgroundColor: tokens.color.surface, borderRadius: tokens.radius.md, borderWidth: 1, borderColor: tokens.color.line, padding: tokens.space.lg, gap: 6 }}>
      <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.micro, color: tokens.color.textDim }}>{label}</Text>
      <View style={{ flexDirection: dirRow(direction), alignItems: 'center', gap: 6 }}>
        <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.titleLg, color: tokens.color.text }}>{num(value)}</Text>
        <View style={{ flexDirection: dirRow(direction), alignItems: 'center', gap: 2, backgroundColor: up ? tokens.color.successSoft : tokens.color.dangerSoft, paddingHorizontal: 5, paddingVertical: 1, borderRadius: 4 }}>
          <View style={{ transform: [{ rotate: up ? '-90deg' : '90deg' }] }}>
            <ChevronGlyph size={8} color={fg} dir="end" />
          </View>
          <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.microSm, color: fg }}>{num(delta)}</Text>
        </View>
      </View>
    </View>
  );
}

export function MiniStat({ label, value }: { label: string; value: string }) {
  const { tokens } = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: 1 }}>
      <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.bodyLg, color: tokens.color.text }}>{num(value)}</Text>
      <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.microSm, color: tokens.color.textDim }}>{label}</Text>
    </View>
  );
}

export function KpiBlock({ label, value, caption }: { label: string; value: string; caption?: string }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ gap: 2 }}>
      <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.caption, color: tokens.color.textMuted, textAlign: dirTextAlign(direction) }}>{label}</Text>
      <Text style={{ fontFamily: tokens.fonts.display, fontSize: tokens.type.displayLg, color: tokens.color.text, fontVariant: ['tabular-nums'], textAlign: dirTextAlign(direction) }}>{formatInt(value)}</Text>
      {caption ? <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.micro, color: tokens.color.textDim, textAlign: dirTextAlign(direction) }}>{caption}</Text> : null}
    </View>
  );
}

export function DeltaBadgeTile({ value, delta, tone = 'accent' }: { value: string; delta: string; tone?: 'accent' | 'warn' }) {
  const { tokens } = useTheme();
  const fg = tone === 'accent' ? tokens.color.accent : tokens.color.warn;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: tokens.color.surfaceSunken, borderRadius: tokens.radius.sm, padding: tokens.space.lg }}>
      <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.bodyLg, color: tokens.color.text }}>{num(value)}</Text>
      <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.caption, color: fg }}>{num(delta)}</Text>
    </View>
  );
}

/** Small ring tile. Reuses ProgressRing so there is one ring implementation. */
export function RingStatTile({ label, value, percent }: { label: string; value: string; percent: number }) {
  const { tokens } = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: 6 }}>
      <ProgressRing percent={percent} size={52} stroke={5} label={undefined} />
      <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.microSm, color: tokens.color.textDim }}>
        {label} {num(value)}
      </Text>
    </View>
  );
}

export function SplitStatTile({ leftLabel, leftValue, rightLabel, rightValue }: { leftLabel: string; leftValue: string; rightLabel: string; rightValue: string }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), backgroundColor: tokens.color.surface, borderRadius: tokens.radius.md, borderWidth: 1, borderColor: tokens.color.line }}>
      <View style={{ flex: 1, padding: tokens.space.lg, alignItems: 'center', gap: 1 }}>
        <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.bodyLg, color: tokens.color.text }}>{num(leftValue)}</Text>
        <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.microSm, color: tokens.color.textDim }}>{leftLabel}</Text>
      </View>
      <View style={{ width: 1, backgroundColor: tokens.color.line }} />
      <View style={{ flex: 1, padding: tokens.space.lg, alignItems: 'center', gap: 1 }}>
        <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.bodyLg, color: tokens.color.text }}>{num(rightValue)}</Text>
        <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.microSm, color: tokens.color.textDim }}>{rightLabel}</Text>
      </View>
    </View>
  );
}

export function StatTileIcon({ label, value, icon }: { label: string; value: string; icon: React.ReactNode }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), alignItems: 'center', gap: tokens.space.lg, backgroundColor: tokens.color.surface, borderRadius: tokens.radius.md, padding: tokens.space.lg }}>
      <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: tokens.color.accentSoft, alignItems: 'center', justifyContent: 'center' }}>{icon}</View>
      <View>
        <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.bodyLg, color: tokens.color.text }}>{num(value)}</Text>
        <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.microSm, color: tokens.color.textDim }}>{label}</Text>
      </View>
    </View>
  );
}

export function StreakTile({ days, label = 'أيام متتالية' }: { days: number; label?: string }) {
  const { tokens } = useTheme();
  return (
    <View style={{ backgroundColor: tokens.color.surface, borderRadius: tokens.radius.md, borderWidth: 1, borderColor: tokens.color.line, padding: tokens.space.lg, alignItems: 'center', gap: 2 }}>
      <Text style={{ fontFamily: tokens.fonts.display, fontSize: tokens.type.titleLg, color: tokens.color.accent }}>{num(days)}</Text>
      <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.microSm, color: tokens.color.textMuted }}>{label}</Text>
    </View>
  );
}

export function CompareTile({ thisWeek, lastWeek }: { thisWeek: string; lastWeek: string }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ gap: tokens.space.md }}>
      <Body dim style={{ fontSize: tokens.type.micro }}>هذا الأسبوع مقابل اللي فات</Body>
      <View style={{ flexDirection: dirRow(direction), alignItems: 'flex-end', gap: tokens.space.lg }}>
        <View style={{ flex: 1, height: 34, borderRadius: 6, backgroundColor: tokens.color.accent, justifyContent: 'flex-end', padding: 4 }}>
          <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.micro, color: tokens.color.textInverse }}>{num(thisWeek)}</Text>
        </View>
        <View style={{ flex: 1, height: 22, borderRadius: 6, backgroundColor: tokens.color.line, justifyContent: 'flex-end', padding: 4 }}>
          <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.micro, color: tokens.color.textMuted }}>{num(lastWeek)}</Text>
        </View>
      </View>
    </View>
  );
}
