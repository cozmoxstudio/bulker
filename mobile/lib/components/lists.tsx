import React from 'react';
import { Pressable, View, Text, Image } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { row as dirRow } from '../rtl';
import { num } from '../i18n/format';
import { Body } from '../primitives/base';
import { CheckGlyph, ChevronGlyph, PlusGlyph } from '../primitives/glyphs';

export function ListRow({
  title,
  subtitle,
  leading,
  trailing,
  onPress,
  chevron,
}: {
  title: string;
  subtitle?: string;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  onPress?: () => void;
  chevron?: boolean;
}) {
  const { tokens, direction } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: dirRow(direction),
        alignItems: 'center',
        gap: tokens.space.lg,
        paddingVertical: tokens.space.lg,
        paddingHorizontal: tokens.space.xl,
        backgroundColor: pressed ? tokens.color.surfaceRaised : 'transparent',
      })}
    >
      {leading}
      <View style={{ flex: 1, gap: 2 }}>
        <Body style={{ fontFamily: tokens.fonts.bodyMedium }}>{title}</Body>
        {subtitle ? <Body dim style={{ fontSize: tokens.type.caption }}>{subtitle}</Body> : null}
      </View>
      {trailing}
      {chevron ? <ChevronGlyph size={13} dir="start" /> : null}
    </Pressable>
  );
}

export function ListRowSwitch({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right: React.ReactNode;
}) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), alignItems: 'center', gap: tokens.space.lg, paddingVertical: tokens.space.lg, paddingHorizontal: tokens.space.xl }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Body style={{ fontFamily: tokens.fonts.bodyMedium }}>{title}</Body>
        {subtitle ? <Body dim style={{ fontSize: tokens.type.caption }}>{subtitle}</Body> : null}
      </View>
      {right}
    </View>
  );
}

export function ListRowAvatar({
  title,
  subtitle,
  uri,
  initials,
}: {
  title: string;
  subtitle?: string;
  uri?: string;
  initials?: string;
}) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), alignItems: 'center', gap: tokens.space.lg, paddingVertical: tokens.space.lg, paddingHorizontal: tokens.space.xl }}>
      <View style={{ width: 40, height: 40, borderRadius: 20, overflow: 'hidden', backgroundColor: tokens.color.surfaceRaised, alignItems: 'center', justifyContent: 'center' }}>
        {uri ? (
          <Image source={{ uri }} style={{ width: '100%', height: '100%' }} />
        ) : (
          <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.caption, color: tokens.color.textMuted }}>{initials}</Text>
        )}
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Body style={{ fontFamily: tokens.fonts.bodyMedium }}>{title}</Body>
        {subtitle ? <Body dim style={{ fontSize: tokens.type.caption }}>{subtitle}</Body> : null}
      </View>
    </View>
  );
}

export function SectionHeaderRow({ title, action, subtitle }: { title: string; action?: string; subtitle?: string }) {
  const { tokens, direction } = useTheme();
  return (
    <View
      style={{
        flexDirection: dirRow(direction),
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: tokens.space.xl,
        paddingTop: tokens.space.xl,
        paddingBottom: tokens.space.md,
      }}
    >
      <View style={{ gap: 1 }}>
        <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.label, color: tokens.color.textMuted }}>{title}</Text>
        {subtitle ? (
          <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.micro, color: tokens.color.textDim }}>{subtitle}</Text>
        ) : null}
      </View>
      {action ? <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.caption, color: tokens.color.textDim }}>{action}</Text> : null}
    </View>
  );
}

export function CheckRow({
  title,
  subtitle,
  done,
  onPress,
}: {
  title: string;
  subtitle?: string;
  done: boolean;
  onPress?: () => void;
}) {
  const { tokens, direction } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: done }}
      style={{ flexDirection: dirRow(direction), alignItems: 'center', gap: tokens.space.lg, paddingVertical: tokens.space.lg, paddingHorizontal: tokens.space.xl }}
    >
      <View
        style={{
          width: 22,
          height: 22,
          borderRadius: 11,
          backgroundColor: done ? tokens.color.success : 'transparent',
          borderWidth: done ? 0 : 1.5,
          borderColor: tokens.color.lineStrong,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {done ? <CheckGlyph size={12} color={tokens.color.textInverse} /> : null}
      </View>
      <View style={{ flex: 1 }}>
        <Body
          style={{
            fontFamily: tokens.fonts.bodyMedium,
            color: done ? tokens.color.textDim : tokens.color.text,
            // Arabic must never carry a line-through: it cuts the descenders.
            opacity: done ? 0.55 : 1,
          }}
        >
          {title}
        </Body>
        {subtitle ? <Body dim style={{ fontSize: tokens.type.micro }}>{subtitle}</Body> : null}
      </View>
    </Pressable>
  );
}

