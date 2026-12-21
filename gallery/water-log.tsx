import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTokens } from '../src/theme/ThemeProvider';
import { num, formatInt } from '../src/i18n/format';
import { GlassPanel, GlassChip, PrimaryButton, GhostButton, IconButton, BackGlyph, DropletsIcon } from '../src/index';
import { weekDays, waterLog, waterTotalMl } from './data';

/**
 * سجل المياه — the screen behind the water card.
 *
 * The card on Home quick-adds a glass without leaving the screen; this is where
 * the day itself lives: what was drunk and when, the same 250 ml steps, and a
 * way to take the last one back. 2.5 L is ten glasses of 250 ml, and every
 * number here is that arithmetic: 250 + 250 + 750 + 250 = 1,500 ml of 2,500.
 */

const int = (v: number) => formatInt(v);
const dec = (v: number, d = 1) => num(v.toFixed(d));

function Num({ children, size = 13, color }: { children: React.ReactNode; size?: number; color?: string }) {
  const t = useTokens();
  return (
    <Text
      style={{
        fontFamily: t.fonts.numerals,
        fontSize: size,
        color: color ?? t.color.text,
        fontFeatureSettings: '"locl" 0',
        fontVariant: ['tabular-nums'],
      }}
    >
      {children}
    </Text>
  );
}

const CUP = 250;
const TARGET = 2500;

/** Litres per day, one per weekDays entry. Days after today have no reading yet. */
const week: (number | null)[] = [1.8, 2.2, 1.4, 2.5, 1.5, null, null];

const log = waterLog;

export function WaterLog({ onBack }: { onBack?: () => void } = {}) {
  const t = useTokens();
  const [, bump] = React.useState(0);
  const total = waterTotalMl();
  const cups = total / CUP;
  // today's bar is today's total, not a frozen number: add a glass and the bar grows
  const todayIdx = weekDays.findIndex((d) => d.state === 'today');
  const weekNow = week.map((v, i) => (i === todayIdx ? total / 1000 : v));
  const done = weekNow.filter((v): v is number => v !== null);
  const avgLitres = done.reduce((a, b) => a + b, 0) / done.length;
  const add = (amount: number, kind: string) => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    waterLog.push({ time: `${hh}:${mm}`, amount, kind });
    bump((n) => n + 1);
  };
  const undo = () => {
    if (waterLog.length > 1) { waterLog.pop(); bump((n) => n + 1); }
  };

  return (
    <View style={{ flex: 1, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16 }}>
      {/* header, same shape as التغذية */}
      <View style={{ flexDirection: 'row', alignItems: 'center', height: 40 }}>
        <IconButton testID="back" label="رجوع" size="sm" tone="ghost" icon={<BackGlyph size={14} color={t.color.textMuted} />} onPress={() => onBack?.()} />
        <View style={{ flex: 1, alignItems: 'center', gap: 1 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.bodyLg, color: t.color.text }}>المياه</Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>النهارده · الأربع</Text>
        </View>
        <View style={{ width: 32 }} />
      </View>

      {/* the day so far */}
      <GlassPanel padding="lg" intensity={55} style={{ marginTop: 12 }}>
        <View style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <DropletsIcon size={18} color={t.color.accent} />
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5 }}>
                <Num size={30}>{dec(total / 1000, total % 500 === 0 ? 1 : 2)}</Num>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim }}>
                  {'من '}
                  <Num size={12} color={t.color.textDim}>{dec(TARGET / 1000)}</Num>
                  {' لتر'}
                </Text>
              </View>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted }}>
                {'فاضل '}
                <Num size={11} color={t.color.textMuted}>{dec((TARGET - total) / 1000, (TARGET - total) % 500 === 0 ? 1 : 2)}</Num>
                {' لتر · '}
                <Num size={11} color={t.color.textMuted}>{int(cups)}</Num>
                {' من 10 أكواب'}
              </Text>
            </View>
          </View>
          {/* one cell per glass: the same ten steps the Home card shows */}
          <View style={{ flexDirection: 'row', gap: 3 }}>
            {Array.from({ length: TARGET / CUP }).map((_, i) => (
              <View key={i} style={{ flex: 1, height: 5, borderRadius: 3, backgroundColor: i < cups ? t.color.accent : t.color.line }} />
            ))}
          </View>
        </View>
      </GlassPanel>

      {/* today's glasses */}
      <View style={{ marginTop: 16, gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 2 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.body, color: t.color.text }}>النهارده</Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
            <Num size={11} color={t.color.textDim}>{int(log.length)}</Num>
            {' تسجيلات'}
          </Text>
        </View>
        <GlassPanel padding="xxs" intensity={45}>
          <View>
            {log.map((e, i) => (
              <View key={e.time}>
                {i > 0 ? <View style={{ height: 1, backgroundColor: t.color.line, marginHorizontal: t.space.xl }} /> : null}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: t.space.xl }}>
                  <Num size={12} color={t.color.textMuted}>{e.time}</Num>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontFamily: t.fonts.bodyMedium, fontSize: t.type.label, color: t.color.text }}>{e.kind}</Text>
                  </View>
                  <Num size={13}>{int(e.amount)}</Num>
                  <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>مل</Text>
                </View>
              </View>
            ))}
          </View>
        </GlassPanel>
      </View>

      {/* the week, so the log is a record and not just today's four rows */}
      <View style={{ marginTop: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 2, marginBottom: 10 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.body, color: t.color.text }}>الأسبوع</Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
            {'المتوسط '}
            <Num size={11} color={t.color.textDim}>{dec(avgLitres, 1)}</Num>
            {' لتر في اليوم'}
          </Text>
        </View>
        <GlassPanel padding="lg" intensity={45}>
          <View style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, height: 104 }}>
              {weekNow.map((v, i) => {
                const isToday = weekDays[i].state === 'today';
                const h = v === null ? 6 : Math.max(6, Math.round((v / (TARGET / 1000)) * 104));
                return (
                  <View key={i} style={{ flex: 1, justifyContent: 'flex-end' }}>
                    <View
                      style={{
                        height: h,
                        borderRadius: 5,
                        backgroundColor: v === null ? 'transparent' : isToday ? t.color.accent : t.color.surfaceRaised,
                        borderWidth: 1,
                        borderColor: v === null ? t.color.line : isToday ? t.color.accent : t.color.lineStrong,
                      }}
                    />
                  </View>
                );
              })}
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {weekDays.map((d) => (
                <View key={d.label} style={{ flex: 1, alignItems: 'center' }}>
                  <Text style={{ fontFamily: t.fonts.body, fontSize: 10, color: d.state === 'today' ? t.color.accent : t.color.textDim }}>{d.label}</Text>
                </View>
              ))}
            </View>
          </View>
        </GlassPanel>
      </View>

      <View style={{ flex: 1 }} />

      {/* the same two amounts as التغذية, plus taking the last one back */}
      <View style={{ gap: 10, marginTop: 16 }}>
        <View style={{ flexDirection: 'row', gap: 10 }}>
          <View style={{ flex: 1 }}>
            <PrimaryButton label="كوب 250 مل" fullWidth onPress={() => add(250, 'كوب')} />
          </View>
          <View style={{ flex: 1 }}>
            <GhostButton label="زجاجة 750 مل" onPress={() => add(750, 'زجاجة')} />
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <GhostButton label="تراجع" onPress={undo} />
          <View style={{ flex: 1 }} />
          <GlassChip label="الهدف 2.5 لتر · 10 أكواب من 250 مل" />
        </View>
      </View>
    </View>
  );
}
