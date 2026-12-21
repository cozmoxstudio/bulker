import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { row as dirRow, textAlign as dirTextAlign } from '../rtl';
import { ChevronGlyph } from '../primitives/glyphs';
import { num, ratioIsolate } from '../i18n/format';

export function Tabs({ items, active }: { items: string[]; active: number }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), borderBottomWidth: 1, borderColor: tokens.color.line }}>
      {items.map((it, i) => (
        <View key={it} style={{ flex: 1, alignItems: 'center', paddingBottom: 8, gap: 6 }}>
          <Text style={{ fontFamily: i === active ? tokens.fonts.bodySemibold : tokens.fonts.body, fontSize: tokens.type.caption, color: i === active ? tokens.color.text : tokens.color.textDim }}>
            {it}
          </Text>
          <View style={{ height: 2, alignSelf: 'stretch', backgroundColor: i === active ? tokens.color.accent : 'transparent', borderRadius: 1 }} />
        </View>
      ))}
    </View>
  );
}

export function UnderlineTabs({ items, active }: { items: string[]; active: number }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), gap: tokens.space.xl }}>
      {items.map((it, i) => (
        <View key={it} style={{ paddingBottom: 6, borderBottomWidth: 2, borderColor: i === active ? tokens.color.accent : 'transparent' }}>
          <Text style={{ fontFamily: i === active ? tokens.fonts.bodySemibold : tokens.fonts.body, fontSize: tokens.type.label, color: i === active ? tokens.color.text : tokens.color.textDim }}>
            {it}
          </Text>
        </View>
      ))}
    </View>
  );
}

export function PillTabs({ items, active }: { items: string[]; active: number }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), gap: 6 }}>
      {items.map((it, i) => (
        <View
          key={it}
          style={{
            paddingHorizontal: tokens.space.lg,
            height: 30,
            borderRadius: tokens.radius.pill,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: i === active ? tokens.color.accent : tokens.color.surfaceRaised,
          }}
        >
          <Text style={{ fontFamily: tokens.fonts.bodyMedium, fontSize: tokens.type.caption, color: i === active ? tokens.color.textInverse : tokens.color.textMuted }}>{it}</Text>
        </View>
      ))}
    </View>
  );
}

export function TabBar({ items, active }: { items: string[]; active: number }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), backgroundColor: tokens.color.surface, borderRadius: tokens.radius.md, padding: 3, borderWidth: 1, borderColor: tokens.color.lineSoft }}>
      {items.map((it, i) => (
        <View key={it} style={{ flex: 1, height: 32, borderRadius: tokens.radius.xs, alignItems: 'center', justifyContent: 'center', backgroundColor: i === active ? tokens.color.surfaceRaised : 'transparent' }}>
          <Text style={{ fontFamily: i === active ? tokens.fonts.bodySemibold : tokens.fonts.body, fontSize: tokens.type.caption, color: i === active ? tokens.color.text : tokens.color.textDim }}>{it}</Text>
        </View>
      ))}
    </View>
  );
}

export function SegmentedControl<T extends string>({ options, value }: { options: { value: T; label: string }[]; value: T }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), backgroundColor: tokens.color.surfaceSunken, borderRadius: tokens.radius.pill, padding: 3, borderWidth: 1, borderColor: tokens.color.lineSoft }}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <View key={o.value} style={{ flex: 1, height: 30, borderRadius: tokens.radius.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: active ? tokens.color.accent : 'transparent' }}>
            <Text style={{ fontFamily: tokens.fonts.bodyMedium, fontSize: tokens.type.caption, color: active ? tokens.color.textInverse : tokens.color.textMuted }}>{o.label}</Text>
          </View>
        );
      })}
    </View>
  );
}

export function TabWithBadge({ items, active, badges }: { items: string[]; active: number; badges: (number | null)[] }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), gap: tokens.space.xl }}>
      {items.map((it, i) => (
        <View key={it} style={{ flexDirection: dirRow(direction), alignItems: 'center', gap: 4, paddingBottom: 6, borderBottomWidth: 2, borderColor: i === active ? tokens.color.accent : 'transparent' }}>
          <Text style={{ fontFamily: i === active ? tokens.fonts.bodySemibold : tokens.fonts.body, fontSize: tokens.type.caption, color: i === active ? tokens.color.text : tokens.color.textDim }}>{it}</Text>
          {badges[i] ? (
            <View style={{ minWidth: 16, height: 16, borderRadius: 8, paddingHorizontal: 4, backgroundColor: tokens.color.accent, alignItems: 'center', justifyContent: 'center' }}>
              <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.microSm, color: tokens.color.textInverse }}>{num(badges[i] as number)}</Text>
            </View>
          ) : null}
        </View>
      ))}
    </View>
  );
}

