import React from 'react';
import { View, Text } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { num } from '../i18n/format';

const WEEK_AR = ['أحد', 'اثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'];

export function CalendarHeader({ month, year }: { month: string; year: number }) {
  const { tokens, direction } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.body, color: tokens.color.text }}>
        {month} {num(year)}
      </Text>
      <View style={{ flexDirection: 'row', gap: 6 }}>
        <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: tokens.color.surfaceRaised, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: tokens.color.textMuted, fontSize: tokens.type.micro }}>{direction === 'rtl' ? '›' : '‹'}</Text>
        </View>
        <View style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: tokens.color.surfaceRaised, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ color: tokens.color.textMuted, fontSize: tokens.type.micro }}>{direction === 'rtl' ? '‹' : '›'}</Text>
        </View>
      </View>
    </View>
  );
}

export function CalendarStrip({ days }: { days: { d: number; label: string; active?: boolean; done?: boolean }[] }) {
  const { tokens } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 6 }}>
      {days.map((day) => (
        <View
          key={day.d}
          style={{
            flex: 1,
            paddingVertical: 8,
            borderRadius: tokens.radius.sm,
            backgroundColor: day.active ? tokens.color.accent : tokens.color.surfaceSunken,
            alignItems: 'center',
            gap: 3,
          }}
        >
          <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.microSm, color: day.active ? tokens.color.textInverse : tokens.color.textDim }}>{day.label}</Text>
          <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.caption, color: day.active ? tokens.color.textInverse : tokens.color.text }}>{num(day.d)}</Text>
          <View style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: day.done ? (day.active ? tokens.color.textInverse : tokens.color.accent) : 'transparent' }} />
        </View>
      ))}
    </View>
  );
}

/**
 * Month grid computed from a real year and month, so its columns can never sit
 * a day off from the strip. Week starts Sunday, matching the header.
 */
export function MonthGrid({ year, month, active }: { year: number; month: number; active?: number }) {
  const { tokens } = useTheme();
  const first = new Date(year, month - 1, 1);
  const daysInMonth = new Date(year, month, 0).getDate();
  const lead = first.getDay();
  const cells: (number | null)[] = [
    ...Array.from({ length: lead }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: (number | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return (
    <View style={{ gap: 6 }}>
      <View style={{ flexDirection: 'row' }}>
        {WEEK_AR.map((w) => (
          <Text key={w} style={{ flex: 1, textAlign: 'center', fontFamily: tokens.fonts.body, fontSize: tokens.type.microSm, color: tokens.color.textDim }}>
            {w}
          </Text>
        ))}
      </View>
      {weeks.map((week, wi) => (
        <View key={wi} style={{ flexDirection: 'row', gap: 2 }}>
          {week.map((d, di) => {
            const isActive = d === active;
            return (
              <View
                key={`${wi}-${di}`}
                style={{
                  flex: 1,
                  height: 34,
                  borderRadius: tokens.radius.xs,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: isActive ? tokens.color.accent : d ? tokens.color.surfaceSunken : 'transparent',
                }}
              >
                {d ? (
                  <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.micro, color: isActive ? tokens.color.textInverse : tokens.color.textMuted }}>{num(d)}</Text>
                ) : null}
              </View>
            );
          })}
        </View>
      ))}
    </View>
  );
}

export function CalendarDay({ day, count, active }: { day: number; count: number; active?: boolean }) {
  const { tokens } = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: 4 }}>
      <View
        style={{
          width: 40,
          height: 40,
          borderRadius: tokens.radius.sm,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: active ? tokens.color.accentSoft : tokens.color.surfaceSunken,
          borderWidth: active ? 1.5 : 0,
          borderColor: tokens.color.accent,
        }}
      >
        <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.caption, color: active ? tokens.color.accent : tokens.color.text }}>{num(day)}</Text>
      </View>
      <View style={{ flexDirection: 'row', gap: 2 }}>
        {Array.from({ length: Math.min(3, count) }).map((_, i) => (
          <View key={i} style={{ width: 4, height: 4, borderRadius: 2, backgroundColor: tokens.color.accent }} />
        ))}
      </View>
    </View>
  );
}

export function WeekStrip({ days }: { days: { label: string; state: 'done' | 'missed' | 'today' | 'rest' | 'upcoming' }[] }) {
  const { tokens } = useTheme();
  const map = {
    done: { bg: tokens.color.accent, fg: tokens.color.textInverse },
    today: { bg: 'transparent', fg: tokens.color.accent },
    missed: { bg: tokens.color.surfaceRaised, fg: tokens.color.textDim },
    rest: { bg: 'transparent', fg: tokens.color.textDim },
    upcoming: { bg: 'transparent', fg: tokens.color.textDim },
  };
  return (
    <View style={{ flexDirection: 'row', gap: 5 }}>
      {days.map((d, i) => (
        <View key={i} style={{ flex: 1, alignItems: 'center' }}>
          {/*
           * The ring goes around the name, as it did before: a fixed 26 px circle cut
           * «خميس» to «خمي», so the pill is as wide as its label instead.
           */}
          <View
            style={{
              minWidth: 30,
              paddingHorizontal: 6,
              height: 26,
              borderRadius: 13,
              backgroundColor: map[d.state].bg,
              borderWidth: d.state === 'rest' || d.state === 'upcoming' ? 1 : d.state === 'today' ? 1.5 : 0,
              borderColor: d.state === 'today' ? tokens.color.accent : tokens.color.line,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Text numberOfLines={1} style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.microSm, color: map[d.state].fg }}>
              {d.label}
            </Text>
          </View>
        </View>
      ))}
    </View>
  );
}

export function DateCell({ day, muted }: { day: number; muted?: boolean }) {
  const { tokens } = useTheme();
  return (
    <View style={{ width: 34, height: 34, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.caption, color: muted ? tokens.color.textDim : tokens.color.text }}>{num(day)}</Text>
    </View>
  );
}

/** Year heatmap: weeks across, weekdays down. Cell shade comes from the accent. */
export function Heatmap({ values, weeks = 26 }: { values: number[]; weeks?: number }) {
  const { tokens } = useTheme();
  const max = Math.max(...values, 1);
  const shade = (v: number) => {
    if (!v) return tokens.color.surfaceSunken;
    const t = v / max;
    if (t > 0.75) return tokens.color.accent;
    if (t > 0.5) return 'rgba(224, 109, 31, 0.72)';
    if (t > 0.25) return 'rgba(224, 109, 31, 0.46)';
    return 'rgba(224, 109, 31, 0.24)';
  };
  return (
    <View style={{ flexDirection: 'row', gap: 3 }}>
      {Array.from({ length: weeks }).map((_, w) => (
        <View key={w} style={{ gap: 3 }}>
          {Array.from({ length: 7 }).map((_, d) => {
            const i = w * 7 + d;
            return <View key={d} style={{ width: 9, height: 9, borderRadius: 2, backgroundColor: shade(values[i] ?? 0) }} />;
          })}
        </View>
      ))}
    </View>
  );
}

export function StreakGrid({ done, total }: { done: number; total: number }) {
  const { tokens } = useTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, maxWidth: 190 }}>
      {Array.from({ length: total }).map((_, i) => (
        <View
          key={i}
          style={{
            width: 14,
            height: 14,
            borderRadius: 4,
            backgroundColor: i < done ? tokens.color.accent : tokens.color.surfaceSunken,
          }}
        />
      ))}
    </View>
  );
}
