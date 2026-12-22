import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { row as dirRow, textAlign as dirTextAlign } from '../rtl';
import { num } from '../i18n/format';
import { ChevronGlyph } from '../primitives/glyphs';

export function DataTable({ columns, rows }: { columns: string[]; rows: string[][] }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ borderWidth: 1, borderColor: tokens.color.line, borderRadius: tokens.radius.md, overflow: 'hidden' }}>
      <View style={{ flexDirection: dirRow(direction), backgroundColor: tokens.color.surfaceSunken, paddingVertical: 8, paddingHorizontal: tokens.space.lg }}>
        {columns.map((c, i) => (
          <Text key={c} style={{ flex: i === 0 ? 2 : 1, fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.microSm, color: tokens.color.textDim, textAlign: dirTextAlign(direction) }}>
            {c}
          </Text>
        ))}
      </View>
      {rows.map((r, ri) => (
        <View
          key={ri}
          style={{
            flexDirection: dirRow(direction),
            paddingVertical: 9,
            paddingHorizontal: tokens.space.lg,
            borderTopWidth: 1,
            borderColor: tokens.color.lineSoft,
            backgroundColor: ri % 2 ? tokens.color.surface : 'transparent',
          }}
        >
          {r.map((cell, ci) => (
            <Text
              key={ci}
              style={{
                flex: ci === 0 ? 2 : 1,
                fontFamily: ci === 0 ? tokens.fonts.bodyMedium : tokens.fonts.numerals,
                fontSize: tokens.type.micro,
                color: ci === 0 ? tokens.color.text : tokens.color.textMuted,
                textAlign: dirTextAlign(direction),
              }}
            >
              {cell}
            </Text>
          ))}
        </View>
      ))}
    </View>
  );
}

export function TableHeader({ cells }: { cells: string[] }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), paddingVertical: 8, borderBottomWidth: 1, borderColor: tokens.color.line }}>
      {cells.map((c) => (
        <Text key={c} style={{ flex: 1, fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.microSm, color: tokens.color.textDim, textAlign: dirTextAlign(direction) }}>
          {c}
        </Text>
      ))}
    </View>
  );
}

export function TableRow({ cells, highlight }: { cells: string[]; highlight?: boolean }) {
  const { tokens, direction } = useTheme();
  return (
    <View
      style={{
        flexDirection: dirRow(direction),
        paddingVertical: 9,
        borderBottomWidth: 1,
        borderColor: tokens.color.lineSoft,
        backgroundColor: highlight ? tokens.color.accentSoft : 'transparent',
      }}
    >
      {cells.map((c, i) => (
        <Text key={i} style={{ flex: 1, fontFamily: tokens.fonts.body, fontSize: tokens.type.micro, color: tokens.color.textMuted, textAlign: dirTextAlign(direction) }}>
          {c}
        </Text>
      ))}
    </View>
  );
}

export function TableCell({ value, muted }: { value: string; muted?: boolean }) {
  const { tokens, direction } = useTheme();
  return (
    <Text style={{ flex: 1, fontFamily: tokens.fonts.numerals, fontSize: tokens.type.micro, color: muted ? tokens.color.textDim : tokens.color.text, textAlign: dirTextAlign(direction) }}>
      {value}
    </Text>
  );
}

export function SortableHeader({ label, sorted }: { label: string; sorted?: 'asc' | 'desc' }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), alignItems: 'center', gap: 3 }}>
      <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.microSm, color: sorted ? tokens.color.text : tokens.color.textDim }}>{label}</Text>
      <View style={{ transform: [{ rotate: sorted === 'asc' ? '180deg' : '0deg' }], opacity: sorted ? 1 : 0.4 }}>
        <ChevronGlyph size={8} dir="down" color={sorted ? tokens.color.accent : tokens.color.textDim} />
      </View>
    </View>
  );
}

export function TableToolbar({ title, action }: { title: string; action?: string }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), alignItems: 'center', justifyContent: 'space-between', paddingBottom: 8 }}>
      <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.caption, color: tokens.color.text }}>{title}</Text>
      {action ? <Text style={{ fontFamily: tokens.fonts.bodyMedium, fontSize: tokens.type.micro, color: tokens.color.accent }}>{action}</Text> : null}
    </View>
  );
}

export function TableEmpty({ message }: { message: string }) {
  const { tokens } = useTheme();
  return (
    <View style={{ paddingVertical: tokens.space.xxl, alignItems: 'center', borderWidth: 1, borderColor: tokens.color.line, borderRadius: tokens.radius.md, borderStyle: 'dashed' }}>
      <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.caption, color: tokens.color.textDim }}>{message}</Text>
    </View>
  );
}

export function TablePagination({ shown, total }: { shown: number; total: number }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), alignItems: 'center', justifyContent: 'space-between', paddingTop: 8 }}>
      <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.microSm, color: tokens.color.textDim }}>
        {num(shown)} من {num(total)}
      </Text>
      <View style={{ flexDirection: dirRow(direction), gap: 6 }}>
        <View style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, borderWidth: 1, borderColor: tokens.color.line }}>
          <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.microSm, color: tokens.color.textMuted }}>السابق</Text>
        </View>
        <View style={{ paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, backgroundColor: tokens.color.surfaceRaised }}>
          <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.microSm, color: tokens.color.text }}>التالي</Text>
        </View>
      </View>
    </View>
  );
}
