import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { row as dirRow, textAlign as dirTextAlign } from '../rtl';
import { num } from '../i18n/format';

export function DatePicker({ label, value }: { label: string; value: string }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ gap: 4 }}>
      <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.micro, color: tokens.color.textDim, textAlign: dirTextAlign(direction) }}>{label}</Text>
      <View style={{ height: 42, borderRadius: tokens.radius.md, borderWidth: 1, borderColor: tokens.color.line, backgroundColor: tokens.color.surfaceSunken, flexDirection: dirRow(direction), alignItems: 'center', paddingHorizontal: tokens.space.lg, gap: tokens.space.md }}>
        <View style={{ width: 14, height: 14, borderRadius: 3, borderWidth: 1.6, borderColor: tokens.color.accent }} />
        <Text style={{ fontFamily: tokens.fonts.bodyMedium, fontSize: tokens.type.body, color: tokens.color.text }}>{value}</Text>
      </View>
    </View>
  );
}

export function TimePicker({ value }: { value: string }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), alignItems: 'center', gap: 6 }}>
      {value.split(':').map((part, i) => (
        <View key={i} style={{ flexDirection: dirRow(direction), alignItems: 'center', gap: 6 }}>
          <View style={{ width: 54, height: 46, borderRadius: tokens.radius.sm, backgroundColor: tokens.color.surfaceSunken, borderWidth: 1, borderColor: tokens.color.line, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.bodyLg, color: tokens.color.text }}>{num(part)}</Text>
          </View>
          {i === 0 ? <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.body, color: tokens.color.textDim }}>:</Text> : null}
        </View>
      ))}
    </View>
  );
}

export function WheelPicker({ items, active }: { items: string[]; active: number }) {
  const { tokens } = useTheme();
  return (
    <View style={{ height: 100, justifyContent: 'center', gap: 2, overflow: 'hidden' }}>
      {items.map((it, i) => {
        const distance = Math.abs(i - active);
        if (distance > 1) return null;
        return (
          <View key={it} style={{ height: 32, alignItems: 'center', justifyContent: 'center', opacity: distance === 0 ? 1 : distance === 1 ? 0.55 : 0.25 }}>
            <Text style={{ fontFamily: distance === 0 ? tokens.fonts.numerals : tokens.fonts.body, fontSize: distance === 0 ? 18 : 14, color: distance === 0 ? tokens.color.accent : tokens.color.textMuted }}>
              {it}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

export function DateRangePicker({ from, to }: { from: string; to: string }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), alignItems: 'center', gap: tokens.space.md }}>
      <View style={{ flex: 1, height: 42, borderRadius: tokens.radius.md, backgroundColor: tokens.color.surfaceSunken, borderWidth: 1, borderColor: tokens.color.line, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.micro, color: tokens.color.textDim }}>من</Text>
        <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.caption, color: tokens.color.text }}>{from}</Text>
      </View>
      <View style={{ width: 12, height: 1.5, backgroundColor: tokens.color.lineStrong }} />
      <View style={{ flex: 1, height: 42, borderRadius: tokens.radius.md, backgroundColor: tokens.color.surfaceSunken, borderWidth: 1, borderColor: tokens.color.line, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.micro, color: tokens.color.textDim }}>إلى</Text>
        <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.caption, color: tokens.color.text }}>{to}</Text>
      </View>
    </View>
  );
}

export function MonthPicker({ months, active }: { months: string[]; active: number }) {
  const { tokens } = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {months.map((m, i) => (
        <View
          key={m}
          style={{
            width: '31%',
            height: 34,
            borderRadius: tokens.radius.sm,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: i === active ? tokens.color.accent : tokens.color.surfaceSunken,
            borderWidth: 1,
            borderColor: i === active ? tokens.color.accent : tokens.color.line,
          }}
        >
          <Text style={{ fontFamily: tokens.fonts.bodyMedium, fontSize: tokens.type.micro, color: i === active ? tokens.color.textInverse : tokens.color.textMuted }}>{m}</Text>
        </View>
      ))}
    </View>
  );
}
