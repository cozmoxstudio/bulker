import React from 'react';
import { Pressable, View, Text } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { row as dirRow } from '../rtl';
import { Body } from '../primitives/base';
import { num } from '../i18n/format';
import { CheckGlyph, MinusGlyph, PlusGlyph } from '../primitives/glyphs';

export function Switch({ on, onChange, label = 'مفتاح' }: { on: boolean; onChange: (v: boolean) => void; label?: string }) {
  const { tokens } = useTheme();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: on }}
      onPress={() => onChange(!on)}
      style={{
        width: 46,
        height: 28,
        borderRadius: 14,
        padding: 3,
        backgroundColor: on ? tokens.color.accent : tokens.color.surfaceRaised,
        borderWidth: on ? 0 : 1,
        borderColor: tokens.color.line,
        alignItems: on ? 'flex-end' : 'flex-start',
        justifyContent: 'center',
      }}
    >
      <View
        style={{
          width: 22,
          height: 22,
          borderRadius: 11,
          backgroundColor: on ? tokens.color.textInverse : tokens.color.textDim,
        }}
      />
    </Pressable>
  );
}

export function ToggleRow({
  title,
  subtitle,
  on,
  onChange,
}: {
  title: string;
  subtitle?: string;
  on: boolean;
  onChange: (v: boolean) => void;
}) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), alignItems: 'center', justifyContent: 'space-between', gap: tokens.space.lg }}>
      <View style={{ flex: 1, gap: 2 }}>
        <Body style={{ fontFamily: tokens.fonts.bodyMedium }}>{title}</Body>
        {subtitle ? (
          <Body dim style={{ fontSize: tokens.type.caption }}>
            {subtitle}
          </Body>
        ) : null}
      </View>
      <Switch on={on} onChange={onChange} label={title} />
    </View>
  );
}

export function ChipToggle({ label, selected, onPress }: { label: string; selected: boolean; onPress?: () => void }) {
  const { tokens } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{
        height: 44,
        paddingHorizontal: tokens.space.lg,
        borderRadius: tokens.radius.sm,
        backgroundColor: selected ? tokens.color.accentSoft : tokens.color.surfaceSunken,
        borderWidth: 1,
        borderColor: selected ? tokens.color.accentLine : tokens.color.lineSoft,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text
        style={{
          fontFamily: tokens.fonts.bodyMedium,
          fontSize: tokens.type.caption,
          color: selected ? tokens.color.accent : tokens.color.textMuted,
        }}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function CheckboxCard({
  title,
  meta,
  checked,
  onPress,
}: {
  title: string;
  meta?: string;
  checked: boolean;
  onPress?: () => void;
}) {
  const { tokens, direction } = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      onPress={onPress}
      style={{
        borderRadius: tokens.radius.md,
        borderWidth: 1,
        borderColor: checked ? tokens.color.accentLine : tokens.color.line,
        backgroundColor: checked ? tokens.color.accentSoft : tokens.color.surface,
        padding: tokens.space.lg,
        flexDirection: dirRow(direction),
        alignItems: 'center',
        gap: tokens.space.lg,
      }}
    >
      <View
        style={{
          width: 20,
          height: 20,
          borderRadius: 6,
          backgroundColor: checked ? tokens.color.accent : 'transparent',
          borderWidth: checked ? 0 : 1.5,
          borderColor: tokens.color.lineStrong,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {checked ? <CheckGlyph size={12} color={tokens.color.textInverse} /> : null}
      </View>
      <View style={{ flex: 1 }}>
        <Body style={{ fontFamily: tokens.fonts.bodyMedium }}>{title}</Body>
        {meta ? (
          <Body dim style={{ fontSize: tokens.type.micro, marginTop: 2 }}>
            {meta}
          </Body>
        ) : null}
      </View>
    </Pressable>
  );
}

export function RadioCard({
  title,
  meta,
  selected,
  onPress,
}: {
  title: string;
  meta?: string;
  selected: boolean;
  onPress?: () => void;
}) {
  const { tokens } = useTheme();
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={{
        flex: 1,
        borderRadius: tokens.radius.md,
        borderWidth: selected ? 1.5 : 1,
        borderColor: selected ? tokens.color.accent : tokens.color.line,
        backgroundColor: selected ? tokens.color.accentSoft : tokens.color.surface,
        padding: tokens.space.lg,
        gap: tokens.space.xs,
        alignItems: 'center',
      }}
    >
      <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.body, color: selected ? tokens.color.accent : tokens.color.text }}>
        {title}
      </Text>
      {meta ? (
        <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.micro, color: tokens.color.textDim }}>{meta}</Text>
      ) : null}
    </Pressable>
  );
}

