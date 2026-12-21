import React from 'react';
import { Pressable, View, Text, Image } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { row as dirRow } from '../rtl';
import { num } from '../i18n/format';
import { Body } from '../primitives/base';
import { ChevronGlyph } from '../primitives/glyphs';

export function Card({ children, padded = true }: { children: React.ReactNode; padded?: boolean }) {
  const { tokens } = useTheme();
  return (
    <View
      style={{
        backgroundColor: tokens.color.surface,
        borderRadius: tokens.radius.lg,
        borderWidth: 1,
        borderColor: tokens.color.line,
        padding: padded ? tokens.space.xl : 0,
      }}
    >
      {children}
    </View>
  );
}

export function ElevatedCard({ children }: { children: React.ReactNode }) {
  const { tokens } = useTheme();
  return (
    <View
      style={{
        backgroundColor: tokens.color.surfaceRaised,
        borderRadius: tokens.radius.lg,
        padding: tokens.space.xl,
        ...tokens.elevation.card,
      }}
    >
      {children}
    </View>
  );
}

export function OutlineCard({ children }: { children: React.ReactNode }) {
  const { tokens } = useTheme();
  return (
    <View
      style={{
        borderRadius: tokens.radius.lg,
        borderWidth: 1.5,
        borderColor: tokens.color.accentLine,
        padding: tokens.space.xl,
      }}
    >
      {children}
    </View>
  );
}

export function MediaCard({
  title,
  meta,
  uri,
  badge,
}: {
  title: string;
  meta?: string;
  uri?: string;
  badge?: string;
}) {
  const { tokens } = useTheme();
  return (
    <View style={{ borderRadius: tokens.radius.lg, overflow: 'hidden', backgroundColor: tokens.color.surface }}>
      <View style={{ height: 128, backgroundColor: tokens.color.surfaceRaised, overflow: 'hidden' }}>
        {uri ? (
          <Image source={{ uri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
        ) : (
          <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 5 }}>
            {/* Neutral placeholder: stacked plates, no decoration that reads as art */}
            {[26, 34, 42].map((w, i) => (
              <View key={w} style={{ width: w, height: 4, borderRadius: 2, backgroundColor: tokens.color.lineStrong, opacity: 1 - i * 0.18 }} />
            ))}
          </View>
        )}
        <View style={{ position: 'absolute', top: 10, right: 10 }}>
          {badge ? (
            <View style={{ backgroundColor: tokens.color.accent, paddingHorizontal: 8, paddingVertical: 3, borderRadius: tokens.radius.pill }}>
              <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.microSm, color: tokens.color.textInverse }}>{badge}</Text>
            </View>
          ) : null}
        </View>
      </View>
      <View style={{ padding: tokens.space.lg, gap: 2 }}>
        <Body style={{ fontFamily: tokens.fonts.bodySemibold }}>{title}</Body>
        {meta ? <Body dim style={{ fontSize: tokens.type.caption }}>{meta}</Body> : null}
      </View>
    </View>
  );
}

export function ActionCard({ title, subtitle, onPress }: { title: string; subtitle?: string; onPress?: () => void }) {
  const { tokens, direction } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({
        backgroundColor: pressed ? tokens.color.surfaceRaised : tokens.color.surface,
        borderRadius: tokens.radius.lg,
        borderWidth: 1,
        borderColor: tokens.color.line,
        padding: tokens.space.xl,
        flexDirection: dirRow(direction),
        alignItems: 'center',
        gap: tokens.space.lg,
      })}
    >
      <View style={{ flex: 1, gap: 2 }}>
        <Body style={{ fontFamily: tokens.fonts.bodySemibold }}>{title}</Body>
        {subtitle ? <Body dim style={{ fontSize: tokens.type.caption }}>{subtitle}</Body> : null}
      </View>
      <ChevronGlyph size={14} dir="start" />
    </Pressable>
  );
}

