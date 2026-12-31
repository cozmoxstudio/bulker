import React from 'react';
import { View, Text, Pressable } from 'react-native';
import Svg, { Path, Circle, Line } from 'react-native-svg';
import { useTheme } from '../theme/ThemeProvider';
import { num, formatInt } from '../i18n/format';
import { GrowBar, useEnterProgress } from './motion';

/**
 * The app's chart grammar, one place.
 *
 * The rules these encode, taken from the reference dashboards we read:
 *  - one accent datum per chart: the current day or the current set, never all of them;
 *  - the value is printed on the data, the numeric axis is deleted: at most one
 *    named reference line (goal, average) instead of a grid;
 *  - today sits at the reading start, which in RTL is the right edge;
 *  - history is steel, today is accent, the future is an outline, and a zero day
 *    is a 2px stub rather than a missing slot.
 */

const ACCENT = '#E06D1F';
const CHALK = '#F4F5F6';

function usePlotColors() {
  const { tokens } = useTheme();
  return {
    tokens,
    track: 'rgba(244, 245, 246, 0.13)',
    steel: 'rgba(184, 190, 196, 0.5)',
    steelStrong: 'rgba(184, 190, 196, 0.55)',
    canvas: tokens.color.canvasDeep,
    accent: tokens.color.accent,
    chalk: tokens.color.text,
    dim: tokens.color.textDim,
    muted: tokens.color.textMuted,
  };
}

/** A dashed reference line across a plot, named at one end. */
function Rule({
  at,
  label,
  labelSide = 'start',
  color,
  dashed = true,
}: {
  at: number; // 0 at the baseline, 1 at the top of the plot
  label?: string;
  labelSide?: 'start' | 'end';
  color: string;
  dashed?: boolean;
}) {
  const c = usePlotColors();
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: `${at * 100}%`, height: 1 }}>
      <View style={{ flex: 1, borderTopWidth: 1, borderStyle: dashed ? 'dashed' : 'solid', borderColor: color }} />
      {label ? (
        <Text
          style={{
            position: 'absolute',
            top: -13,
            ...(labelSide === 'start' ? { right: 0 } : { left: 0 }),
            fontFamily: c.tokens.fonts.numerals,
            fontSize: c.tokens.type.microSm,
            color,
          }}
        >
          {label}
        </Text>
      ) : null}
    </View>
  );
}

/**
 * A week of bars, today at the right. `values` runs oldest → newest.
 * Bars grow from a shared baseline; the goal is a named dashed rule, the average
 * an unnamed thin one; only today's number is printed.
 */
