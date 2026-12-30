import React from 'react';
import { View, Text, Pressable, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { row as dirRow, textAlign as dirTextAlign } from '../rtl';
import { num, formatInt } from '../i18n/format';
import { Body, Num } from '../primitives/base';
import { ChevronGlyph } from '../primitives/glyphs';
import { ProgressRing } from './progress';

export function StatTile({
  label,
  value,
  unit,
  bar,
  barNode,
  footer,
  size,
  onPress,
  style,
  testID,
}: {
  label: string;
  value: string;
  unit?: string;
  /** 0-1. The bar under the number; omitted means this tile has nothing to fill. */
  bar?: number | null;
  /** Replaces the plain bar when the measure has its own shape, such as a curve. */
  barNode?: React.ReactNode;
  footer?: React.ReactNode;
  /** Overrides the big-number size; it also shrinks by itself when the value is long. */
  size?: number;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const { tokens, direction } = useTheme();
  /*
   * One number per tile, big enough to read across a room, and the unit beside it
   * at a third of the size - a unit set at the number's size reads as part of the
   * figure. The size steps down as the value gets longer, so «2,550» never wraps
   * in a half-width tile while «142» still gets the full 48.
   */
  const base = size ?? tokens.type.numTile;
  /* A placeholder is not a figure: «—» at 48px reads as a rule, so a value with no
     digit in it takes a smaller step of the same scale. */
  const fit = !/\d/.test(value) ? 0.44 : value.length >= 6 ? 0.58 : value.length >= 5 ? 0.72 : value.length >= 4 ? 0.84 : 1;
  const fig = Math.round(base * fit);
  const body = (
    <View style={{ flex: 1, justifyContent: 'space-between', gap: 10 }}>
      <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.micro, color: tokens.color.textDim, letterSpacing: 0.2, textAlign: dirTextAlign(direction) }}>
        {label}
      </Text>
      <View style={{ flexDirection: dirRow(direction), alignItems: 'baseline', gap: 4 }}>
        <Num size={fig} style={{ fontWeight: '700' }}>{value}</Num>
        {unit ? (
          <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.caption, color: tokens.color.textMuted }}>{unit}</Text>
        ) : null}
      </View>
      {barNode !== undefined && barNode !== null ? barNode : bar === undefined || bar === null ? null : (
        <View style={{ height: 3, borderRadius: 2, backgroundColor: tokens.color.line, overflow: 'hidden', flexDirection: dirRow(direction) }}>
          <View style={{ width: `${Math.max(0, Math.min(100, Math.round(bar * 100)))}%`, minWidth: bar > 0 ? 4 : 0, height: '100%', borderRadius: 2, backgroundColor: tokens.color.accent }} />
        </View>
      )}
      {footer ? <View>{footer}</View> : null}
    </View>
  );
  const shell: StyleProp<ViewStyle> = [
    {
      /* A tile has no edge: the fill alone lifts it off the field, and the corner
         is the wide 24 of the identity pass. */
      backgroundColor: tokens.color.surfaceTile,
      borderRadius: tokens.radius.xxl,
      padding: tokens.space.xxl,
    },
    style,
  ];
  if (onPress) {
    return (
      <Pressable testID={testID} accessibilityRole="button" onPress={onPress} style={shell}>
        {body}
      </Pressable>
    );
  }
  return (
    <View testID={testID} style={shell}>
      {body}
    </View>
  );
}

/**
 * The name of a block, above it: small, grey, and never competing with the card it
 * introduces. The old section titles were set at body size in full white, which put
 * four headings per screen at the same weight as the content they labelled.
 */
export function SectionLabel({
  children,
  meta,
  style,
}: {
  children: React.ReactNode;
  meta?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { tokens, direction } = useTheme();
  return (
    <View style={[{ flexDirection: dirRow(direction), alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingHorizontal: 2 }, style]}>
      <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.micro, color: tokens.color.textDim, letterSpacing: 0.3 }}>{children}</Text>
      {meta === undefined || meta === null ? null : typeof meta === 'string' ? (
        <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.micro, color: tokens.color.textDim }}>{meta}</Text>
      ) : (
        meta
      )}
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
        <Num size={tokens.type.titleLg}>{num(value)}</Num>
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