export function ExerciseCard({
  name,
  sets,
  reps,
  muscle,
}: {
  name: string;
  sets: number;
  reps: string;
  muscle: string;
}) {
  const { tokens, direction } = useTheme();
  return (
    <View
      style={{
        backgroundColor: tokens.color.surface,
        borderRadius: tokens.radius.md,
        borderWidth: 1,
        borderColor: tokens.color.line,
        padding: tokens.space.lg,
        flexDirection: dirRow(direction),
        alignItems: 'center',
        gap: tokens.space.lg,
      }}
    >
      <View style={{ flex: 1, gap: 4 }}>
        <Body style={{ fontFamily: tokens.fonts.bodySemibold }}>{name}</Body>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <View style={{ backgroundColor: tokens.color.surfaceRaised, paddingHorizontal: 7, paddingVertical: 2, borderRadius: 5 }}>
            <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.microSm, color: tokens.color.textMuted }}>{muscle}</Text>
          </View>
        </View>
      </View>
      <View style={{ alignItems: 'center' }}>
        <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.title, color: tokens.color.text }}>{num(sets)}</Text>
        <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.microSm, color: tokens.color.textDim }}>مجموعات</Text>
      </View>
      <View style={{ alignItems: 'center' }}>
        <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.title, color: tokens.color.text }}>{num(reps)}</Text>
        <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.microSm, color: tokens.color.textDim }}>تكرار</Text>
      </View>
    </View>
  );
}

export function PlanCard({ title, week, done }: { title: string; week: string; done: number }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ backgroundColor: tokens.color.surfaceRaised, borderRadius: tokens.radius.lg, padding: tokens.space.xl, gap: tokens.space.lg }}>
      <View style={{ flexDirection: dirRow(direction), justifyContent: 'space-between', alignItems: 'center' }}>
        <Body style={{ fontFamily: tokens.fonts.bodySemibold }}>{title}</Body>
        <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.caption, color: tokens.color.accent }}>{week}</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 4 }}>
        {Array.from({ length: 7 }).map((_, i) => (
          <View
            key={i}
            style={{
              flex: 1,
              height: 6,
              borderRadius: 3,
              backgroundColor: i < done ? tokens.color.accent : tokens.color.line,
            }}
          />
        ))}
      </View>
      <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.caption, color: tokens.color.textDim }}>
        {num(done)} من {num(7)} حصص مكتملة
      </Text>
    </View>
  );
}

export function CoachCard({ name, quote, initials }: { name: string; quote: string; initials: string }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ backgroundColor: tokens.color.surface, borderRadius: tokens.radius.lg, padding: tokens.space.xl, gap: tokens.space.lg }}>
      <View style={{ flexDirection: dirRow(direction), alignItems: 'center', gap: tokens.space.lg }}>
        <View
          style={{
            width: 36,
            height: 36,
            borderRadius: 18,
            backgroundColor: tokens.color.accentSoft,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.caption, color: tokens.color.accent }}>{initials}</Text>
        </View>
        <Body style={{ fontFamily: tokens.fonts.bodyMedium }}>{name}</Body>
      </View>
      <Body muted style={{ fontSize: tokens.type.label, lineHeight: tokens.type.label * tokens.leading.loose }}>
        {quote}
      </Body>
    </View>
  );
}

export function AlertCard({
  title,
  body,
  tone = 'info',
}: {
  title: string;
  body: string;
  tone?: 'info' | 'warn' | 'danger' | 'success';
}) {
  const { tokens } = useTheme();
  const map = {
    info: { bg: tokens.color.infoSoft, fg: tokens.color.info },
    warn: { bg: tokens.color.warnSoft, fg: tokens.color.warn },
    danger: { bg: tokens.color.dangerSoft, fg: tokens.color.danger },
    success: { bg: tokens.color.successSoft, fg: tokens.color.success },
  }[tone];
  return (
    <View style={{ backgroundColor: map.bg, borderRadius: tokens.radius.md, padding: tokens.space.lg, gap: 4, borderWidth: 1, borderColor: map.bg }}>
      <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.label, color: map.fg }}>{title}</Text>
      <Body muted style={{ fontSize: tokens.type.caption }}>
        {body}
      </Body>
    </View>
  );
}

export function GlassCard({ children }: { children: React.ReactNode }) {
  const { tokens } = useTheme();
  return (
    <View
      style={{
        backgroundColor: tokens.color.surfaceGlass,
        borderRadius: tokens.radius.lg,
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.08)',
        padding: tokens.space.xl,
      }}
    >
      {children}
    </View>
  );
}