export function NavBar({ title, left, right }: { title: string; left?: React.ReactNode; right?: React.ReactNode }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ height: tokens.size.navBar, flexDirection: dirRow(direction), alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: tokens.space.xl, borderBottomWidth: 1, borderColor: tokens.color.line }}>
      <View style={{ width: 32 }}>{left}</View>
      <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.bodyLg, color: tokens.color.text }}>{title}</Text>
      <View style={{ width: 32, alignItems: 'flex-end' }}>{right}</View>
    </View>
  );
}

export function TopAppBar({ title, subtitle }: { title: string; subtitle?: string }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ paddingHorizontal: tokens.space.xl, paddingVertical: tokens.space.lg, flexDirection: dirRow(direction), alignItems: 'center', justifyContent: 'space-between' }}>
      <View>
        <Text style={{ fontFamily: tokens.fonts.display, fontSize: tokens.type.titleLg, color: tokens.color.text, textAlign: dirTextAlign(direction) }}>{title}</Text>
        {subtitle ? <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.caption, color: tokens.color.textDim, textAlign: dirTextAlign(direction) }}>{subtitle}</Text> : null}
      </View>
    </View>
  );
}

export function BottomTabBar({ items, active }: { items: { label: string; icon: React.ReactNode }[]; active: number }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), height: tokens.size.tabBar, backgroundColor: tokens.color.surface, borderTopWidth: 1, borderColor: tokens.color.line, alignItems: 'center', paddingHorizontal: tokens.space.md }}>
      {items.map((it, i) => (
        <View key={it.label} style={{ flex: 1, alignItems: 'center', gap: 4 }}>
          <View style={{ opacity: i === active ? 1 : 0.45 }}>{it.icon}</View>
          <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.microSm, color: i === active ? tokens.color.accent : tokens.color.textDim }}>{it.label}</Text>
        </View>
      ))}
    </View>
  );
}

export function TabBarItem({ label, icon, active }: { label: string; icon: React.ReactNode; active?: boolean }) {
  const { tokens } = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: 3, opacity: active ? 1 : 0.5 }}>
      {icon}
      <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.microSm, color: active ? tokens.color.accent : tokens.color.textDim }}>{label}</Text>
    </View>
  );
}

export function Breadcrumb({ parts }: { parts: string[] }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), alignItems: 'center', gap: 6 }}>
      {parts.map((p, i) => (
        <View key={p} style={{ flexDirection: dirRow(direction), alignItems: 'center', gap: 6 }}>
          <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.micro, color: i === parts.length - 1 ? tokens.color.text : tokens.color.textDim }}>{p}</Text>
          {i < parts.length - 1 ? <ChevronGlyph size={9} dir="start" color={tokens.color.textDim} /> : null}
        </View>
      ))}
    </View>
  );
}

export function Pagination({ page, pages }: { page: number; pages: number }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), alignItems: 'center', gap: 6 }}>
      <View style={{ width: 28, height: 28, borderRadius: 8, borderWidth: 1, borderColor: tokens.color.line, alignItems: 'center', justifyContent: 'center' }}>
        <ChevronGlyph size={12} dir="start" thickness={1.6} />
      </View>
      {Array.from({ length: pages }).map((_, i) => (
        <View key={i} style={{ width: 28, height: 28, borderRadius: 8, alignItems: 'center', justifyContent: 'center', backgroundColor: i === page ? tokens.color.accent : 'transparent' }}>
          <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.micro, color: i === page ? tokens.color.textInverse : tokens.color.textMuted }}>{num(i + 1)}</Text>
        </View>
      ))}
      <View style={{ width: 28, height: 28, borderRadius: 8, borderWidth: 1, borderColor: tokens.color.line, alignItems: 'center', justifyContent: 'center' }}>
        <ChevronGlyph size={12} dir="end" thickness={1.6} />
      </View>
    </View>
  );
}

export function StepHeader({ step, total, title }: { step: number; total: number; title: string }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: dirRow(direction), justifyContent: 'space-between' }}>
        <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.body, color: tokens.color.text }}>{title}</Text>
        <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.caption, color: tokens.color.textDim }}>
          {ratioIsolate(num(step), num(total))}
        </Text>
      </View>
      <View style={{ flexDirection: dirRow(direction), height: 3, borderRadius: 2, backgroundColor: tokens.color.line, overflow: 'hidden' }}>
        <View style={{ width: `${(step / total) * 100}%`, backgroundColor: tokens.color.accent }} />
      </View>
    </View>
  );
}
