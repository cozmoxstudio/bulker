import React from 'react';
import {
  Pressable,
  TextInput,
  View,
  Text,
  type TextInputProps,
  type ViewStyle,
  type StyleProp,
} from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { row as dirRow, textAlign as dirTextAlign } from '../rtl';
import { Body } from '../primitives/base';
import { CheckGlyph, MinusGlyph, PlusGlyph } from '../primitives/glyphs';

function useFieldFrame(error?: boolean, focused?: boolean) {
  const { tokens } = useTheme();
  const borderColor = error ? tokens.color.danger : focused ? tokens.color.accentLine : tokens.color.line;
  const borderWidth = focused || error ? 1.5 : 1;
  return { borderColor, borderWidth, tokens };
}

export interface TextFieldProps extends TextInputProps {
  error?: boolean;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  containerStyle?: StyleProp<ViewStyle>;
}

export function TextField({ error, leading, trailing, containerStyle, style, ...rest }: TextFieldProps) {
  const { tokens, direction } = useTheme();
  const [focused, setFocused] = React.useState(false);
  const frame = useFieldFrame(error, focused);
  return (
    <View
      style={[
        {
          height: tokens.size.controlMd,
          borderRadius: tokens.radius.md,
          backgroundColor: tokens.color.surfaceSunken,
          borderColor: frame.borderColor,
          borderWidth: frame.borderWidth,
          paddingHorizontal: tokens.space.lg,
          flexDirection: dirRow(direction),
          alignItems: 'center',
          alignSelf: 'stretch',
          gap: tokens.space.md,
        },
        containerStyle,
      ]}
    >
      {leading}
      <TextInput
        {...rest}
        onFocus={(e) => {
          setFocused(true);
          rest.onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          rest.onBlur?.(e);
        }}
        placeholderTextColor={tokens.color.textDim}
        style={[
          {
            flex: 1,
            // without this the field refuses to shrink below its content and pushes
            // the card past the screen edge, which is what cut the labels
            minWidth: 0,
            height: '100%',
            fontFamily: tokens.fonts.body,
            fontSize: tokens.type.body,
            color: tokens.color.text,
            // Android adds its own padding to a TextInput on top of the frame's, which
            // pushed the last digit of «192» past the rounded edge
            padding: 0,
            includeFontPadding: false,
            textAlign: dirTextAlign(direction),
            writingDirection: direction,
            outlineStyle: 'none',
          } as never,
          style,
        ]}
      />
      {trailing}
    </View>
  );
}

export function TextAreaField({ error, minHeight = 92, style, ...rest }: TextInputProps & { error?: boolean; minHeight?: number }) {
  const { tokens, direction } = useTheme();
  const [focused, setFocused] = React.useState(false);
  const frame = useFieldFrame(error, focused);
  return (
    <TextInput
      {...rest}
      multiline
      textAlignVertical="top"
      onFocus={(e) => {
        setFocused(true);
        rest.onFocus?.(e);
      }}
      onBlur={(e) => {
        setFocused(false);
        rest.onBlur?.(e);
      }}
      placeholderTextColor={tokens.color.textDim}
      style={[
        {
          minHeight,
          borderRadius: tokens.radius.md,
          backgroundColor: tokens.color.surfaceSunken,
          borderColor: frame.borderColor,
          borderWidth: frame.borderWidth,
          padding: tokens.space.lg,
          fontFamily: tokens.fonts.body,
          fontSize: tokens.type.body,
          lineHeight: tokens.type.body * tokens.leading.normal,
          color: tokens.color.text,
          textAlign: dirTextAlign(direction),
          writingDirection: direction,
          outlineStyle: 'none',
        } as never,
        style,
      ]}
    />
  );
}