export function BarStrip({
  values,
  labels,
  height = 48,
  target,
  targetLabel,
  targetLabelSide = 'start',
  average,
  averageLabel,
  printToday = true,
  printAll = false,
  aboveAll = false,
  aboveRotate = false,
  aboveSize,
  plate = false,
  accentIndex,
  format = (v: number) => formatInt(v),
  fill = false,
  missing,
  onPressBar,
}: {
  values: number[];
  labels?: string[];
  /**
   * One flag per bar: `true` means this day has no measurement at all.
   *
   * A day the phone has no record for is not a zero day, and drawing it as a 2px
   * stub makes the chart say he walked nothing. A missing day gets no bar and a
   * dotted baseline instead, so the picture cannot be read as data it does not have.
   */
  missing?: boolean[];
  /** Tapping a bar asks for that day; the caller decides what to open. */
  onPressBar?: (index: number) => void;
  height?: number;
  /** Take the height the parent gives it instead of a fixed one: for a card that absorbs a screen's slack. */
  fill?: boolean;
  target?: number;
  targetLabel?: string;
  /** Which end of the rule carries its name. */
  targetLabelSide?: 'start' | 'end';
  average?: number;
  averageLabel?: string;
  printToday?: boolean;
  /** Print the value over every bar, not only today's. */
  printAll?: boolean;
  /**
   * Print every value ABOVE its bar even when the bar is tall enough to hold it.
   * For a strip too narrow to carry a number inside (twelve months), where the
   * figure has to sit outside the column and can be turned on its side.
   */
  aboveAll?: boolean;
  /** Turn the above-bar figures 90° so twelve of them fit twelve narrow columns. */
  aboveRotate?: boolean;
  /** Type size for the above-bar figures. Defaults to the small micro step. */
  aboveSize?: number;
  /** Sit the plot on its own dark plate instead of straight on the app texture. */
  plate?: boolean;
  /** Which bar carries the accent. Default: the last (today). null: none. */
  accentIndex?: number | null;
  format?: (v: number) => string;
}) {
  const c = usePlotColors();
  const n = values.length;
  const max = Math.max(...values, target ?? 0, 1) * 1.12;
  /*
   * The axis follows the page: in Arabic the oldest day sits at the right edge and
   * time runs leftwards, so the newest measurement ends up on the left, exactly
   * like the reference dashboard. Geometry is pinned to LTR here and the series is
   * drawn last-first, so the picture never depends on which direction the screen
   * happens to inherit: the array's last slot is always the left edge.
   */
  const order = values.map((_, i) => n - 1 - i);
  /* a number needs about a fifth of the plot to sit inside its bar without the bar
     clipping it; below that it goes back above the bar */
  const insideLabel = (v: number) => !fill && !aboveAll && v / max >= 0.2;
  const AXIS_LTR = { direction: 'ltr' as const };
  /* a turned figure needs a strip of its own above the plot: its length becomes
     height once it rotates, so the pad has to hold the whole number */
  const pad = aboveRotate ? 58 : aboveAll ? 24 : printAll ? 18 : 14;
  return (
    <View style={fill ? { flex: 1 } : undefined}>
      <View style={fill ? { position: 'relative', flex: 1, paddingTop: pad } : { position: 'relative', height: height + pad, paddingTop: pad }}>
        {plate ? (
          <View
            pointerEvents="none"
            style={{ position: 'absolute', left: -6, right: -6, bottom: -6, top: 4, borderRadius: 12, backgroundColor: 'rgba(20, 23, 26, 0.45)' }}
          />
        ) : null}
        <View style={fill ? { position: 'absolute', left: 0, right: 0, bottom: 0, top: pad } : { position: 'absolute', left: 0, right: 0, bottom: 0, height }}>
          {target ? <Rule at={Math.min(1, target / max)} label={targetLabel} labelSide={targetLabelSide} color={c.steelStrong} /> : null}
          {average ? <Rule at={Math.min(1, average / max)} label={averageLabel} labelSide="end" color={c.track} /> : null}
          <View
            style={[
              fill ? { flexDirection: 'row', alignItems: 'stretch', gap: 5, flex: 1 } : { flexDirection: 'row', alignItems: 'flex-end', gap: 5, height },
              AXIS_LTR,
            ]}
          >
            {order.map((i) => {
              const today = accentIndex === null ? false : i === (accentIndex ?? n - 1);
              const v = values[i];
              const miss = missing?.[i] ?? false;
              const h = miss ? 0 : v > 0 ? (fill ? `${(v / max) * 100}%` : Math.max(4, Math.round((v / max) * height))) : 2;
              return (
                <Pressable
                  key={i}
                  disabled={!onPressBar || miss}
                  onPress={() => onPressBar?.(i)}
                  accessibilityRole={onPressBar && !miss ? 'button' : undefined}
                  accessibilityLabel={labels?.[i]}
                  style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}
                >
                  {/*
                    * With every bar named, the number sits INSIDE its own bar, at the
                    * top: a mean rule drawn across the plot can then only cross the
                    * bar, never the figure, and the figure reads on one flat colour
                    * instead of on whatever happens to be behind it. A bar too short
                    * to hold the number keeps it above, where there is room.
                    */}
                  {aboveAll && !miss && v > 0 ? (
                    aboveRotate ? (
                      <View
                        style={{
                          height: 52,
                          justifyContent: 'center',
                          alignItems: 'center',
                          zIndex: 2,
                        }}
                      >
                        <Text
                          style={{
                            width: 52,
                            textAlign: 'center',
                            fontFamily: c.tokens.fonts.numerals,
                            fontSize: aboveSize ?? c.tokens.type.microSm,
                            color: today ? c.chalk : c.muted,
                            transform: [{ rotate: '-90deg' }],
                          }}
                        >
                          {format(v)}
                        </Text>
                      </View>
                    ) : (
                      <Text
                        style={{
                          fontFamily: c.tokens.fonts.numerals,
                          fontSize: aboveSize ?? c.tokens.type.microSm,
                          color: today ? c.chalk : c.muted,
                          marginBottom: 3,
                        }}
                      >
                        {format(v)}
                      </Text>
                    )
                  ) : printAll && !miss && v > 0 && !(insideLabel(v)) ? (
                    <Text
                      style={{
                        fontFamily: c.tokens.fonts.numerals,
                        fontSize: c.tokens.type.microSm,
                        color: today ? c.chalk : c.muted,
                        marginBottom: today ? 2 : 3,
                      }}
                    >
                      {format(v)}
                    </Text>
                  ) : !printAll && today && !miss && printToday && v > 0 ? (
                    <Text style={{ fontFamily: c.tokens.fonts.numerals, fontSize: c.tokens.type.microSm, color: c.chalk, marginBottom: 3 }}>{format(v)}</Text>
                  ) : null}
                  {miss ? (
                    /*
                     * No record is not zero. The day keeps its column, marked with a
                     * short muted dash on the baseline, so the chart shows a gap that
                     * was measured as absent rather than a bar that measured nothing.
                     */
                    <View style={{ width: 14, height: 3, borderRadius: 1.5, backgroundColor: c.muted }} />
                  ) : (
                    /*
                     * The bar grows out of the baseline on mount, 28ms after the one
                     * before it, so a week fills right to left like a draw. The
                     * height is the same number it always was; only its arrival is
                     * animated, and reduce-motion skips straight to the end.
                     */
                    <GrowBar
                      height={typeof h === 'number' ? h : 2}
                      delay={order.indexOf(i) * 28}
                      style={{
                        alignSelf: 'stretch',
                        borderTopLeftRadius: 3,
                        borderTopRightRadius: 3,
                        /*
                         * Measured days carry the accent at reduced weight and today
                         * carries it whole, so a week reads as one colour of data
                         * instead of grey boxes that look disabled.
                         */
                        backgroundColor: today ? c.accent : v > 0 ? c.accent : c.track,
                        alignItems: 'center',
                      }}
                    >
                      {printAll && !miss && v > 0 && insideLabel(v) ? (
                        <Text
                          style={{
                            fontFamily: c.tokens.fonts.numerals,
                            fontSize: c.tokens.type.microSm,
                            /* chalk white on the amber bar: textInverse is
                               near-black, and read as a smudge on the accent */
                            color: c.chalk,
                            marginTop: 3,
                          }}
                        >
                          {format(v)}
                        </Text>
                      ) : null}
                    </GrowBar>
                  )}
                </Pressable>
              );
            })}
          </View>
          <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 1, backgroundColor: c.steelStrong }} />
        </View>
      </View>
      {labels ? (
        <View style={[{ flexDirection: 'row', gap: 5, marginTop: 5 }, AXIS_LTR]}>
          {order.map((i) => (
            <Text
              key={i}
              style={{
                flex: 1,
                textAlign: 'center',
                fontFamily: c.tokens.fonts.body,
                fontSize: c.tokens.type.microSm,
                color: accentIndex === null ? c.dim : i === (accentIndex ?? n - 1) ? c.accent : c.dim,
              }}
            >
              {labels[i]}
            </Text>
          ))}
        </View>
      ) : null}
      {!labels ? <View style={{ height: 0 }} /> : null}
    </View>
  );
}

