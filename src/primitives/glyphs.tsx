import React from 'react';
import { View } from 'react-native';
import { useTokens } from '../theme/ThemeProvider';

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
  const rot = dir === 'end' ? '-45deg' : dir === 'start' ? '135deg' : dir === 'up' ? '45deg' : '-135deg';
  const ink = color ?? c.textMuted;
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', transform: [{ rotate: rot }] }}>
      <View style={[bar(size * 0.6, thickness, ink, '45deg'), { position: 'absolute', marginLeft: -size * 0.16, marginTop: size * 0.14 }]} />
      <View style={[bar(size * 0.6, thickness, ink, '-45deg'), { position: 'absolute', marginLeft: size * 0.16, marginTop: size * 0.14 }]} />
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