export function PasswordField({ error, ...rest }: Omit<TextFieldProps, 'secureTextEntry'>) {
  const { tokens } = useTheme();
  const [hidden, setHidden] = React.useState(true);
  return (
    <TextField
      {...rest}
      error={error}
      secureTextEntry={hidden}
      trailing={
        <Pressable accessibilityRole="button" accessibilityLabel={hidden ? 'إظهار كلمة المرور' : 'إخفاء كلمة المرور'} onPress={() => setHidden((h) => !h)}>
          <Text style={{ fontFamily: tokens.fonts.bodyMedium, fontSize: tokens.type.micro, color: tokens.color.accent }}>
            {hidden ? 'إظهار' : 'إخفاء'}
          </Text>
        </Pressable>
      }
    />
  );
}

export function NumberField({
  value,
  onChange,
  min = 0,
  max = 999,
  step = 1,
  suffix,
  error,
  placeholder = '—',
}: {
  /**
   * null is a real state and it is not zero: the field has no value yet. A form that
   * opens on an invented number (25 years old, 175cm) puts a guess inside the plan
   * the person is about to build, so an unanswered field stays unanswered until he
   * touches it - and then it starts at the smallest value the field allows, not at
   * a number we chose for him.
   */
  value: number | null;
  onChange: (n: number) => void;
  min?: number;
  max?: number;
  step?: number;
  suffix?: string;
  error?: boolean;
  placeholder?: string;
}) {
  const { tokens, direction } = useTheme();
  const empty = value === null;
  const clamp = (n: number) => Math.max(min, Math.min(max, n));
  /* the pair is built once and placed by direction: in Arabic the plus sits on the
     right, where the eye starts, and the minus ends the row */
    const minus = (
      <Pressable
        accessibilityLabel="ناقص"
        disabled={empty || (value ?? min) <= min}
        onPress={() => onChange(clamp((value ?? min) - step))}
        style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center', opacity: empty || (value ?? min) <= min ? 0.35 : 1 }}
      >
        <MinusGlyph size={12} color={tokens.color.textMuted} />
      </Pressable>
    );
    const plus = (
      <Pressable
        accessibilityLabel="زائد"
        onPress={() => onChange(empty ? min : clamp(value + step))}
        style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }}
      >
        <PlusGlyph size={12} color={tokens.color.textMuted} />
      </Pressable>
    );
  return (
    <View
      style={{
        height: tokens.size.controlMd,
        borderRadius: tokens.radius.md,
        borderWidth: 1,
        borderColor: error ? tokens.color.danger : tokens.color.line,
        backgroundColor: 'transparent',
        flexDirection: dirRow(direction),
        alignItems: 'center',
        paddingHorizontal: tokens.space.xs,
      }}
    >
      {minus}
      {/*
        * Number and unit are one group, and the group sits at the start of the row -
        * the right in RTL, next to the minus button - with the empty space left
        * between the unit and the plus button. The number has a fixed width (62 is
        * enough for 999.9 at bodyLg in the numerals face) and the unit a fixed 34,
        * so the unit's x position is the same whether the value is 9 or 64.5.
        */}
      <View style={{ flex: 1, flexDirection: dirRow(direction), alignItems: 'baseline', justifyContent: 'center', gap: 4 }}>
        <Text
          style={{
            width: 62,
            textAlign: direction === 'rtl' ? 'right' : 'left',
            fontFamily: tokens.fonts.numerals,
            fontSize: tokens.type.bodyLg,
            color: empty ? tokens.color.textDim : tokens.color.text,
            fontVariant: ['tabular-nums'],
          }}
        >
          {empty ? placeholder : value}
        </Text>
        {suffix ? (
          <Text
            style={{
              width: 34,
              textAlign: direction === 'rtl' ? 'left' : 'right',
              fontFamily: tokens.fonts.body,
              fontSize: tokens.type.micro,
              color: tokens.color.textDim,
            }}
          >
            {suffix}
          </Text>
        ) : null}
      </View>
      {plus}
    </View>
  );
}

