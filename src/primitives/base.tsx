import React from 'react';
import { Text, View, type TextProps, type TextStyle, type ViewProps, type ViewStyle } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { textAlign as dirTextAlign } from '../rtl';

/** Body text in IBM Plex Sans Arabic, aligned to the theme direction. */
export function Body({
  style,
  children,
  muted,
  dim,
  ...rest
}: TextProps & { muted?: boolean; dim?: boolean }) {
  const { tokens, direction } = useTheme();
  return (
    <Text
      {...rest}
      style={[
        {
          fontFamily: tokens.fonts.body,
          fontSize: tokens.type.body,
          lineHeight: tokens.type.body * tokens.leading.normal,
          color: dim ? tokens.color.textDim : muted ? tokens.color.textMuted : tokens.color.text,
          textAlign: dirTextAlign(direction),
          writingDirection: direction,
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

/** Display / numeral text in Alan Sans. Tabular figures keep counters from jittering. */
export function Display({
  style,
  children,
  size = 'title',
  tone = 'text',
  ...rest
}: TextProps & { size?: keyof typeof import('../theme/tokens').type; tone?: 'text' | 'accent' | 'muted' | 'danger' | 'success' | 'inverse' }) {
  const { tokens, direction } = useTheme();
  const toneColor: Record<string, string> = {
    text: tokens.color.text,
    accent: tokens.color.accent,
    muted: tokens.color.textMuted,
    danger: tokens.color.danger,
    success: tokens.color.success,
    inverse: tokens.color.textInverse,
  };
  return (
    <Text
      {...rest}
      style={[
        {
          fontFamily: tokens.fonts.display,
          fontSize: tokens.type[size],

          lineHeight: tokens.type[size] * tokens.leading.tight,
          color: toneColor[tone],
          fontVariant: ['tabular-nums'],
          fontFeatureSettings: '"locl" 0',
          textAlign: dirTextAlign(direction),
          writingDirection: direction,
        },
        style as TextStyle,
      ]}
    >
      {children}
    </Text>
  );
}

/** A bordered surface. The base of every card, tile and panel. */
export function Surface({
  style,
  children,
  inset = false,
  ...rest
}: ViewProps & { inset?: boolean }) {
  const { tokens } = useTheme();
  const base: ViewStyle = {
    backgroundColor: inset ? tokens.color.surfaceSunken : tokens.color.surface,
    borderRadius: tokens.radius.lg,
    borderWidth: tokens.border.hair,
    borderColor: tokens.color.line,
  };
  return (
    <View {...rest} style={[base, style]}>
      {children}
    </View>
  );
}
