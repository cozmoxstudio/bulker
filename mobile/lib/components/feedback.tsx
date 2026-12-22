import React from 'react';
import { View, Text, ActivityIndicator, Pressable } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { row as dirRow, textAlign as dirTextAlign } from '../rtl';
import { SearchGlyph, PlusGlyph, CheckGlyph } from '../primitives/glyphs';
import { num } from '../i18n/format';

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: string }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: tokens.space.md, paddingVertical: tokens.space.xxl }}>
      <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: tokens.color.surfaceRaised, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ gap: 3, alignItems: 'center' }}>
          {[14, 20, 10].map((w) => (
            <View key={w} style={{ width: w, height: 2.5, borderRadius: 2, backgroundColor: tokens.color.lineStrong }} />
          ))}
        </View>
      </View>
      <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.body, color: tokens.color.text, textAlign: 'center' }}>{title}</Text>
      {body ? (
        <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.caption, color: tokens.color.textDim, textAlign: 'center', lineHeight: tokens.type.caption * tokens.leading.snug, maxWidth: 240 }}>{body}</Text>
      ) : null}
      {action ? (
        <View style={{ height: 34, paddingHorizontal: tokens.space.xl, borderRadius: tokens.radius.pill, backgroundColor: tokens.color.accent, alignItems: 'center', justifyContent: 'center', marginTop: 4 }}>
          <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.caption, color: tokens.color.textInverse }}>{action}</Text>
        </View>
      ) : null}
    </View>
  );
}

export function ErrorState({ title = 'حصلت مشكلة', body, retry = 'جرب تاني' }: { title?: string; body?: string; retry?: string }) {
  const { tokens } = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: tokens.space.md, paddingVertical: tokens.space.xxl }}>
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: tokens.color.dangerSoft, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: tokens.fonts.bodyBold, fontSize: tokens.type.body, color: tokens.color.danger }}>!</Text>
      </View>
      <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.body, color: tokens.color.text }}>{title}</Text>
      {body ? <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.caption, color: tokens.color.textDim, textAlign: 'center', maxWidth: 230 }}>{body}</Text> : null}
      <View style={{ height: 32, paddingHorizontal: tokens.space.lg, borderRadius: tokens.radius.pill, borderWidth: 1, borderColor: tokens.color.line, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: tokens.fonts.bodyMedium, fontSize: tokens.type.caption, color: tokens.color.textMuted }}>{retry}</Text>
      </View>
    </View>
  );
}

export function Skeleton({ width = '100%', height = 12, radius = 6 }: { width?: number | string; height?: number; radius?: number }) {
  const { tokens } = useTheme();
  return <View style={{ width: width as never, height, borderRadius: radius, backgroundColor: tokens.color.surfaceRaised }} />;
}

export function SkeletonCard() {
  const { tokens } = useTheme();
  return (
    <View style={{ backgroundColor: tokens.color.surface, borderRadius: tokens.radius.lg, padding: tokens.space.xl, gap: 10, borderWidth: 1, borderColor: tokens.color.line }}>
      <Skeleton width="55%" height={14} />
      <Skeleton width="35%" height={10} />
      <View style={{ height: 46, borderRadius: tokens.radius.sm, backgroundColor: tokens.color.surfaceRaised, marginTop: 4 }} />
    </View>
  );
}

export function SkeletonList({ rows = 3 }: { rows?: number }) {
  const { tokens } = useTheme();
  return (
    <View style={{ gap: tokens.space.lg }}>
      {Array.from({ length: rows }).map((_, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: tokens.space.lg }}>
          <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: tokens.color.surfaceRaised }} />
          <View style={{ flex: 1, gap: 6 }}>
            <Skeleton width="60%" height={10} />
            <Skeleton width="35%" height={8} />
          </View>
        </View>
      ))}
    </View>
  );
}

export function Spinner({ size = 'small' }: { size?: 'small' | 'large' }) {
  const { tokens } = useTheme();
  return <ActivityIndicator size={size} color={tokens.color.accent} />;
}

export function DotsLoader() {
  const { tokens } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 5, alignItems: 'center' }}>
      {[1, 0.6, 0.3].map((o, i) => (
        <View key={i} style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: tokens.color.accent, opacity: o }} />
      ))}
    </View>
  );
}

export function PulseLoader({ size = 56 }: { size?: number }) {
  const { tokens } = useTheme();
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ position: 'absolute', width: size, height: size, borderRadius: size / 2, borderWidth: 2, borderColor: tokens.color.accentLine }} />
      <View style={{ width: size * 0.45, height: size * 0.45, borderRadius: size, backgroundColor: tokens.color.accent, opacity: 0.85 }} />
    </View>
  );
}

export function SearchField({ placeholder = 'ابحث', value }: { placeholder?: string; value?: string }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ height: 40, borderRadius: tokens.radius.md, backgroundColor: tokens.color.surfaceSunken, borderWidth: 1, borderColor: tokens.color.line, flexDirection: dirRow(direction), alignItems: 'center', paddingHorizontal: tokens.space.lg, gap: tokens.space.md }}>
      <SearchGlyph size={14} />
      <Text style={{ flex: 1, fontFamily: tokens.fonts.body, fontSize: tokens.type.body, color: value ? tokens.color.text : tokens.color.textDim, textAlign: dirTextAlign(direction) }}>
        {value ?? placeholder}
      </Text>
    </View>
  );
}