export function PhoneField({ value, onChange, error }: { value: string; onChange: (v: string) => void; error?: boolean }) {
  const { tokens, direction } = useTheme();
  return (
    <View
      style={{
        height: tokens.size.controlMd,
        borderRadius: tokens.radius.md,
        borderWidth: 1,
        borderColor: error ? tokens.color.danger : tokens.color.line,
        backgroundColor: tokens.color.surfaceSunken,
        flexDirection: dirRow(direction),
        alignItems: 'center',
        paddingHorizontal: tokens.space.lg,
        gap: tokens.space.md,
      }}
    >
      <View style={{ width: 1, height: 18, backgroundColor: tokens.color.line }} />
      <TextInput
        value={value}
        onChangeText={onChange}
        keyboardType="phone-pad"
        placeholder="1XX XXX XXXX"
        placeholderTextColor={tokens.color.textDim}
        style={
          {
            flex: 1,
            fontFamily: tokens.fonts.body,
            fontSize: tokens.type.body,
            color: tokens.color.text,
            textAlign: dirTextAlign(direction),
            writingDirection: direction,
            outlineStyle: 'none',
          } as never
        }
      />
    </View>
  );
}

export function OTPInput({ length = 4, filled = 0 }: { length?: number; filled?: number }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), gap: tokens.space.md }}>
      {Array.from({ length }).map((_, i) => {
        const active = i === filled;
        return (
          <View
            key={i}
            style={{
              width: 46,
              height: 52,
              borderRadius: tokens.radius.md,
              borderWidth: active ? 1.5 : 1,
              borderColor: active ? tokens.color.accent : tokens.color.line,
              backgroundColor: tokens.color.surfaceSunken,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {i < filled ? (
              <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.title, color: tokens.color.text }}>•</Text>
            ) : active ? (
              <View style={{ width: 2, height: 20, backgroundColor: tokens.color.accent, borderRadius: 1 }} />
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

export function InlineEditField({ value, label }: { value: string; label: string }) {
  const { tokens, direction } = useTheme();
  const [editing, setEditing] = React.useState(false);
  return (
    <View style={{ gap: tokens.space.xs }}>
      <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.micro, color: tokens.color.textDim, textAlign: dirTextAlign(direction) }}>{label}</Text>
      <Pressable
        onPress={() => setEditing((v) => !v)}
        style={{
          height: 38,
          borderRadius: tokens.radius.sm,
          borderBottomWidth: 1,
          borderColor: editing ? tokens.color.accent : tokens.color.lineSoft,
          flexDirection: dirRow(direction),
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <Text style={{ fontFamily: tokens.fonts.bodyMedium, fontSize: tokens.type.body, color: tokens.color.text }}>{value}</Text>
        <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.micro, color: tokens.color.accent }}>{editing ? 'تم' : 'تعديل'}</Text>
      </Pressable>
    </View>
  );
}

export function FieldLabel({ children, required }: { children: React.ReactNode; required?: boolean }) {
  const { tokens, direction } = useTheme();
  return (
    <Text
      style={{
        fontFamily: tokens.fonts.bodyMedium,
        fontSize: tokens.type.label,
        color: tokens.color.textMuted,
        textAlign: dirTextAlign(direction),
        writingDirection: direction,
      }}
    >
      {children}
      {required ? <Text style={{ color: tokens.color.accent }}> *</Text> : null}
    </Text>
  );
}

export function HelperText({ children, tone = 'hint' }: { children: React.ReactNode; tone?: 'hint' | 'error' | 'success' }) {
  const { tokens, direction } = useTheme();
  const fg = tone === 'error' ? tokens.color.danger : tone === 'success' ? tokens.color.success : tokens.color.textDim;
  return (
    <Text
      style={{
        fontFamily: tokens.fonts.body,
        fontSize: tokens.type.caption,
        color: fg,
        lineHeight: tokens.type.caption * 1.4,
        textAlign: dirTextAlign(direction),
        writingDirection: direction,
      }}
    >
      {children}
    </Text>
  );
}

export function Checkbox({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  const { tokens, direction } = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      onPress={() => onChange(!checked)}
      style={{ flexDirection: dirRow(direction), alignItems: 'center', gap: tokens.space.lg }}
    >
      <View
        style={{
          width: 22,
          height: 22,
          borderRadius: tokens.radius.xs,
          borderWidth: checked ? 0 : 1.5,
          borderColor: tokens.color.lineStrong,
          backgroundColor: checked ? tokens.color.accent : 'transparent',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {checked ? <CheckGlyph size={14} color={tokens.color.textInverse} /> : null}
      </View>
      <Body style={{ fontSize: tokens.type.body }}>{label}</Body>
    </Pressable>
  );
}

export function RadioGroup<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
}) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ gap: tokens.space.lg }}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(o.value)}
            style={{ flexDirection: dirRow(direction), alignItems: 'center', gap: tokens.space.lg }}
          >
            <View
              style={{
                width: 20,
                height: 20,
                borderRadius: 10,
                borderWidth: active ? 6 : 1.5,
                borderColor: active ? tokens.color.accent : tokens.color.lineStrong,
              }}
            />
            <Body style={{ fontSize: tokens.type.body, color: active ? tokens.color.text : tokens.color.textMuted }}>{o.label}</Body>
          </Pressable>
        );
      })}
    </View>
  );
}