export function SegmentedToggle<T extends string>({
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
    <View
      style={{
        flexDirection: dirRow(direction),
        backgroundColor: tokens.color.surfaceSunken,
        borderRadius: tokens.radius.sm,
        padding: 3,
        borderWidth: 1,
        borderColor: tokens.color.lineSoft,
      }}
    >
      {options.map((o) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(o.value)}
            style={{
              flex: 1,
              height: 30,
              borderRadius: tokens.radius.xs,
              backgroundColor: active ? tokens.color.surfaceRaised : 'transparent',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text
              style={{
                fontFamily: active ? tokens.fonts.bodySemibold : tokens.fonts.body,
                fontSize: tokens.type.caption,
                color: active ? tokens.color.text : tokens.color.textDim,
              }}
            >
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Stepper({
  value,
  onDecrement,
  onIncrement,
  unit,
  display,
  fluid,
  testID,
}: {
  value: number;
  onDecrement?: () => void;
  onIncrement?: () => void;
  unit?: string;
  /** Shown instead of the number, for a value that is not set yet. */
  display?: string;
  /**
   * Fill the space the parent gives it instead of sizing to its content.
   * Two steppers side by side on a 360-wide screen need 394px at their natural
   * width, which pushed the second one's minus outside the card; fluid drops the
   * fixed button width and lets the value slot shrink.
   */
  fluid?: boolean;
  testID?: string;
}) {
  const { tokens, direction } = useTheme();
  // No value yet: the placeholder gets its own centred slot with real space on
  // both sides, and the two buttons go dim, so the control cannot read as a
  // minus sitting next to a second minus.
  const unset = display !== undefined;
  return (
    <View
      testID={testID}
      style={{
        // minus on the left, plus on the right in both languages: the row used to
        // follow the layout direction, so in Arabic the plus landed where the minus
        // belongs. Pinned to ltr, because a stepper's -/+ order is not reading order.
        flexDirection: 'row',
        direction: 'ltr',
        alignItems: 'center',
        height: 44,
        borderRadius: tokens.radius.md,
        borderWidth: 1,
        borderColor: tokens.color.line,
        backgroundColor: tokens.color.surface,
        paddingHorizontal: tokens.space.xs,
        gap: fluid ? tokens.space.sm : tokens.space.md,
        ...(fluid ? { flex: 1, alignSelf: 'stretch' } : { alignSelf: 'flex-start' }),
      }}
    >
      <Pressable onPress={onDecrement} accessibilityLabel="إنقاص" style={{ width: fluid ? 36 : 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
        <MinusGlyph size={12} color={unset ? tokens.color.textDim : tokens.color.text} />
      </Pressable>
      <View style={{ flex: fluid ? 1 : undefined, minWidth: fluid ? 0 : unset ? 64 : 52, paddingHorizontal: fluid ? 0 : unset ? tokens.space.md : 0, alignItems: 'center', flexDirection: dirRow(direction), justifyContent: 'center', gap: unset ? tokens.space.sm : 3 }}>
        <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.bodyLg, color: display ? tokens.color.textDim : tokens.color.text, fontVariant: ['tabular-nums'] }}>
          {display ?? value}
        </Text>
        {unit ? (
          <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.micro, color: unset ? tokens.color.textMuted : tokens.color.textDim }}>{unit}</Text>
        ) : null}
      </View>
      <Pressable onPress={onIncrement} accessibilityLabel="زيادة" style={{ width: fluid ? 36 : 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
        <PlusGlyph size={12} color={unset ? tokens.color.textDim : tokens.color.text} />
      </Pressable>
    </View>
  );
}

/** Weight plate stepper: big number, increments by 2.5 kg. */
export function CircularStepper({ value, unit = 'كجم' }: { value: number; unit?: string }) {
  const { tokens } = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: tokens.space.sm }}>
      <View
        style={{
          width: 92,
          height: 92,
          borderRadius: 46,
          borderWidth: 2,
          borderColor: tokens.color.accentLine,
          backgroundColor: tokens.color.accentSoft,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.display, color: tokens.color.accent, fontVariant: ['tabular-nums'] }}>
          {value}
        </Text>
        <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.micro, color: tokens.color.textMuted }}>{unit}</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: tokens.space.lg }}>
        <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: tokens.color.surfaceRaised, alignItems: 'center', justifyContent: 'center' }}>
          <MinusGlyph size={10} color={tokens.color.text} />
        </View>
        <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: tokens.color.surfaceRaised, alignItems: 'center', justifyContent: 'center' }}>
          <PlusGlyph size={10} color={tokens.color.text} />
        </View>
      </View>
    </View>
  );
}

/** Two linked steppers for a logged set: weight on one side, reps on the other. */
export function DualStepper({ weight, reps }: { weight: number; reps: number }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), gap: tokens.space.md }}>
      <View style={{ flex: 1, borderRadius: tokens.radius.md, backgroundColor: tokens.color.surfaceSunken, padding: tokens.space.lg, alignItems: 'center', gap: 2 }}>
        <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.micro, color: tokens.color.textDim }}>الوزن</Text>
        <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.title, color: tokens.color.text, fontVariant: ['tabular-nums'] }}>
          {weight}
        </Text>
      </View>
      <View style={{ flex: 1, borderRadius: tokens.radius.md, backgroundColor: tokens.color.surfaceSunken, padding: tokens.space.lg, alignItems: 'center', gap: 2 }}>
        <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.micro, color: tokens.color.textDim }}>التكرار</Text>
        <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.title, color: tokens.color.text, fontVariant: ['tabular-nums'] }}>
          {reps}
        </Text>
      </View>
    </View>
  );
}