/**
 * The day's completion as a 220° gauge: one track, one accent arc, a tick at the
 * end of the track and the figure in the middle. A half gauge reads the number
 * without asking anyone to estimate an angle, and the open bottom keeps the
 * label out of the arc.
 */
export function HalfGauge({
  percent,
  size = 132,
  stroke = 10,
  children,
}: {
  percent: number;
  size?: number;
  stroke?: number;
  children?: React.ReactNode;
}) {
  const c = usePlotColors();
  const target = Math.max(0, Math.min(100, percent));
  /*
   * The ring fills from zero on mount, in the same 480ms as the numbers count.
   * It is the one element on the screen that answers "how much of today is done",
   * so it should arrive as a fill, not as a finished arc.
   */
  const [p, setP] = React.useState(0);
  React.useEffect(() => {
    const start = Date.now();
    const DURATION = 480;
    let raf = 0;
    const tick = () => {
      const t = Math.min(1, (Date.now() - start) / DURATION);
      setP(target * (1 - Math.pow(1 - t, 3)));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target]);
  const r = (size - stroke) / 2;
  const cx = size / 2;
  const cy = size / 2;
  const START = 160;
  const SWEEP = 220;
  const polar = (deg: number) => {
    const rad = (deg * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  };
  const arc = (from: number, to: number) => {
    const a = polar(from);
    const b = polar(to);
    const large = Math.abs(to - from) > 180 ? 1 : 0;
    return `M${a.x},${a.y} A${r},${r} 0 ${large} 1 ${b.x},${b.y}`;
  };
  const end = polar(START + SWEEP);
  const tip = polar(START + (SWEEP * p) / 100);
  return (
    <View style={{ width: size, height: size * 0.82, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size * 0.82}>
        <Path d={arc(START, START + SWEEP)} stroke={c.track} strokeWidth={stroke} fill="none" strokeLinecap="round" />
        {p > 0 ? (
          <Path d={arc(START, START + (SWEEP * p) / 100)} stroke={c.accent} strokeWidth={stroke} fill="none" strokeLinecap="round" />
        ) : null}
        {p > 0 ? <Circle cx={tip.x} cy={tip.y} r={3.2} fill={c.chalk} /> : null}
      </Svg>
      <View style={{ position: 'absolute', alignItems: 'center', top: size * 0.3 }}>{children}</View>
    </View>
  );
}

/** Horizontal bars: Arabic labels keep their full length, the count sits at the bar end. */
export function VolumeRows({
  rows,
  activeIndex,
}: {
  rows: { label: string; value: number; target?: number }[];
  activeIndex?: number;
}) {
  const c = usePlotColors();
  const max = Math.max(...rows.map((r) => Math.max(r.value, r.target ?? 0)), 1);
  return (
    <View style={{ gap: 8 }}>
      {rows.map((r, i) => {
        const active = i === activeIndex;
        return (
          <View key={r.label} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <Text style={{ width: 54, textAlign: 'right', fontFamily: c.tokens.fonts.body, fontSize: c.tokens.type.micro, color: active ? c.chalk : c.muted }}>
              {r.label}
            </Text>
            <View style={{ flex: 1, height: 10, justifyContent: 'center' }}>
              <View style={{ height: 1, backgroundColor: c.track }} />
              {r.target ? (
                <View style={{ position: 'absolute', bottom: 0, top: 0, right: `${(r.target / max) * 100}%`, width: 1, backgroundColor: c.steelStrong }} />
              ) : null}
              {r.value > 0 ? (
                <View
                  style={{
                    position: 'absolute',
                    right: 0,
                    height: 10,
                    width: `${(r.value / max) * 100}%`,
                    borderTopLeftRadius: 3,
                    borderBottomLeftRadius: 3,
                    backgroundColor: active ? c.accent : 'rgba(244, 245, 246, 0.46)',
                  }}
                />
              ) : (
                <View style={{ position: 'absolute', right: 0, width: 8, height: 2, backgroundColor: c.track }} />
              )}
            </View>
            <Text style={{ width: 20, fontFamily: c.tokens.fonts.numerals, fontSize: c.tokens.type.microSm, color: r.value > 0 ? c.chalk : c.dim }}>
              {formatInt(r.value)}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

/** Weight over time: the curve, the start and goal rules, and the latest point. */
export function TrendLine({
  values,
  start,
  goal,
  height = 92,
  format = (v: number) => num(v.toFixed(1)),
  caption = 'متوسط 7 أيام',
  unit,
  showValue = true,
}: {
  values: number[];
  start: number;
  goal?: number;
  height?: number;
  format?: (v: number) => string;
  caption?: string;
  /** Printed after the latest value only, e.g. «كجم». */
  unit?: string;
  /** Off when the card around the plot already prints the latest value. */
  showValue?: boolean;
}) {
  const c = usePlotColors();
  const W = 260;
  const lo = Math.min(start, ...values);
  const hi = Math.max(goal ?? 0, ...values);
  const span = Math.max(0.1, hi - lo);
  // the plot is inset by the end dot's radius so the dot is never clipped
  const DOT = 6;
  const x = (i: number) => (values.length === 1 ? W / 2 : DOT + (i / (values.length - 1)) * (W - DOT * 2));
  const y = (v: number) => Math.min(height - DOT, Math.max(DOT, height - ((v - lo) / span) * height));
  const d = values.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  const last = values[values.length - 1];
  return (
    <View>
      {showValue ? (
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
          <Text style={{ fontFamily: c.tokens.fonts.numerals, fontSize: c.tokens.type.title, color: c.chalk }}>{format(last)}</Text>
          {unit ? <Text style={{ fontFamily: c.tokens.fonts.body, fontSize: c.tokens.type.microSm, color: c.muted }}>{unit}</Text> : null}
        </View>
        {goal ? <Text style={{ fontFamily: c.tokens.fonts.body, fontSize: c.tokens.type.microSm, color: c.dim }}>{`الهدف ${formatInt(goal)}`}</Text> : null}
      </View>
      ) : null}
      <View style={{ height, marginTop: showValue ? 6 : 0 }}>
        <Svg width="100%" height={height} viewBox={`0 0 ${W} ${height}`}>
          {goal ? <Line x1={0} y1={y(goal)} x2={W} y2={y(goal)} stroke={c.steelStrong} strokeWidth={1} strokeDasharray="4 4" /> : null}
          <Line x1={0} y1={y(start)} x2={W} y2={y(start)} stroke={c.track} strokeWidth={1} />
          <Path d={d} stroke={c.steelStrong} strokeWidth={2} fill="none" strokeLinejoin="round" strokeLinecap="round" />
          {/* two marked ends: where he started (hollow) and where he is (accent),
              so the dot on the line answers "where am I" instead of leaving it open */}
          <Circle cx={x(0)} cy={y(values[0])} r={3.5} fill={c.canvas} stroke={c.steelStrong} strokeWidth={1.5} />
          <Circle cx={x(values.length - 1)} cy={y(last)} r={3.5} fill={c.accent} stroke={c.chalk} strokeWidth={1.5} />
        </Svg>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
        <Text style={{ fontFamily: c.tokens.fonts.numerals, fontSize: c.tokens.type.microSm, color: c.dim }}>{`البداية ${format(start)}`}</Text>
        <Text style={{ fontFamily: c.tokens.fonts.body, fontSize: c.tokens.type.microSm, color: c.dim }}>{caption ? caption : `دلوقتي ${format(last)}`}</Text>
      </View>
    </View>
  );
}

/**
 * A line for a measure whose differences are small: hours of sleep over a month or
 * a year. Bars share a baseline at zero, which is right for steps and wrong here:
 * 6.4 and 7.1 draw as the same bar. A line needs no baseline, so the axis runs from
 * the lowest to the highest night, the two ends are printed on the axis, and the
 * mean is a dashed rule across it. Oldest at the right, the newest at the left,
 * like every other plot in the app.
 */
export function SleepLine({
  values,
  labels,
  height = 78,
  format = (v: number) => num(v.toFixed(1)),
}: {
  values: (number | null)[];
  labels: string[];
  height?: number;
  format?: (v: number) => string;
}) {
  const c = usePlotColors();
  const known = values.filter((v): v is number => v !== null);
  const W = 240;
  const DOT = 4;
  /*
   * A line does not need a zero baseline: the bar's length is what lies when the
   * axis is cut, not the distance between two points. So the axis runs a fifth of
   * an hour past the lowest night and a fifth past the highest, and both ends are
   * printed, which keeps the shape readable and the scale honest.
   */
  const rawLo = known.length ? Math.min(...known) : 0;
  const rawHi = known.length ? Math.max(...known) : 1;
  const lo = Math.round((rawLo - 0.2) * 10) / 10;
  const hi = Math.round((rawHi + 0.2) * 10) / 10;
  const span = Math.max(0.1, hi - lo);
  const mean = known.length ? known.reduce((a, b) => a + b, 0) / known.length : 0;
  const n = values.length;
  /* oldest at the right: index 0 is the far right, the newest is the far left */
  const x = (i: number) => (n <= 1 ? W / 2 : DOT + ((n - 1 - i) / (n - 1)) * (W - DOT * 2));
  const y = (v: number) => height - DOT - ((v - lo) / span) * (height - DOT * 2);
  /* one path per run of measured points: a missing week is a gap, not a fall to zero */
  const runs: { i: number; v: number }[][] = [];
  values.forEach((v, i) => {
    if (v === null) return;
    const run = runs[runs.length - 1];
    if (run && run[run.length - 1].i === i - 1) run.push({ i, v });
    else runs.push([{ i, v }]);
  });
  const d = runs
    .map((run) => run.map((p, k) => `${k === 0 ? 'M' : 'L'}${x(p.i).toFixed(1)},${y(p.v).toFixed(1)}`).join(' '))
    .join(' ');
  const axis = { fontFamily: c.tokens.fonts.numerals, fontSize: c.tokens.type.microSm, color: c.dim } as const;
  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'stretch', height }}>
        <View style={{ width: 28, justifyContent: 'space-between' }}>
          <Text style={axis}>{format(hi)}</Text>
          <Text style={axis}>{format(lo)}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Svg width="100%" height={height} viewBox={`0 0 ${W} ${height}`}>
            <Line x1={0} y1={y(mean)} x2={W} y2={y(mean)} stroke={c.steelStrong} strokeWidth={1} strokeDasharray="4 4" />
            <Path d={d} stroke={c.accent} strokeWidth={2} fill="none" strokeLinejoin="round" strokeLinecap="round" />
            {values.map((v, i) =>
              v === null ? null : <Circle key={i} cx={x(i)} cy={y(v)} r={2.5} fill={c.accent} />,
            )}
          </Svg>
          {/* the dashed rule is the mean, named where it starts so it is not guessed */}
          <Text
            pointerEvents="none"
            style={{
              position: 'absolute',
              left: 2,
              /* the name sits clear of its own rule: 26px of air above the dashes,
                 and under them when the mean is too close to the top to fit above */
              top: y(mean) < 30 ? Math.min(height - 14, y(mean) + 6) : y(mean) - 26,
              fontFamily: c.tokens.fonts.body,
              fontSize: c.tokens.type.microSm,
              color: c.dim,
            }}
          >
            {`المتوسط ${format(mean)}`}
          </Text>
        </View>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
        {labels.map((label, i) => (
          <Text key={`${label}-${i}`} style={{ fontFamily: c.tokens.fonts.body, fontSize: c.tokens.type.microSm, color: c.dim }}>
            {label}
          </Text>
        ))}
      </View>
    </View>
  );
}

/** One column per set: height is the load, the reps are printed inside the base. */
export function SetColumns({
  sets,
  previousTop,
  height = 96,
}: {
  sets: { label: string; load: number; reps: number; state: 'done' | 'current' | 'next' }[];
  previousTop?: number;
  height?: number;
}) {
  const c = usePlotColors();
  const max = Math.max(...sets.map((s) => s.load), previousTop ?? 0, 1);
  return (
    <View style={{ position: 'relative', height: height + 30 }}>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 16, height }}>
        {previousTop ? <Rule at={previousTop / max} label={`السابق ${formatInt(previousTop)}`} color={c.steelStrong} /> : null}
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10, height }}>
          {sets.map((s) => {
            const h = Math.max(10, Math.round((s.load / max) * height));
            const isCurrent = s.state === 'current';
            const isNext = s.state === 'next';
            return (
              <View key={s.label} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}>
                <Text style={{ fontFamily: c.tokens.fonts.numerals, fontSize: c.tokens.type.microSm, color: isNext ? c.dim : c.chalk, marginBottom: 3 }}>
                  {formatInt(s.load)}
                </Text>
                <View
                  style={{
                    alignSelf: 'stretch',
                    height: h,
                    borderTopLeftRadius: 3,
                    borderTopRightRadius: 3,
                    borderWidth: isNext ? 1 : 0,
                    borderStyle: isNext ? 'dashed' : 'solid',
                    borderColor: c.track,
                    backgroundColor: isCurrent ? c.accent : isNext ? 'transparent' : c.steelStrong,
                    alignItems: 'center',
                    justifyContent: 'flex-end',
                    paddingBottom: 4,
                  }}
                >
                  <Text
                    style={{
                      fontFamily: c.tokens.fonts.numerals,
                      fontSize: c.tokens.type.microSm,
                      color: isCurrent ? '#1C1F22' : c.dim,
                    }}
                  >
                    {`×${formatInt(s.reps)}`}
                  </Text>
                </View>
              </View>
            );
          })}
        </View>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 1, backgroundColor: c.steelStrong }} />
      </View>
      <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 10 }}>
        {sets.map((s) => (
          <Text
            key={s.label}
            style={{
              flex: 1,
              textAlign: 'center',
              fontFamily: c.tokens.fonts.body,
              fontSize: c.tokens.type.microSm,
              color: s.state === 'current' ? c.accent : c.dim,
            }}
          >
            {s.label}
          </Text>
        ))}
      </View>
    </View>
  );
}

