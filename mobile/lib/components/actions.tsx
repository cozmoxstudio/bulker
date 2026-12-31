import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  View,
  Text,
  type PressableProps,
  type ViewStyle,
  type StyleProp,
} from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { row as dirRow } from '../rtl';
import { ChevronGlyph } from '../primitives/glyphs';

export type ButtonSize = 'sm' | 'md' | 'lg';
export type ButtonTone = 'primary' | 'secondary' | 'ghost' | 'outline' | 'danger';

export interface ButtonProps extends Omit<PressableProps, 'children'> {
  label: string;
  size?: ButtonSize;
  tone?: ButtonTone;
  icon?: React.ReactNode;
  iconEnd?: React.ReactNode;
  fullWidth?: boolean;
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}

const heights: Record<ButtonSize, number> = { sm: 44, md: 44, lg: 48 };
const fontSizes: Record<ButtonSize, number> = { sm: 12, md: 14, lg: 16 };
const padX: Record<ButtonSize, number> = { sm: 14, md: 16, lg: 20 };

function useButtonSkin(tone: ButtonTone, pressed: boolean) {
  const { tokens } = useTheme();
  const c = tokens.color;
  switch (tone) {
    case 'primary':
      return { bg: pressed ? c.accentPressed : c.accent, fg: c.textInverse, borderColor: 'transparent', borderWidth: 0 };
    case 'secondary':
      return { bg: pressed ? c.surfaceSunken : c.surfaceRaised, fg: c.text, borderColor: c.line, borderWidth: 1 };
    case 'outline':
      return { bg: pressed ? c.accentSoft : 'transparent', fg: c.accent, borderColor: c.accentLine, borderWidth: 1.5 };
    case 'danger':
      return { bg: pressed ? 'rgba(255,90,95,0.24)' : c.dangerSoft, fg: c.dangerText, borderColor: 'rgba(255,90,95,0.36)', borderWidth: 1 };
    case 'ghost':
    default:
      return { bg: pressed ? c.surfaceRaised : 'transparent', fg: c.textMuted, borderColor: 'transparent', borderWidth: 0 };
  }
}

function ButtonBase({
  label,
  size = 'md',
  tone = 'primary',
  icon,
  iconEnd,
  fullWidth,
  loading,
  disabled,
  style,
  onPressIn,
  onPressOut,
  ...rest
}: ButtonProps) {
  const { tokens, direction } = useTheme();
  const [pressed, setPressed] = React.useState(false);
  const skin = useButtonSkin(tone, pressed);
  const inert = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!inert, busy: !!loading }}
      disabled={inert}
      onPressIn={(e) => {
        setPressed(true);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        setPressed(false);
        onPressOut?.(e);
      }}
      {...rest}
      style={[
        {
          height: heights[size],
          paddingHorizontal: padX[size],
          borderRadius: tokens.radius.pill,
          /* disabled keeps the button's shape and loses its fill: a hollow outline
             with a dim label still reads as a control that is not ready yet */
          backgroundColor: inert ? 'transparent' : skin.bg,
          borderWidth: inert ? 1 : skin.borderWidth,
          borderColor: inert ? tokens.color.line : skin.borderColor,
          minWidth: size === 'sm' ? 84 : undefined,
          flexDirection: dirRow(direction),
          alignItems: 'center',
          justifyContent: 'center',
          gap: tokens.space.md,
          opacity: inert ? 0.6 : 1,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
          transform: [{ scale: pressed && !inert ? 0.975 : 1 }],
        },
        style,
      ]}
    >
      {loading ? <ActivityIndicator size="small" color={skin.fg} /> : icon}
      <Text
        numberOfLines={1}
        style={{
          fontFamily: tokens.fonts.bodySemibold,
          fontSize: fontSizes[size],
          color: inert ? tokens.color.textDim : skin.fg,
          writingDirection: direction,
        }}
      >
        {label}
      </Text>
      {iconEnd}
    </Pressable>
  );
}

export function PrimaryButton(props: Omit<ButtonProps, 'tone'>) {
  return <ButtonBase tone="primary" {...props} />;
}

export function SecondaryButton(props: Omit<ButtonProps, 'tone'>) {
  return <ButtonBase tone="secondary" {...props} />;
}

export function GhostButton(props: Omit<ButtonProps, 'tone'>) {
  return <ButtonBase tone="ghost" {...props} />;
}

export function OutlineButton(props: Omit<ButtonProps, 'tone'>) {
  return <ButtonBase tone="outline" {...props} />;
}

export function DangerButton(props: Omit<ButtonProps, 'tone'>) {
  return <ButtonBase tone="danger" {...props} />;
}

export function LoadingButton(props: Omit<ButtonProps, 'tone'>) {
  return <ButtonBase tone="primary" loading {...props} />;
}

