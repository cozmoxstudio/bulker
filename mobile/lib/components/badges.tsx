import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { row as dirRow } from '../rtl';
import { num } from '../i18n/format';
import type { Tokens } from '../theme/tokens';

type Tone = 'neutral' | 'accent' | 'success' | 'warn' | 'danger' | 'info';

function toneMap(tokens: Tokens, tone: Tone) {
  switch (tone) {
    case 'accent':
      return { bg: tokens.color.accentSoft, fg: tokens.color.accent, bd: tokens.color.accentLine };
    case 'success':
      return { bg: tokens.color.successSoft, fg: tokens.color.success, bd: 'transparent' };
    case 'warn':
      return { bg: tokens.color.warnSoft, fg: tokens.color.warn, bd: 'transparent' };
    case 'danger':
      return { bg: tokens.color.dangerSoft, fg: tokens.color.danger, bd: 'transparent' };
    case 'info':
      return { bg: tokens.color.infoSoft, fg: tokens.color.info, bd: 'transparent' };
    default:
      return { bg: tokens.color.surfaceRaised, fg: tokens.color.textMuted, bd: tokens.color.line };
  }
}

export function Badge({ label, tone = 'neutral' }: { label: string; tone?: Tone }) {
  const { tokens } = useTheme();
  const t = toneMap(tokens, tone);
  return (
    <View style={{ alignSelf: 'flex-start', paddingHorizontal: 7, paddingVertical: 2, borderRadius: 5, backgroundColor: t.bg, borderWidth: 1, borderColor: t.bd }}>
      <Text style={{ fontFamily: tokens.fonts.bodyMedium, fontSize: tokens.type.microSm, color: t.fg }}>{label}</Text>
    </View>
  );
}

export function StatusDot({ tone = 'success', label }: { tone?: Tone; label?: string }) {
  const { tokens } = useTheme();
  const t = toneMap(tokens, tone);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: t.fg }} />
      {label ? <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.microSm, color: tokens.color.textMuted }}>{label}</Text> : null}
    </View>
  );
}

export function Chip({ label, onRemove }: { label: string; onRemove?: boolean }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), alignItems: 'center', gap: 5, paddingHorizontal: 9, height: 26, borderRadius: tokens.radius.pill, backgroundColor: tokens.color.surfaceRaised, borderWidth: 1, borderColor: tokens.color.line }}>
      <Text style={{ fontFamily: tokens.fonts.bodyMedium, fontSize: tokens.type.microSm, color: tokens.color.textMuted }}>{label}</Text>
      {onRemove ? <Text style={{ fontSize: tokens.type.microSm, color: tokens.color.textDim }}>×</Text> : null}
    </View>
  );
}

export function TagGroup({ tags }: { tags: string[] }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), gap: 5, flexWrap: 'wrap' }}>
      {tags.map((t) => (
        <View key={t} style={{ paddingHorizontal: 7, paddingVertical: 2, borderRadius: 4, backgroundColor: tokens.color.surfaceSunken }}>
          <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.microSm, color: tokens.color.textDim }}>{t}</Text>
        </View>
      ))}
    </View>
  );
}

export function CountBadge({ count, max = 99 }: { count: number; max?: number }) {
  const { tokens } = useTheme();
  return (
    <View style={{ alignSelf: 'flex-start', minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: 9, backgroundColor: tokens.color.accent, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.microSm, color: tokens.color.textInverse }}>{count > max ? num(max) + '+' : num(count)}</Text>
    </View>
  );
}

export function NotificationBadge({ count, children }: { count: number; children?: React.ReactNode }) {
  const { tokens } = useTheme();
  return (
    <View style={{ minWidth: 26, minHeight: 26, alignSelf: 'flex-start', alignItems: 'center', justifyContent: 'center' }}>
      {children ?? <View style={{ width: 22, height: 22, borderRadius: 6, backgroundColor: tokens.color.surfaceRaised, borderWidth: 1, borderColor: tokens.color.line }} />}
      <View style={{ position: 'absolute', top: -1, right: -2 }}>
        <CountBadge count={count} />
      </View>
    </View>
  );
}

export function Ribbon({ label }: { label: string }) {
  const { tokens } = useTheme();
  return (
    <View style={{ alignSelf: 'flex-start', backgroundColor: tokens.color.accent, paddingHorizontal: 10, paddingVertical: 3, borderTopLeftRadius: tokens.radius.xs, borderBottomLeftRadius: tokens.radius.xs }}>
      <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.microSm, color: tokens.color.textInverse }}>{label}</Text>
    </View>
  );
}

export function Pill({ label, icon }: { label: string; icon?: React.ReactNode }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), alignItems: 'center', gap: 5, height: 30, paddingHorizontal: tokens.space.lg, borderRadius: tokens.radius.pill, backgroundColor: tokens.color.surface, borderWidth: 1, borderColor: tokens.color.line }}>
      {icon}
      <Text style={{ fontFamily: tokens.fonts.bodyMedium, fontSize: tokens.type.caption, color: tokens.color.text }}>{label}</Text>
    </View>
  );
}

export function PriorityTag({ level }: { level: 'منخفض' | 'متوسط' | 'عالي' }) {
  const { tokens } = useTheme();
  const tone: Tone = level === 'عالي' ? 'danger' : level === 'متوسط' ? 'warn' : 'neutral';
  const t = toneMap(tokens, tone);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
      <View style={{ width: 3, height: 12, borderRadius: 2, backgroundColor: t.fg }} />
      <Text style={{ fontFamily: tokens.fonts.bodyMedium, fontSize: tokens.type.microSm, color: t.fg }}>{level}</Text>
    </View>
  );
}
