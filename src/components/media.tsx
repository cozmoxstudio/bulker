import React from 'react';
import { Pressable, View, Text, Image } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { row as dirRow, textAlign as dirTextAlign } from '../rtl';
import { PlusGlyph, CloseGlyph } from '../primitives/glyphs';

/** Neutral placeholder when there is no image yet: stacked plates, never decoration. */
function PlatePlaceholder({ size = 18 }: { size?: number }) {
  const { tokens } = useTheme();
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', gap: 3 }}>
      {[size * 0.6, size * 0.8, size].map((w, i) => (
        <View key={w} style={{ width: w, height: 3, borderRadius: 1.5, backgroundColor: tokens.color.lineStrong, opacity: 1 - i * 0.15 }} />
      ))}
    </View>
  );
}

export function MediaTile({ uri, selected, badge }: { uri?: string; selected?: boolean; badge?: string }) {
  const { tokens } = useTheme();
  return (
    <View style={{ flex: 1, aspectRatio: 1, borderRadius: tokens.radius.md, overflow: 'hidden', backgroundColor: tokens.color.surfaceRaised }}>
      {uri ? (
        <Image source={{ uri }} style={{ width: '100%', height: '100%' }} />
      ) : (
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <PlatePlaceholder />
        </View>
      )}
      {selected ? (
        <View style={{ position: 'absolute', top: 6, right: 6, width: 18, height: 18, borderRadius: 9, backgroundColor: tokens.color.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: tokens.color.textInverse, fontSize: tokens.type.microSm }}>✓</Text>
        </View>
      ) : null}
      {badge ? (
        <View style={{ position: 'absolute', bottom: 6, left: 6, backgroundColor: tokens.color.overlay, paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 }}>
          <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.microSm, color: tokens.color.text }}>{badge}</Text>
        </View>
      ) : null}
    </View>
  );
}

export function UploadTile({ label }: { label?: string }) {
  const { tokens } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      style={{
        flex: 1,
        aspectRatio: 1,
        borderRadius: tokens.radius.md,
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: tokens.color.lineStrong,
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
      }}
    >
      <PlusGlyph size={14} color={tokens.color.textMuted} />
      {label ? <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.microSm, color: tokens.color.textDim }}>{label}</Text> : null}
    </Pressable>
  );
}

export function MediaPickerGrid({ count = 5, selected = 2 }: { count?: number; selected?: number }) {
  const cells = count + 1;
  const rows = Math.ceil(cells / 3);
  return (
    <View style={{ gap: 6 }}>
      {Array.from({ length: rows }).map((_, r) => (
        <View key={r} style={{ flexDirection: 'row', gap: 6 }}>
          {Array.from({ length: 3 }).map((_, c) => {
            const i = r * 3 + c;
            if (i > count) return <View key={c} style={{ flex: 1 }} />;
            if (i === count) return <UploadTile key={c} />;
            return <MediaTile key={c} selected={i < selected} />;
          })}
        </View>
      ))}
    </View>
  );
}

export function PhotoStrip({ count = 3, onAdd }: { count?: number; onAdd?: boolean }) {
  const { tokens } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {Array.from({ length: count }).map((_, i) => (
        <View key={i} style={{ width: 58, height: 58, borderRadius: tokens.radius.sm, overflow: 'hidden', backgroundColor: tokens.color.surfaceRaised, alignItems: 'center', justifyContent: 'center' }}>
          <PlatePlaceholder size={14} />
          <View style={{ position: 'absolute', top: 2, right: 2, width: 14, height: 14, borderRadius: 7, backgroundColor: tokens.color.overlay, alignItems: 'center', justifyContent: 'center' }}>
            <CloseGlyph size={7} color={tokens.color.text} />
          </View>
        </View>
      ))}
      {onAdd ? (
        <View style={{ width: 58, height: 58, borderRadius: tokens.radius.sm, borderWidth: 1, borderStyle: 'dashed', borderColor: tokens.color.lineStrong, alignItems: 'center', justifyContent: 'center' }}>
          <PlusGlyph size={12} color={tokens.color.textMuted} />
        </View>
      ) : null}
    </View>
  );
}

export function VideoThumb({ duration, title }: { duration: string; title?: string }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ borderRadius: tokens.radius.md, overflow: 'hidden', backgroundColor: tokens.color.surfaceRaised }}>
      <View style={{ height: 96, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ width: 34, height: 34, borderRadius: 17, backgroundColor: tokens.color.overlay, alignItems: 'center', justifyContent: 'center' }}>
          <View
            style={{
              width: 0,
              height: 0,
              borderTopWidth: 6,
              borderBottomWidth: 6,
              borderLeftWidth: 9,
              borderTopColor: 'transparent',
              borderBottomColor: 'transparent',
              borderLeftColor: tokens.color.text,
              marginLeft: 3,
            }}
          />
        </View>
        <View style={{ position: 'absolute', bottom: 6, left: 6, backgroundColor: tokens.color.overlay, paddingHorizontal: 5, paddingVertical: 1, borderRadius: 3 }}>
          <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.microSm, color: tokens.color.text }}>{duration}</Text>
        </View>
      </View>
      {title ? (
        <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.micro, color: tokens.color.textMuted, padding: 8, textAlign: dirTextAlign(direction) }}>
          {title}
        </Text>
      ) : null}
    </View>
  );
}

export function FileRow({ name, size, kind }: { name: string; size: string; kind: string }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), alignItems: 'center', gap: tokens.space.lg, paddingVertical: tokens.space.md }}>
      <View style={{ width: 34, height: 34, borderRadius: tokens.radius.xs, backgroundColor: tokens.color.surfaceRaised, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.microSm, color: tokens.color.accent }}>{kind}</Text>
      </View>
      <View style={{ flex: 1 }}>
        <Text style={{ fontFamily: tokens.fonts.bodyMedium, fontSize: tokens.type.caption, color: tokens.color.text, textAlign: dirTextAlign(direction) }}>{name}</Text>
        <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.microSm, color: tokens.color.textDim, textAlign: dirTextAlign(direction) }}>{size}</Text>
      </View>
    </View>
  );
}
