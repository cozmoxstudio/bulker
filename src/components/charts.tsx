import React from 'react';
import { View, Text } from 'react-native';
import Svg, { Path, Circle, Rect, Line, G, Text as SvgText, Defs, LinearGradient, Stop } from 'react-native-svg';
import { useTheme } from '../theme/ThemeProvider';
import { row as dirRow, textAlign as dirTextAlign } from '../rtl';
import { num } from '../i18n/format';

const W = 300;

/**
 * Vertical bars. Axis labels are RN Text under the SVG, not SVG text: SVG text
 * does not shape Arabic reliably, and a flex row centres each label under its
 * own slot.
 */
export function BarChart({ data, height = 120 }: { data: { label: string; value: number }[]; height?: number }) {
  const { tokens, direction } = useTheme();
  const max = Math.max(...data.map((d) => d.value), 1);
  const slot = (W - 8) / data.length;
  const bw = slot - 6;
  return (
    <View style={{ gap: 6 }}>
      <Svg width="100%" height={height} viewBox={`0 0 ${W} ${height}`}>
        <Line x1={0} y1={height - 6} x2={W} y2={height - 6} stroke={tokens.color.line} strokeWidth={1} />
        {data.map((d, i) => {
          const h = (height - 14) * (d.value / max);
          const x = 4 + i * slot + 3;
          return <Rect key={d.label} x={x} y={height - 6 - h} width={bw} height={h} rx={4} fill={tokens.color.chart1} />;
        })}
      </Svg>
      <View style={{ flexDirection: dirRow(direction) }}>
        {data.map((d) => (
          <Text key={d.label} style={{ flex: 1, textAlign: 'center', fontFamily: tokens.fonts.body, fontSize: tokens.type.microSm, color: tokens.color.textDim }}>
            {d.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

/** Horizontal bars, one row each: reads like a ranked list. */
export function HBarChart({ data }: { data: { label: string; value: number }[] }) {
  const { tokens, direction } = useTheme();
  const max = Math.max(...data.map((d) => d.value), 1);
  return (
    <View style={{ gap: 8 }}>
      {data.map((d) => (
        <View key={d.label} style={{ gap: 4 }}>
          <View style={{ flexDirection: dirRow(direction), justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.micro, color: tokens.color.textMuted }}>{d.label}</Text>
            <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.micro, color: tokens.color.text }}>{num(d.value)}</Text>
          </View>
          <View style={{ height: 6, borderRadius: 3, backgroundColor: tokens.color.line, overflow: 'hidden', flexDirection: dirRow(direction) }}>
            <View style={{ width: `${(d.value / max) * 100}%`, height: '100%', borderRadius: 3, backgroundColor: tokens.color.chart1 }} />
          </View>
        </View>
      ))}
    </View>
  );
}

function linePath(values: number[], w: number, h: number, pad = 6) {
  const max = Math.max(...values);
  const min = Math.min(...values);
  const span = max - min || 1;
  const step = (w - pad * 2) / Math.max(1, values.length - 1);
  return values
    .map((v, i) => {
      const x = pad + i * step;
      const y = h - pad - ((v - min) / span) * (h - pad * 2);
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(' ');
}

export function LineChart({ values, height = 110 }: { values: number[]; height?: number }) {
  const { tokens } = useTheme();
  const d = linePath(values, W, height);
  return (
    <Svg width="100%" height={height} viewBox={`0 0 ${W} ${height}`}>
      <Path d={d} stroke={tokens.color.chart1} strokeWidth={2} fill="none" strokeLinejoin="round" strokeLinecap="round" />
      <Circle cx={W - 6} cy={Number(d.split('L').pop()?.split(',')[1] ?? height / 2)} r={3.5} fill={tokens.color.chart1} />
    </Svg>
  );
}

export function AreaChart({ values, height = 110 }: { values: number[]; height?: number }) {
  const { tokens } = useTheme();
  const d = linePath(values, W, height);
  const area = `${d} L${W - 6},${height} L6,${height} Z`;
  return (
    <Svg width="100%" height={height} viewBox={`0 0 ${W} ${height}`}>
      <Defs>
        <LinearGradient id="areaFill" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={tokens.color.chart1} stopOpacity={0.34} />
          <Stop offset="1" stopColor={tokens.color.chart1} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Path d={area} fill="url(#areaFill)" />
      <Path d={d} stroke={tokens.color.chart1} strokeWidth={2} fill="none" strokeLinecap="round" />
    </Svg>
  );
}

export function Sparkline({ values, width = 84, height = 26 }: { values: number[]; width?: number; height?: number }) {
  const { tokens } = useTheme();
  return (
    <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <Path d={linePath(values, width, height, 2)} stroke={tokens.color.chart1} strokeWidth={1.75} fill="none" strokeLinecap="round" />
    </Svg>
  );
}

/** Donut from real arcs: each slice is a stroked circle offset by the ones before it. */
export function DonutChart({
  data,
  size = 140,
  stroke = 18,
  centerLabel,
  centerValue,
}: {
  data: { label: string; value: number; color?: string }[];
  size?: number;
  stroke?: number;
  centerLabel?: string;
  centerValue?: string;
}) {
  const { tokens, direction } = useTheme();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const total = data.reduce((n, d) => n + d.value, 0) || 1;
  let offset = 0;
  const ramp = [tokens.color.chart1, tokens.color.chart2, tokens.color.chart3, tokens.color.chart4, tokens.color.chart5];
  return (
    <View style={{ alignItems: 'center', gap: 8 }}>
      <View style={{ width: size, height: size }}>
        <Svg width={size} height={size}>
          <Circle cx={size / 2} cy={size / 2} r={r} stroke={tokens.color.line} strokeWidth={stroke} fill="none" />
          {data.map((d, i) => {
            const len = (d.value / total) * c;
            const el = (
              <Circle
                key={d.label}
                cx={size / 2}
                cy={size / 2}
                r={r}
                stroke={d.color ?? ramp[i % ramp.length]}
                strokeWidth={stroke}
                fill="none"
                strokeDasharray={`${len} ${c - len}`}
                strokeDashoffset={-offset}
                transform={`rotate(-90 ${size / 2} ${size / 2})`}
              />
            );
            offset += len;
            return el;
          })}
        </Svg>
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
          {centerValue ? (
            <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: size / 5, color: tokens.color.text }}>{centerValue}</Text>
          ) : null}
          {centerLabel ? (
            <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.microSm, color: tokens.color.textDim, textAlign: dirTextAlign(direction) }}>{centerLabel}</Text>
          ) : null}
        </View>
      </View>
    </View>
  );
}

export function StackedBarChart({ series, height = 12 }: { series: { label: string; value: number; color: string }[]; height?: number }) {
  const { tokens } = useTheme();
  const total = series.reduce((n, s) => n + s.value, 0) || 1;
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', height, borderRadius: height / 2, overflow: 'hidden', gap: 2 }}>
        {series.map((s) => (
          <View key={s.label} style={{ width: `${(s.value / total) * 100}%`, backgroundColor: s.color }} />
        ))}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {series.map((s) => (
          <View key={s.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <View style={{ width: 7, height: 7, borderRadius: 2, backgroundColor: s.color }} />
            <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.microSm, color: tokens.color.textMuted }}>{s.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

/** Grouped bars: two series side by side per category, labels in RN text. */
export function GroupedBarChart({ data, height = 120 }: { data: { label: string; a: number; b: number }[]; height?: number }) {
  const { tokens, direction } = useTheme();
  const max = Math.max(...data.flatMap((d) => [d.a, d.b]), 1);
  const slot = (W - 8) / data.length;
  const bw = slot / 2 - 4;
  return (
    <View style={{ gap: 6 }}>
      <Svg width="100%" height={height} viewBox={`0 0 ${W} ${height}`}>
        <Line x1={0} y1={height - 6} x2={W} y2={height - 6} stroke={tokens.color.line} strokeWidth={1} />
        {data.map((d, i) => {
          const x = 4 + i * slot;
          const ha = (height - 14) * (d.a / max);
          const hb = (height - 14) * (d.b / max);
          return (
            <G key={d.label}>
              <Rect x={x} y={height - 6 - ha} width={bw} height={ha} rx={3} fill={tokens.color.chart1} />
              <Rect x={x + bw + 3} y={height - 6 - hb} width={bw} height={hb} rx={3} fill={tokens.color.chart2} />
            </G>
          );
        })}
      </Svg>
      <View style={{ flexDirection: dirRow(direction) }}>
        {data.map((d) => (
          <Text key={d.label} style={{ flex: 1, textAlign: 'center', fontFamily: tokens.fonts.body, fontSize: tokens.type.microSm, color: tokens.color.textDim }}>
            {d.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

export function ScatterPlot({ points, height = 120 }: { points: { x: number; y: number }[]; height?: number }) {
  const { tokens } = useTheme();
  const maxX = Math.max(...points.map((p) => p.x), 1);
  const maxY = Math.max(...points.map((p) => p.y), 1);
  return (
    <Svg width="100%" height={height} viewBox={`0 0 ${W} ${height}`}>
      <Line x1={6} y1={height - 6} x2={W - 6} y2={height - 6} stroke={tokens.color.line} strokeWidth={1} />
      <Line x1={6} y1={6} x2={6} y2={height - 6} stroke={tokens.color.line} strokeWidth={1} />
      {points.map((p, i) => (
        <Circle
          key={i}
          cx={6 + ((W - 12) * p.x) / maxX}
          cy={height - 6 - ((height - 12) * p.y) / maxY}
          r={4}
          fill={tokens.color.chart1}
          opacity={0.85}
        />
      ))}
    </Svg>
  );
}

/** Half-circle gauge with a needle-free arc and the value in the middle. */
export function ArcGauge({ percent, size = 150 }: { percent: number; size?: number }) {
  const { tokens } = useTheme();
  const stroke = 12;
  const r = (size - stroke) / 2;
  const c = Math.PI * r;
  const p = Math.max(0, Math.min(100, percent));
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', width: size, height: size / 2 + 18 }}>
      <Svg width={size} height={size / 2 + 6}>
        <Path
          d={`M${stroke / 2},${size / 2} A${r},${r} 0 0 1 ${size - stroke / 2},${size / 2}`}
          stroke={tokens.color.line}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
        />
        <Path
          d={`M${stroke / 2},${size / 2} A${r},${r} 0 0 1 ${size - stroke / 2},${size / 2}`}
          stroke={tokens.color.chart1}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${(c * p) / 100} ${c}`}
        />
      </Svg>
      <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.title, color: tokens.color.text, marginTop: -14 }}>{num(Math.round(p))}</Text>
    </View>
  );
}

/** Min-max range per day: a band from low to high with the current value marked. */
export function RangeBarChart({ data }: { data: { label: string; low: number; high: number; value: number }[] }) {
  const { tokens, direction } = useTheme();
  const max = Math.max(...data.map((d) => d.high), 1);
  return (
    <View style={{ gap: 8 }}>
      {data.map((d) => {
        const lowPct = (d.low / max) * 100;
        const spanPct = ((d.high - d.low) / max) * 100;
        const inBand = d.high === d.low ? 0 : (d.value - d.low) / (d.high - d.low);
        return (
          <View key={d.label} style={{ flexDirection: dirRow(direction), alignItems: 'center', gap: 8 }}>
            <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.microSm, color: tokens.color.textDim, width: 26 }}>{d.label}</Text>
            <View style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: tokens.color.line, flexDirection: dirRow(direction) }}>
              <View style={{ width: `${lowPct}%` }} />
              <View style={{ width: `${spanPct}%`, height: 6, borderRadius: 3, backgroundColor: tokens.color.chart1, opacity: 0.45, flexDirection: dirRow(direction) }}>
                <View style={{ width: `${Math.max(0, Math.min(1, inBand)) * 100}%` }} />
                <View style={{ width: 3, height: 12, marginTop: -3, borderRadius: 2, backgroundColor: tokens.color.chart1 }} />
                <View style={{ flex: 1 }} />
              </View>
              <View style={{ flex: 1 }} />
            </View>
            <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.microSm, color: tokens.color.text, width: 30, textAlign: 'right' }}>{num(d.value)}</Text>
          </View>
        );
      })}
    </View>
  );
}

export function ChartLegend({ items }: { items: { label: string; color: string }[] }) {
  const { tokens } = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
      {items.map((i) => (
        <View key={i.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <View style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: i.color }} />
          <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.microSm, color: tokens.color.textMuted }}>{i.label}</Text>
        </View>
      ))}
    </View>
  );
}