export function TimerStepper({ seconds = 90, label = 'راحة' }: { seconds?: number; label?: string }) {
  const { tokens, direction } = useTheme();
  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');
  // Same shape as Stepper: decrement at the start, increment at the end, the
  // value between them. Under RTL that reads "− 01:30 راحة +", which is how the
  // weight and reps steppers read.
  return (
    <View
      style={{
        flexDirection: dirRow(direction),
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: tokens.space.md,
        borderRadius: tokens.radius.md,
        backgroundColor: tokens.color.surface,
        borderWidth: 1,
        borderColor: tokens.color.line,
        paddingHorizontal: tokens.space.lg,
        height: 52,
      }}
    >
      <MinusGlyph size={12} color={tokens.color.textDim} />
      <View style={{ flexDirection: dirRow(direction), alignItems: 'baseline', gap: tokens.space.sm }}>
        <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.title, color: tokens.color.text, fontVariant: ['tabular-nums'] }}>
          {mm}:{ss}
        </Text>
        <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.caption, color: tokens.color.textMuted }}>{label}</Text>
      </View>
      <PlusGlyph size={12} color={tokens.color.textDim} />
    </View>
  );
}

export function InlineStepper({ value, suffix }: { value: number; suffix?: string }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), alignItems: 'center', gap: tokens.space.md }}>
      <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.title, color: tokens.color.text, fontVariant: ['tabular-nums'] }}>
        {value}
      </Text>
      {suffix ? (
        <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.caption, color: tokens.color.textDim }}>{suffix}</Text>
      ) : null}
      <View style={{ flexDirection: 'row', gap: 6 }}>
        <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: tokens.color.surfaceRaised, alignItems: 'center', justifyContent: 'center' }}>
          <MinusGlyph size={9} color={tokens.color.textMuted} />
        </View>
        <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: tokens.color.surfaceRaised, alignItems: 'center', justifyContent: 'center' }}>
          <PlusGlyph size={9} color={tokens.color.textMuted} />
        </View>
      </View>
    </View>
  );
}

export function CounterStepper({ value, total }: { value: number; total: number }) {
  const { tokens, direction } = useTheme();
  return (
    <View
      style={{
        flexDirection: dirRow(direction),
        alignItems: 'center',
        gap: tokens.space.lg,
        borderRadius: tokens.radius.pill,
        borderWidth: 1,
        borderColor: tokens.color.line,
        paddingHorizontal: tokens.space.md,
        paddingVertical: 5,
        alignSelf: 'flex-start',
      }}
    >
      <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: tokens.color.surfaceRaised, alignItems: 'center', justifyContent: 'center' }}>
        <MinusGlyph size={9} color={tokens.color.textMuted} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 2 }}>
        <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.body, color: tokens.color.text }}>
          {'\u2066'}{num(value)}<Text style={{ fontSize: tokens.type.micro, color: tokens.color.textDim }}>{`/${num(total)}`}</Text>{'\u2069'}
        </Text>
      </View>
      <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: tokens.color.accent, alignItems: 'center', justifyContent: 'center' }}>
        <PlusGlyph size={9} color={tokens.color.textInverse} />
      </View>
    </View>
  );
}

export function UnitToggle({ options, active }: { options: string[]; active: string }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), gap: 2, padding: 2, borderRadius: tokens.radius.xs, backgroundColor: tokens.color.surfaceSunken, alignSelf: 'flex-start' }}>
      {options.map((o) => (
        <View
          key={o}
          style={{
            paddingHorizontal: tokens.space.md,
            paddingVertical: 3,
            borderRadius: 4,
            backgroundColor: o === active ? tokens.color.surfaceRaised : 'transparent',
          }}
        >
          <Text style={{ fontFamily: tokens.fonts.bodyMedium, fontSize: tokens.type.micro, color: o === active ? tokens.color.text : tokens.color.textDim }}>{o}</Text>
        </View>
      ))}
    </View>
  );
}

export function StepDots({ count, current }: { count: number; current: number }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: dirRow(direction), gap: tokens.space.sm, alignItems: 'center' }}>
      {Array.from({ length: count }).map((_, i) => {
        const done = i < current;
        const active = i === current;
        return (
          <View
            key={i}
            style={{
              width: active ? 22 : 8,
              height: 8,
              borderRadius: 4,
              backgroundColor: active ? tokens.color.accent : done ? tokens.color.textDim : tokens.color.line,
            }}
          />
        );
      })}
    </View>
  );
}