export function FormField({
  label,
  hint,
  error,
  required,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  const { tokens } = useTheme();
  return (
    <View style={{ gap: tokens.space.sm }}>
      <FieldLabel required={required}>{label}</FieldLabel>
      {children}
      {error ? <HelperText tone="error">{error}</HelperText> : hint ? <HelperText>{hint}</HelperText> : null}
    </View>
  );
}

/** Big numeric entry for a logged set: weight or reps. */
export function MetricInput({
  value,
  unit,
  label,
  tone = 'default',
}: {
  value: string;
  unit: string;
  label: string;
  tone?: 'default' | 'accent';
}) {
  const { tokens, direction } = useTheme();
  const active = tone === 'accent';
  return (
    <View
      style={{
        flex: 1,
        borderRadius: tokens.radius.md,
        backgroundColor: active ? tokens.color.accentSoft : tokens.color.surfaceSunken,
        borderWidth: 1,
        borderColor: active ? tokens.color.accentLine : tokens.color.line,
        padding: tokens.space.lg,
        gap: 2,
        alignItems: 'center',
      }}
    >
      <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.micro, color: tokens.color.textDim }}>{label}</Text>
      <View style={{ flexDirection: dirRow(direction), alignItems: 'baseline', gap: 3 }}>
        <Text
          style={{
            fontFamily: tokens.fonts.numerals,
            fontSize: tokens.type.titleLg,
            color: active ? tokens.color.accent : tokens.color.text,
            fontVariant: ['tabular-nums'],
          }}
        >
          {value}
        </Text>
        <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.micro, color: tokens.color.textMuted }}>{unit}</Text>
      </View>
    </View>
  );
}

export function SuffixInput({
  value,
  suffix,
  placeholder,
}: {
  value?: string;
  suffix: string;
  placeholder?: string;
}) {
  const { tokens, direction } = useTheme();
  return (
    <View
      style={{
        height: tokens.size.controlMd,
        borderRadius: tokens.radius.md,
        borderWidth: 1,
        borderColor: tokens.color.line,
        backgroundColor: tokens.color.surfaceSunken,
        flexDirection: dirRow(direction),
        alignItems: 'center',
        paddingHorizontal: tokens.space.lg,
      }}
    >
      <TextInput
        value={value}
        placeholder={placeholder}
        placeholderTextColor={tokens.color.textDim}
        style={
          {
            flex: 1,
            fontFamily: tokens.fonts.body,
            fontSize: tokens.type.body,
            color: tokens.color.text,
            textAlign: dirTextAlign(direction),
            outlineStyle: 'none',
          } as never
        }
      />
      <Text style={{ fontFamily: tokens.fonts.bodyMedium, fontSize: tokens.type.caption, color: tokens.color.textMuted }}>{suffix}</Text>
    </View>
  );
}
