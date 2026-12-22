import React from 'react';
import { View } from 'react-native';
import { useTokens, useTheme } from '../theme/ThemeProvider';

/**
 * Dependency-free glyphs drawn from Views, so the library carries no icon font.
 * Each takes a size and a colour and stays crisp at any scale.
 */
export interface GlyphProps {
  size?: number;
  color?: string;
  thickness?: number;
}

const bar = (length: number, thickness: number, color: string, rotate: string) => ({
  width: length,
  height: thickness,
  borderRadius: thickness,
  backgroundColor: color,
  transform: [{ rotate }],
});

export function PlusGlyph({ size = 16, color, thickness = 2 }: GlyphProps) {
  const { color: c } = useTokens();
  const ink = color ?? c.text;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={[bar(size, thickness, ink, '0deg'), { position: 'absolute' }]} />
      <View style={[bar(size, thickness, ink, '90deg'), { position: 'absolute' }]} />
    </View>
  );
}

export function MinusGlyph({ size = 16, color, thickness = 2 }: GlyphProps) {
  const { color: c } = useTokens();
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={bar(size, thickness, color ?? c.text, '0deg')} />
    </View>
  );
}

export function CheckGlyph({ size = 16, color, thickness = 2.5 }: GlyphProps) {
  const { color: c } = useTokens();
  const ink = color ?? c.textInverse;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={[bar(size * 0.42, thickness, ink, '45deg'), { marginTop: size * 0.22, marginLeft: -size * 0.14 }]} />
      <View style={[bar(size * 0.78, thickness, ink, '-48deg'), { position: 'absolute', marginTop: -size * 0.06, marginLeft: size * 0.2 }]} />
    </View>
  );
}

export function ChevronGlyph({ size = 16, color, thickness = 2, dir = 'end' }: GlyphProps & { dir?: 'start' | 'end' | 'up' | 'down' }) {
  const { color: c } = useTokens();
  // A chevron is one corner: two borders of a square, rotated. Two crossing
  // bars came out as a plus at small sizes, which is why nav icons all looked
  // like the same glyph.
  const rot = dir === 'end' ? '45deg' : dir === 'start' ? '225deg' : dir === 'up' ? '-45deg' : '135deg';
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View
        style={{
          width: size * 0.5,
          height: size * 0.5,
          borderTopWidth: thickness,
          borderRightWidth: thickness,
          borderColor: color ?? c.textMuted,
          transform: [{ rotate: rot }],
        }}
      />
    </View>
  );
}

export function CloseGlyph({ size = 16, color, thickness = 2 }: GlyphProps) {
  const { color: c } = useTokens();
  const ink = color ?? c.text;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={[bar(size, thickness, ink, '45deg'), { position: 'absolute' }]} />
      <View style={[bar(size, thickness, ink, '-45deg'), { position: 'absolute' }]} />
    </View>
  );
}

export function SearchGlyph({ size = 16, color, thickness = 2 }: GlyphProps) {
  const { color: c } = useTokens();
  const ink = color ?? c.textDim;
  return (
    <View style={{ width: size, height: size }}>
      <View style={{ width: size * 0.68, height: size * 0.68, borderRadius: size, borderWidth: thickness, borderColor: ink }} />
      <View style={[bar(size * 0.34, thickness, ink, '-45deg'), { position: 'absolute', right: 0, bottom: size * 0.06 }]} />
    </View>
  );
}

/* ---- navigation glyphs, drawn from Views like the rest ---- */

export function HomeGlyph({ size = 16, color }: GlyphProps) {
  const { color: c } = useTokens();
  const ink = color ?? c.textMuted;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: size * 0.62, height: size * 0.55, borderWidth: 1.6, borderColor: ink, borderBottomLeftRadius: 2, borderBottomRightRadius: 2, marginTop: size * 0.22 }} />
      <View style={{ position: 'absolute', top: 0, width: size * 0.46, height: size * 0.46, borderLeftWidth: 1.6, borderTopWidth: 1.6, borderColor: ink, transform: [{ rotate: '45deg' }], marginTop: size * 0.14 }} />
    </View>
  );
}

export function PlanGlyph({ size = 16, color }: GlyphProps) {
  const { color: c } = useTokens();
  const ink = color ?? c.textMuted;
  return (
    <View style={{ width: size, height: size, justifyContent: 'center', gap: size * 0.18 }}>
      {[1, 0.8, 1, 0.65].map((w, i) => (
        <View key={i} style={{ width: size * w, height: 1.8, borderRadius: 1, backgroundColor: ink }} />
      ))}
    </View>
  );
}

export function ProgressGlyph({ size = 16, color }: GlyphProps) {
  const { color: c } = useTokens();
  const ink = color ?? c.textMuted;
  return (
    <View style={{ width: size, height: size, flexDirection: 'row', alignItems: 'flex-end', gap: size * 0.14 }}>
      {[0.45, 0.75, 1].map((h, i) => (
        <View key={i} style={{ width: size * 0.2, height: size * h, borderRadius: 1.5, backgroundColor: ink }} />
      ))}
    </View>
  );
}

export function SettingsGlyph({ size = 16, color }: GlyphProps) {
  const { color: c } = useTokens();
  const ink = color ?? c.textMuted;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: size * 0.86, height: size * 0.86, borderRadius: size * 0.22, borderWidth: 1.6, borderColor: ink }} />
      <View style={{ position: 'absolute', width: size * 0.3, height: size * 0.3, borderRadius: size, borderWidth: 1.6, borderColor: ink }} />
    </View>
  );
}

export function UserGlyph({ size = 16, color }: GlyphProps) {
  const { color: c } = useTokens();
  const ink = color ?? c.textMuted;
  return (
    <View style={{ width: size, height: size, alignItems: 'center' }}>
      <View style={{ width: size * 0.38, height: size * 0.38, borderRadius: size, borderWidth: 1.6, borderColor: ink, marginTop: size * 0.04 }} />
      <View style={{ width: size * 0.72, height: size * 0.36, borderTopLeftRadius: size * 0.36, borderTopRightRadius: size * 0.36, borderWidth: 1.6, borderBottomWidth: 0, borderColor: ink, marginTop: size * 0.08 }} />
    </View>
  );
}

export function BackGlyph({ size = 16, color }: GlyphProps) {
  const { tokens, direction } = useTheme();
  return <ChevronGlyph size={size} color={color ?? tokens.color.text} dir={direction === 'rtl' ? 'end' : 'start'} />;
}

export function DumbbellGlyph({ size = 16, color }: GlyphProps) {
  const { color: c } = useTokens();
  const ink = color ?? c.textMuted;
  return (
    <View style={{ width: size, height: size, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: size * 0.08 }}>
      <View style={{ width: size * 0.14, height: size * 0.62, borderRadius: 2, backgroundColor: ink }} />
      <View style={{ width: size * 0.34, height: size * 0.18, borderRadius: 2, backgroundColor: ink }} />
      <View style={{ width: size * 0.14, height: size * 0.62, borderRadius: 2, backgroundColor: ink }} />
    </View>
  );
}