/** Twelve two-hour buckets: the peak is the one datum that carries the accent. */
export function HourBuckets({
  values,
  labels,
  peakIndex,
  height = 64,
  format = (v: number) => formatInt(v),
}: {
  values: number[];
  labels: string[];
  peakIndex: number;
  height?: number;
  format?: (v: number) => string;
}) {
  const c = usePlotColors();
  const max = Math.max(...values, 1);
  return (
    <View>
      <View style={{ position: 'relative', height: height + 22, paddingTop: 22 }}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4, height }}>
          {values.map((_, k) => {
            /* the day starts at the right, the way the week's first day does */
            const i = k;
            const v = values[i];
            const h = v > 0 ? Math.max(3, Math.round((v / max) * height)) : 2;
            /* Every bucket is numbered, not just the peak: a chart that labels one
               column makes the other eleven unreadable. Twelve columns leave ~24px
               each, so a four-figure count is shortened to 1.2k rather than dropped
               or cut. A zero bucket is a real zero here, so it says 0. */
            const short = (n: number) => (n >= 1000 ? `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k` : formatInt(n));
            return (
              <View key={k} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end' }}>
                <Text
                  numberOfLines={1}
                  style={{
                    fontFamily: c.tokens.fonts.numerals,
                    fontSize: c.tokens.type.microSm - 1,
                    color: i === peakIndex ? c.chalk : c.muted,
                    marginBottom: 2,
                  }}
                >
                  {short(v)}
                </Text>
                <GrowBar
                  height={h}
                  delay={k * 22}
                  style={{
                    alignSelf: 'stretch',
                    borderTopLeftRadius: 2,
                    borderTopRightRadius: 2,
                    backgroundColor: i === peakIndex ? c.accent : v > 0 ? c.steel : c.track,
                  }}
                />
              </View>
            );
          })}
        </View>
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 1, backgroundColor: c.steelStrong }} />
      </View>
      {/* its own row with a fixed height: a label that needs two lines used to grow
          this row and land on the caption underneath */}
      <View style={{ flexDirection: 'row', gap: 4, marginTop: 6, height: 16, overflow: 'hidden' }}>
        {values.map((_, k) => {
          const i = k;
          return (
          <Text
            key={k}
            numberOfLines={1}
            style={{
              flex: 1,
              textAlign: 'center',
              fontFamily: c.tokens.fonts.body,
              fontSize: c.tokens.type.microSm,
              lineHeight: 14,
              color: i === peakIndex ? c.accent : c.dim,
            }}
          >
            {i % 3 === 1 ? labels[i] : ''}
          </Text>
          );
        })}
      </View>
    </View>
  );
}

/** One rail: the track is the target, the fill is today, the cap marks the edge. */
export function Rail({
  ratio,
  label,
  value,
  active = false,
}: {
  ratio: number;
  label: string;
  value: string;
  active?: boolean;
}) {
  const c = usePlotColors();
  const p = Math.max(0, Math.min(1, ratio));
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <Text style={{ fontFamily: c.tokens.fonts.body, fontSize: c.tokens.type.caption, color: c.muted }}>{label}</Text>
        <Text style={{ fontFamily: c.tokens.fonts.numerals, fontSize: c.tokens.type.micro, color: c.chalk }}>{value}</Text>
      </View>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: 'rgba(244, 245, 246, 0.09)', overflow: 'hidden' }}>
        <View
          style={{
            position: 'absolute',
            top: 0,
            bottom: 0,
            right: 0,
            width: `${p * 100}%`,
            borderRadius: 4,
            backgroundColor: active ? c.accent : 'rgba(244, 245, 246, 0.46)',
          }}
        />
        {p > 0 && p < 1 ? (
          <View style={{ position: 'absolute', top: 0, bottom: 0, right: `${p * 100}%`, width: 2, backgroundColor: c.chalk }} />
        ) : null}
      </View>
    </View>
  );
}