export function SearchSuggestions({ items }: { items: string[] }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ backgroundColor: tokens.color.surfaceRaised, borderRadius: tokens.radius.md, overflow: 'hidden', borderWidth: 1, borderColor: tokens.color.line }}>
      {items.map((it, i) => (
        <View key={it} style={{ flexDirection: dirRow(direction), alignItems: 'center', gap: tokens.space.md, paddingHorizontal: tokens.space.lg, paddingVertical: tokens.space.md, borderTopWidth: i === 0 ? 0 : 1, borderColor: tokens.color.lineSoft }}>
          <SearchGlyph size={11} />
          <Text style={{ flex: 1, fontFamily: tokens.fonts.body, fontSize: tokens.type.caption, color: tokens.color.textMuted, textAlign: dirTextAlign(direction) }}>{it}</Text>
        </View>
      ))}
    </View>
  );
}

export function FilterChipRow({ filters }: { filters: { label: string; active?: boolean; count?: number }[] }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), gap: 6, flexWrap: 'wrap' }}>
      {filters.map((f) => (
        <View
          key={f.label}
          style={{
            height: 30,
            paddingHorizontal: tokens.space.lg,
            borderRadius: tokens.radius.pill,
            flexDirection: dirRow(direction),
            alignItems: 'center',
            gap: 5,
            backgroundColor: f.active ? tokens.color.accentSoft : tokens.color.surfaceSunken,
            borderWidth: 1,
            borderColor: f.active ? tokens.color.accentLine : tokens.color.lineSoft,
          }}
        >
          <Text style={{ fontFamily: tokens.fonts.bodyMedium, fontSize: tokens.type.micro, color: f.active ? tokens.color.accent : tokens.color.textMuted }}>{f.label}</Text>
          {f.count !== undefined ? (
            <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.microSm, color: f.active ? tokens.color.accent : tokens.color.textDim }}>{num(f.count)}</Text>
          ) : null}
        </View>
      ))}
    </View>
  );
}

export function FilterBar({ count }: { count: number }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), alignItems: 'center', justifyContent: 'space-between', backgroundColor: tokens.color.surface, borderRadius: tokens.radius.sm, paddingHorizontal: tokens.space.lg, height: 40 }}>
      <View style={{ flexDirection: dirRow(direction), alignItems: 'center', gap: 6 }}>
        <View style={{ width: 3, height: 3, borderRadius: 2, backgroundColor: tokens.color.accent }} />
        <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.caption, color: tokens.color.textMuted }}>
          {num(count)} نتيجة
        </Text>
      </View>
      <Text style={{ fontFamily: tokens.fonts.bodyMedium, fontSize: tokens.type.micro, color: tokens.color.accent }}>ترتيب</Text>
    </View>
  );
}

export function FilterSheet({ groups }: { groups: { title: string; options: { label: string; selected?: boolean }[] }[] }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ gap: tokens.space.lg }}>
      {groups.map((g) => (
        <View key={g.title} style={{ gap: 8 }}>
          <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.caption, color: tokens.color.text, textAlign: dirTextAlign(direction) }}>{g.title}</Text>
          <View style={{ flexDirection: dirRow(direction), gap: 6, flexWrap: 'wrap' }}>
            {g.options.map((o) => (
              <View
                key={o.label}
                style={{
                  paddingHorizontal: tokens.space.lg,
                  height: 28,
                  borderRadius: tokens.radius.pill,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: o.selected ? tokens.color.accent : tokens.color.surfaceSunken,
                }}
              >
                <Text style={{ fontFamily: tokens.fonts.bodyMedium, fontSize: tokens.type.micro, color: o.selected ? tokens.color.textInverse : tokens.color.textMuted }}>{o.label}</Text>
              </View>
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

export function SortControl({ options, active }: { options: string[]; active: number }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ gap: 2 }}>
      {options.map((o, i) => (
        <View key={o} style={{ flexDirection: dirRow(direction), alignItems: 'center', gap: tokens.space.md, paddingVertical: 7 }}>
          <View style={{ width: 14, height: 14, borderRadius: 7, borderWidth: i === active ? 4.5 : 1.5, borderColor: i === active ? tokens.color.accent : tokens.color.lineStrong }} />
          <Text style={{ fontFamily: i === active ? tokens.fonts.bodyMedium : tokens.fonts.body, fontSize: tokens.type.caption, color: i === active ? tokens.color.text : tokens.color.textMuted }}>{o}</Text>
        </View>
      ))}
    </View>
  );
}

export function NoResults({ query }: { query: string }) {
  const { tokens } = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: 8, paddingVertical: tokens.space.xxl }}>
      <SearchGlyph size={22} color={tokens.color.lineStrong} />
      <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.caption, color: tokens.color.text }}>مفيش نتايج لـ «{query}»</Text>
      <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.micro, color: tokens.color.textDim }}>جرب كلمة تانية أو شيل فلتر</Text>
    </View>
  );
}

export function LoadMoreRow({ loading = true }: { loading?: boolean }) {
  const { tokens, direction } = useTheme();
  return (
    <Pressable style={{ flexDirection: dirRow(direction), alignItems: 'center', justifyContent: 'center', gap: 8, height: 44 }}>
      {loading ? (
        <View style={{ width: 16, height: 16 }}>
          <ActivityIndicator size="small" color={tokens.color.textMuted} />
        </View>
      ) : (
        <PlusGlyph size={12} color={tokens.color.textMuted} />
      )}
      <Text style={{ fontFamily: tokens.fonts.bodyMedium, fontSize: tokens.type.micro, color: tokens.color.textDim }}>
        {loading ? 'بيحمّل…' : 'حمّل أكتر'}
      </Text>
    </Pressable>
  );
}

export function SuccessCheck({ label }: { label?: string }) {
  const { tokens } = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: 8 }}>
      <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: tokens.color.successSoft, alignItems: 'center', justifyContent: 'center' }}>
        <CheckGlyph size={22} color={tokens.color.success} thickness={3} />
      </View>
      {label ? <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.caption, color: tokens.color.text }}>{label}</Text> : null}
    </View>
  );
}