/** Compact label inside a rounded pill, used for quick filters. */
export function PillButton({
  label,
  selected = false,
  onPress,
  icon,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: React.ReactNode;
}) {
  const { tokens, direction } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => ({
        height: 30,
        paddingHorizontal: tokens.space.lg,
        borderRadius: tokens.radius.pill,
        backgroundColor: selected ? tokens.color.accent : tokens.color.surfaceRaised,
        borderWidth: 1,
        borderColor: selected ? tokens.color.accent : tokens.color.line,
        flexDirection: dirRow(direction),
        alignItems: 'center',
        gap: tokens.space.xs,
        opacity: pressed ? 0.8 : 1,
      })}
    >
      {icon}
      <Text
        style={{
          fontFamily: tokens.fonts.bodyMedium,
          fontSize: tokens.type.caption,
          color: selected ? tokens.color.textInverse : tokens.color.textMuted,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/** Square icon-only button. `label` is required for screen readers. */
export function IconButton({
  label,
  icon,
  size = 'md',
  tone = 'secondary',
  disabled,
  onPress,
  testID,
}: {
  label: string;
  icon: React.ReactNode;
  size?: ButtonSize;
  tone?: ButtonTone;
  disabled?: boolean;
  onPress?: () => void;
  testID?: string;
}) {
  const { tokens } = useTheme();
  const dim = heights[size];
  const skin = useButtonSkin(tone, false);
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      // the visible disc can be 32px; the target never drops under 44px
      hitSlop={Math.max(0, Math.ceil((44 - dim) / 2))}
      style={({ pressed }) => ({
        width: dim,
        height: dim,
        borderRadius: dim / 2,
        backgroundColor: pressed ? tokens.color.surfaceSunken : skin.bg,
        borderWidth: skin.borderWidth,
        borderColor: skin.borderColor,
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled ? 0.4 : 1,
      })}
    >
      {icon}
    </Pressable>
  );
}

/** Floating action button, bottom-end of the screen. */
export function FAB({
  icon,
  label,
  onPress,
  extended = false,
}: {
  icon: React.ReactNode;
  label: string;
  onPress?: () => void;
  extended?: boolean;
}) {
  const { tokens, direction } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => ({
        height: 56,
        minWidth: 56,
        paddingHorizontal: extended ? tokens.space.xxl : 0,
        borderRadius: tokens.radius.pill,
        backgroundColor: pressed ? tokens.color.accentPressed : tokens.color.accent,
        flexDirection: dirRow(direction),
        alignItems: 'center',
        justifyContent: 'center',
        gap: tokens.space.md,
        ...tokens.elevation.glow,
        alignSelf: 'flex-start',
      })}
    >
      {icon}
      {extended ? (
        <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.body, color: tokens.color.textInverse }}>{label}</Text>
      ) : null}
    </Pressable>
  );
}

/** Primary action with a hinged secondary menu. */
export function SplitButton({
  label,
  menuLabel = 'خيارات',
  onPress,
  onMenuPress,
}: {
  label: string;
  menuLabel?: string;
  onPress?: () => void;
  onMenuPress?: () => void;
}) {
  const { tokens, direction } = useTheme();
  return (
    <View
      style={{
        flexDirection: dirRow(direction),
        height: heights.md,
        borderRadius: tokens.radius.pill,
        overflow: 'hidden',
        backgroundColor: tokens.color.accent,
        alignSelf: 'flex-start',
      }}
    >
      <Pressable
        onPress={onPress}
        style={({ pressed }) => ({
          paddingHorizontal: tokens.space.xl,
          justifyContent: 'center',
          backgroundColor: pressed ? tokens.color.accentPressed : 'transparent',
        })}
      >
        <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.body, color: tokens.color.textInverse }}>{label}</Text>
      </Pressable>
      <View style={{ width: 1, backgroundColor: 'rgba(7,9,16,0.18)' }} />
      <Pressable
        accessibilityLabel={menuLabel}
        onPress={onMenuPress}
        style={({ pressed }) => ({
          width: 40,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: pressed ? tokens.color.accentPressed : 'transparent',
        })}
      >
        <ChevronGlyph size={14} color={tokens.color.textInverse} dir="down" thickness={2.5} />
      </Pressable>
    </View>
  );
}

/** Text-only action. */
/** Text-only action. No underline: in Arabic it cuts through the descenders
 *  and the word stops reading cleanly at small sizes. */
export function LinkButton({ label, onPress, tone = 'accent' }: { label: string; onPress?: () => void; tone?: 'accent' | 'muted' | 'danger' }) {
  const { tokens, direction } = useTheme();
  const fg = tone === 'accent' ? tokens.color.accent : tone === 'danger' ? tokens.color.danger : tokens.color.textMuted;
  return (
    <Pressable accessibilityRole="link" onPress={onPress} style={({ pressed }) => ({ opacity: pressed ? 0.65 : 1 })}>
      <Text
        style={{
          fontFamily: tokens.fonts.bodyMedium,
          fontSize: tokens.type.body,
          color: fg,
          writingDirection: direction,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

/** Horizontal run of buttons sharing one frame. */
export function ButtonGroup({
  children,
  vertical = false,
  fullWidth = false,
}: {
  children: React.ReactNode;
  vertical?: boolean;
  fullWidth?: boolean;
}) {
  const { tokens, direction } = useTheme();
  return (
    <View
      style={{
        flexDirection: vertical ? 'column' : dirRow(direction),
        gap: tokens.space.md,
        alignItems: vertical ? 'stretch' : 'center',
        alignSelf: fullWidth ? 'stretch' : 'flex-start',
      }}
    >
      {children}
    </View>
  );
}
