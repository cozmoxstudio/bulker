import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { row as dirRow, textAlign as dirTextAlign } from '../rtl';
import { ChevronGlyph, CheckGlyph } from '../primitives/glyphs';
import { num } from '../i18n/format';

/** Slider. Fill grows from the inline start edge, thumb rides on it. */
export function Slider({ percent, label }: { percent: number; label?: string }) {
  const { tokens, direction } = useTheme();
  const p = Math.max(0, Math.min(100, percent));
  return (
    <View style={{ gap: 8 }}>
      <View style={{ height: 20, justifyContent: 'center' }}>
        <View style={{ height: 5, borderRadius: 3, backgroundColor: tokens.color.line, overflow: 'hidden', flexDirection: dirRow(direction) }}>
          <View style={{ width: `${p}%`, height: 5, borderRadius: 3, backgroundColor: tokens.color.accent }} />
        </View>
        <View
          style={{
            position: 'absolute',
            width: 18,
            height: 18,
            borderRadius: 9,
            backgroundColor: tokens.color.text,
            borderWidth: 3,
            borderColor: tokens.color.accent,
            ...(direction === 'rtl' ? { right: `${p}%`, marginRight: -9 } : { left: `${p}%`, marginLeft: -9 }),
          }}
        />
      </View>
      {label ? <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.microSm, color: tokens.color.textDim, textAlign: dirTextAlign(direction) }}>{label}</Text> : null}
    </View>
  );
}

export function RangeSlider({ from, to }: { from: number; to: number }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ height: 20, justifyContent: 'center' }}>
      <View style={{ height: 5, borderRadius: 3, backgroundColor: tokens.color.line, flexDirection: dirRow(direction) }}>
        <View style={{ width: `${from}%` }} />
        <View style={{ width: `${to - from}%`, height: 5, borderRadius: 3, backgroundColor: tokens.color.accent }} />
        <View style={{ flex: 1 }} />
      </View>
      <View
        style={{
          position: 'absolute',
          width: 16,
          height: 16,
          borderRadius: 8,
          backgroundColor: tokens.color.text,
          ...(direction === 'rtl' ? { right: `${from}%`, marginRight: -8 } : { left: `${from}%`, marginLeft: -8 }),
        }}
      />
      <View
        style={{
          position: 'absolute',
          width: 16,
          height: 16,
          borderRadius: 8,
          backgroundColor: tokens.color.text,
          ...(direction === 'rtl' ? { right: `${to}%`, marginRight: -8 } : { left: `${to}%`, marginLeft: -8 }),
        }}
      />
    </View>
  );
}

export function SelectField({ label, value }: { label: string; value: string }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.micro, color: tokens.color.textDim, textAlign: dirTextAlign(direction) }}>{label}</Text>
      <View
        style={{
          height: 40,
          borderRadius: tokens.radius.md,
          borderWidth: 1,
          borderColor: tokens.color.line,
          backgroundColor: tokens.color.surfaceSunken,
          flexDirection: dirRow(direction),
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: tokens.space.lg,
        }}
      >
        <Text style={{ fontFamily: tokens.fonts.bodyMedium, fontSize: tokens.type.body, color: tokens.color.text }}>{value}</Text>
        <ChevronGlyph size={11} dir="down" />
      </View>
    </View>
  );
}

export function DropdownMenu({ items, active }: { items: string[]; active: number }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ backgroundColor: tokens.color.surfaceRaised, borderRadius: tokens.radius.sm, borderWidth: 1, borderColor: tokens.color.line, paddingVertical: 4, ...tokens.elevation.card }}>
      {items.map((it, i) => (
        <View
          key={it}
          style={{
            flexDirection: dirRow(direction),
            alignItems: 'center',
            gap: tokens.space.md,
            paddingHorizontal: tokens.space.lg,
            paddingVertical: 9,
            backgroundColor: i === active ? tokens.color.surfaceSunken : 'transparent',
          }}
        >
          <Text style={{ flex: 1, fontFamily: i === active ? tokens.fonts.bodySemibold : tokens.fonts.body, fontSize: tokens.type.caption, color: i === active ? tokens.color.text : tokens.color.textMuted, textAlign: dirTextAlign(direction) }}>
            {it}
          </Text>
          {i === active ? <CheckGlyph size={11} color={tokens.color.accent} /> : null}
        </View>
      ))}
    </View>
  );
}

export function StarRating({ value, max = 5 }: { value: number; max?: number }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), gap: 3 }}>
      {Array.from({ length: max }).map((_, i) => (
        <View
          key={i}
          style={{
            width: 14,
            height: 14,
            borderRadius: 3,
            backgroundColor: i < value ? tokens.color.accent : tokens.color.line,
            transform: [{ rotate: '45deg' }],
          }}
        />
      ))}
    </View>
  );
}

export function ValueSelector({ options, active }: { options: string[]; active: number }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), gap: 6 }}>
      {options.map((o, i) => (
        <View
          key={o}
          style={{
            minWidth: 38,
            height: 34,
            borderRadius: tokens.radius.sm,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: i === active ? tokens.color.accent : tokens.color.surfaceSunken,
            borderWidth: 1,
            borderColor: i === active ? tokens.color.accent : tokens.color.line,
          }}
        >
          <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.caption, color: i === active ? tokens.color.textInverse : tokens.color.textMuted }}>{num(o)}</Text>
        </View>
      ))}
    </View>
  );
}

export function SliderWithTicks({ percent, ticks }: { percent: number; ticks: string[] }) {
  const { tokens } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <Slider percent={percent} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        {ticks.map((t) => (
          <Text key={t} style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.microSm, color: tokens.color.textDim }}>
            {t}
          </Text>
        ))}
      </View>
    </View>
  );
}