export function NumberedRow({ index, title, meta }: { index: number; title: string; meta?: string }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), alignItems: 'center', gap: tokens.space.lg, paddingVertical: tokens.space.md, paddingHorizontal: tokens.space.xl }}>
      <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.label, color: tokens.color.textDim, width: 20 }}>{num(index)}</Text>
      <Body style={{ flex: 1 }}>{title}</Body>
      {meta ? <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.micro, color: tokens.color.textDim }}>{meta}</Text> : null}
    </View>
  );
}

/** A row with its swipe action revealed, as it looks mid-gesture. */
export function SwipeableRow({ title, actionLabel = 'حذف' }: { title: string; actionLabel?: string }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), borderRadius: tokens.radius.md, overflow: 'hidden', backgroundColor: tokens.color.dangerSoft }}>
      <View style={{ flex: 1, backgroundColor: tokens.color.surface, paddingVertical: tokens.space.lg, paddingHorizontal: tokens.space.xl }}>
        <Body style={{ fontFamily: tokens.fonts.bodyMedium }}>{title}</Body>
      </View>
      <View style={{ width: 78, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.caption, color: tokens.color.danger }}>{actionLabel}</Text>
      </View>
    </View>
  );
}

export function ExpandableRow({ title, body, open }: { title: string; body: string; open: boolean }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ borderBottomWidth: 1, borderColor: tokens.color.lineSoft, paddingVertical: tokens.space.lg, paddingHorizontal: tokens.space.xl }}>
      <View style={{ flexDirection: dirRow(direction), alignItems: 'center', justifyContent: 'space-between' }}>
        <Body style={{ fontFamily: tokens.fonts.bodyMedium }}>{title}</Body>
        <View style={{ transform: [{ rotate: open ? '0deg' : '-90deg' }] }}>
          <ChevronGlyph size={12} dir="down" />
        </View>
      </View>
      {open ? (
        <Body muted style={{ fontSize: tokens.type.caption, marginTop: tokens.space.md }}>
          {body}
        </Body>
      ) : null}
    </View>
  );
}

export function SelectRow({ title, meta, selected }: { title: string; meta?: string; selected: boolean }) {
  const { tokens, direction } = useTheme();
  return (
    <View
      style={{
        flexDirection: dirRow(direction),
        alignItems: 'center',
        gap: tokens.space.lg,
        paddingVertical: tokens.space.lg,
        paddingHorizontal: tokens.space.xl,
        backgroundColor: selected ? tokens.color.accentSoft : 'transparent',
      }}
    >
      <View style={{ flex: 1 }}>
        <Body style={{ fontFamily: tokens.fonts.bodyMedium }}>{title}</Body>
        {meta ? <Body dim style={{ fontSize: tokens.type.micro }}>{meta}</Body> : null}
      </View>
      <View
        style={{
          width: 20,
          height: 20,
          borderRadius: 10,
          borderWidth: selected ? 6 : 1.5,
          borderColor: selected ? tokens.color.accent : tokens.color.lineStrong,
        }}
      />
    </View>
  );
}

export function InfoRow({ label, value, unit }: { label: string; value: string; unit?: string }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), alignItems: 'baseline', justifyContent: 'space-between', paddingVertical: tokens.space.md, paddingHorizontal: tokens.space.xl }}>
      <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.caption, color: tokens.color.textDim }}>{label}</Text>
      {/* the figure carries the row; the unit beside it stays small so it reads as a
          unit and not as part of the number */}
      <View style={{ flexDirection: dirRow(direction), alignItems: 'baseline', gap: 3 }}>
        <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.bodyLg, color: tokens.color.text }}>{value}</Text>
        {unit ? <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.micro, color: tokens.color.textMuted }}>{unit}</Text> : null}
      </View>
    </View>
  );
}

/** Trailing add control used at the end of a list. */
export function AddRow({ label }: { label: string }) {
  const { tokens, direction } = useTheme();
  return (
    <View
      style={{
        flexDirection: dirRow(direction),
        alignItems: 'center',
        gap: tokens.space.md,
        paddingVertical: tokens.space.lg,
        paddingHorizontal: tokens.space.xl,
      }}
    >
      <View style={{ width: 24, height: 24, borderRadius: 12, borderWidth: 1, borderColor: tokens.color.accentLine, alignItems: 'center', justifyContent: 'center' }}>
        <PlusGlyph size={10} color={tokens.color.accent} />
      </View>
      <Text style={{ fontFamily: tokens.fonts.bodyMedium, fontSize: tokens.type.caption, color: tokens.color.accent }}>{label}</Text>
    </View>
  );
}
