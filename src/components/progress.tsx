import React from 'react';
import { View, Text } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { useTheme } from '../theme/ThemeProvider';
import { row as dirRow, textAlign as dirTextAlign } from '../rtl';
import { num, formatInt, formatClock, formatPercent, formatRatio, ratioIsolate } from '../i18n/format';
import { Num } from '../primitives/base';

export function ProgressBar({ percent, tone = 'accent' }: { percent: number; tone?: 'accent' | 'success' | 'warn' }) {
  const { tokens, direction } = useTheme();
  const fg = tone === 'success' ? tokens.color.success : tone === 'warn' ? tokens.color.warn : tokens.color.accent;
  return (
    <View style={{ height: 6, borderRadius: 3, backgroundColor: 'rgba(244, 245, 246, 0.17)', overflow: 'hidden', flexDirection: dirRow(direction) }}>
      {/*
        A 1% day is a real day: at 0.3% of a 390px track the fill was 1.2px and
        invisible, so any non-zero value keeps a 3px sliver. Zero stays zero, and
        anything over 100 is clamped, so the fill can never leave the track.
      */}
      <View
        style={{
          width: `${Math.min(100, Math.max(0, percent))}%`,
          minWidth: percent > 0 ? 3 : 0,
          height: '100%',
          borderRadius: 3,
          backgroundColor: fg,
        }}
      />
    </View>
  );
}

export function LabeledProgressBar({ label, percent, value }: { label: string; percent: number; value?: string }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: dirRow(direction), justifyContent: 'space-between' }}>
        <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.caption, color: tokens.color.textMuted }}>{label}</Text>
        {/* the value is one LTR-isolated run, so a ratio keeps its first number on the left
            and a trailing Arabic unit stays at the right instead of jumping to the front */}
        <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.caption, color: tokens.color.text }}>
          {'\u2066'}
          {value ?? formatPercent(percent / 100)}
          {'\u2069'}
        </Text>
      </View>
      <ProgressBar percent={percent} />
    </View>
  );
}

export function SegmentedProgress({ segments, done }: { segments: number; done: number }) {
  const { tokens } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 4 }}>
      {Array.from({ length: segments }).map((_, i) => (
        <View key={i} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: i < done ? tokens.color.accent : tokens.color.line }} />
      ))}
    </View>
  );
}

/** Exact ring: one stroked circle with stroke-dasharray, so any percentage is true. */
export function ProgressRing({
  percent,
  size = 96,
  stroke = 8,
  label,
  showValue = true,
}: {
  percent: number;
  size?: number;
  stroke?: number;
  label?: string;
  showValue?: boolean;
}) {
  const { tokens } = useTheme();
  const p = Math.min(100, Math.max(0, percent));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={tokens.color.line} strokeWidth={stroke} fill="none" />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={tokens.color.accent}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${(c * p) / 100} ${c}`}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
        {showValue ? (
          <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: size / 4.2, color: tokens.color.text, fontVariant: ['tabular-nums'] }}>
            {num(Math.round(p))}
          </Text>
        ) : null}
        {label ? <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.microSm, color: tokens.color.textDim }}>{label}</Text> : null}
      </View>
    </View>
  );
}

export function ProgressRingSmall({ percent }: { percent: number }) {
  return <ProgressRing percent={percent} size={40} stroke={4} />;
}

export function RadialGauge({ value, max = 100, unit }: { value: number; max?: number; unit?: string }) {
  const { tokens } = useTheme();
  const p = (value / max) * 100;
  return (
    <View style={{ alignItems: 'center', gap: 4 }}>
      <ProgressRing percent={p} size={120} stroke={10} />
      <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.micro, color: tokens.color.textDim }}>
        {ratioIsolate(num(value), num(max), unit)}
      </Text>
    </View>
  );
}

export function GoalBar({ label, done, total, unit }: { label: string; done: number; total: number; unit?: string }) {
  const { tokens, direction } = useTheme();
  const p = Math.min(100, (done / total) * 100);
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: dirRow(direction), justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.caption, color: tokens.color.textMuted }}>{label}</Text>
        <View style={{ flexDirection: dirRow(direction), alignItems: 'baseline', gap: 3 }}>
          <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.body, color: tokens.color.text }}>
            {'\u2066'}{num(done)}<Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.microSm, color: tokens.color.textDim }}>{` / ${num(total)}${unit ? ' ' + unit : ''}`}</Text>{'\u2069'}
          </Text>
        </View>
      </View>
      <ProgressBar percent={p} />
    </View>
  );
}

export function MacroBar({ protein, carbs, fat }: { protein: number; carbs: number; fat: number }) {
  const { tokens, direction } = useTheme();
  const total = protein + carbs + fat || 1;
  const seg = [
    { key: 'protein', v: protein, c: tokens.color.chart1, label: 'بروتين' },
    { key: 'carbs', v: carbs, c: tokens.color.chart2, label: 'كارب' },
    { key: 'fat', v: fat, c: tokens.color.chart4, label: 'دهون' },
  ];
  // Bar and legend read from one array in one direction, so they can never drift apart.
  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden', gap: 2 }}>
        {seg.map((s) => (
          <View key={s.key} style={{ width: `${(s.v / total) * 100}%`, backgroundColor: s.c }} />
        ))}
      </View>
      <View style={{ gap: 4 }}>
        {seg.map((s) => (
          <View key={s.key} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <View style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: s.c }} />
            <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.micro, color: tokens.color.textMuted, flex: 1, textAlign: dirTextAlign(direction) }}>
              {s.label}
            </Text>
            <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.micro, color: tokens.color.text }}>
              {num(s.v)}g
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export function CalorieRing({ eaten, target }: { eaten: number; target: number }) {
  const { tokens } = useTheme();
  const p = Math.min(100, (eaten / target) * 100);
  return (
    <View style={{ alignItems: 'center', gap: 6 }}>
      <View style={{ width: 132, height: 132, alignItems: 'center', justifyContent: 'center' }}>
        <View style={{ position: 'absolute' }}>
          <ProgressRing percent={p} size={132} stroke={12} showValue={false} />
        </View>
        <Num size={tokens.type.titleLg}>{formatInt(eaten)}</Num>
        <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.microSm, color: tokens.color.textDim }}>سعرة</Text>
      </View>
      <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.microSm, color: tokens.color.textDim }}>من {formatInt(target)} سعرة</Text>
    </View>
  );
}

export function TimerBar({ elapsed, total }: { elapsed: number; total: number }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: dirRow(direction) }}>
        <Text style={{ flex: 1, textAlign: dirTextAlign(direction), fontFamily: tokens.fonts.numerals, fontSize: tokens.type.caption, color: tokens.color.accent }}>
          {formatClock(elapsed)}
        </Text>
        <Text
          style={{
            flex: 1,
            textAlign: dirTextAlign(direction === 'rtl' ? 'ltr' : 'rtl'),
            fontFamily: tokens.fonts.numerals,
            fontSize: tokens.type.caption,
            color: tokens.color.textDim,
          }}
        >
          {formatClock(total)}
        </Text>
      </View>
      <ProgressBar percent={(elapsed / total) * 100} />
      <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.microSm, color: tokens.color.textDim }}>{formatRatio(elapsed, total)} ثانية</Text>
    </View>
  );
}
