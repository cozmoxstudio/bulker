import React from 'react';
import { View, Text, Pressable, StyleSheet, ScrollView } from 'react-native';
import { useTokens } from '../lib/theme/ThemeProvider';
import { num, formatInt } from '../lib/i18n/format';
import {GlassPanel, GlassChip, PrimaryButton, GhostButton, IconButton, BackGlyph, DropletsIcon, Num, BottomSheet, TextField, NumberField, FieldLabel, CloseGlyph } from '../lib/index';
import { lastSeven, todayLabel, waterCupMl, waterBottleMl, waterSegmentsFor, computeWater } from './data';
import { useProfile, waterTargetFor, useWater, waterMlTotal, logWater, undoWater, setWaterTotal, useWaterPresets, setWaterPreset, useWaterHistory } from './store';
import { seriesFromLog } from './measure';
import { useLang } from './lang';
const presetLabel = (label: string, lang: 'ar' | 'en') =>
  lang === 'ar' ? label : label === 'كوب' ? 'Glass' : label === 'زجاجة' ? 'Bottle' : label;
import { t as tr } from '../lib/i18n/strings';
import { BarStrip } from '../lib/index';
import { SloshGauge } from '../lib/components/SloshGauge';

/**
 * سجل المياه — the screen behind the water card.
 *
 * The card on Home quick-adds a glass without leaving the screen; this is where
 * the day itself lives: what was drunk and when, the same 250 ml cup, and a
 * way to take the last one back. The day's target is 2,400 ml (37.5 ml/kg), so
 * the rack is ten segments of 240 ml; the cup itself is still 250 ml.
 * 250 + 250 + 750 + 250 = 1,500 ml of 2,400.
 */

const int = (v: number) => formatInt(v);
const dec = (v: number, d = 1) => num(v.toFixed(d));

const CUP = waterCupMl;



export function WaterLog({ onBack }: { onBack?: () => void } = {}) {
  const t = useTokens();
  const lang = useLang();
  const [profile] = useProfile();
  const log = useWater();
  const TARGET = waterTargetFor(profile);
  const SEGMENTS = waterSegmentsFor(TARGET);
  const total = waterMlTotal(log);
  const filled = Math.floor(total / CUP);
  /*
   * The calendar week, Saturday first, in the order Egypt reads a week: سبت on the
   * right, جمعة on the left. Only today has a value - the log keeps no history yet,
   * so the other six slots are empty rather than filled with sample litres, and the
   * average is computed from the days that actually have a number.
   */
  /*
   * Every day he logged water is a point; a day he did not is an empty slot. The
   * store keeps the totals day by day, and today is always the live log, so this
   * week fills itself in as he uses the app instead of being written in the code.
   */
  const waterHistory = useWaterHistory();
  const waterSeries = seriesFromLog(waterHistory, 1);
  const weekSlots = waterSeries.slots.map((s2) => ({
    label: s2.label,
    value: s2.value === null ? null : s2.value / 1000,
    isToday: s2.isToday,
  }));
  const done = weekSlots.map((s2) => s2.value).filter((v): v is number => v !== null && v > 0);
  const avgLitres = done.length ? done.reduce((a, b) => a + b, 0) / done.length : null;
  const add = (amount: number, kind: string) => logWater(amount, kind);
  const undo = () => undoWater();

  // While a finger is on the gauge the screen shows the dragged level, not the
  // stored one; the store is written once, on release, so a drag is one entry.
  const presets = useWaterPresets();
  // The quick-add row is his: a name and an amount per button, edited in place in
  // the sheet below and written straight to the store as he types.
  const [editing, setEditing] = React.useState(false);
  const [custom, setCustom] = React.useState(300);
  const [preview, setPreview] = React.useState<number | null>(null);
  const shownMl = preview ?? total;
  const level = TARGET > 0 ? Math.max(0, Math.min(100, (shownMl / TARGET) * 100)) : 0;
  const commitLevel = (v: number) => {
    setPreview(null);
    setWaterTotal(Math.round((v / 100) * TARGET));
  };

  return (
    <View style={{ flex: 1 }}>
      {/* the day can be longer than the phone; the sheet below stays outside the scroll */}
      <ScrollView
        testID="water-screen"
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 24 }}
        showsVerticalScrollIndicator={false}
      >
      {/* header, same shape as التغذية */}
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 40 }}>
        <IconButton testID="back" label={tr(lang, 'action.back')} size="sm" tone="ghost" icon={<BackGlyph size={14} color={t.color.textMuted} />} onPress={() => onBack?.()} />
        <View style={{ flex: 1, alignItems: 'center', gap: 1 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.bodyLg, color: t.color.text }}>{tr(lang, 'water.title')}</Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{tr(lang, 'water.todayWith', { label: lang === 'ar' ? todayLabel : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date().getDay()] })}</Text>
        </View>
        <View style={{ width: 32 }} />
      </View>

      {/* the day so far */}
      <GlassPanel padding="lg" intensity={55} style={{ marginTop: 12 }}>
        <View style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <SloshGauge
              testID="water-slosh"
              value={preview === null ? level : undefined}
              onChange={(v) => setPreview(Math.round((v / 100) * TARGET))}
              onChangeComplete={commitLevel}
              interactive
              showValue={false}
              width={112}
              height={220}
              radius={24}
              ticks={5}
              liquidColor={t.color.accent}
              glassColor={t.color.surfaceSunken}
              label={tr(lang, 'water.level')}
              unit="%"
            />
            <View style={{ flex: 1, gap: 2 }}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 5 }}>
                <Num size={30}>{total === 0 ? '0' : dec(total / 1000, Number.isInteger(total / 100) ? 1 : 2)}</Num>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim }}>
                  {`${tr(lang, 'unit.of')} `}
                  <Num size={12} color={t.color.textDim}>{dec(TARGET / 1000)}</Num>
                  {` ${tr(lang, 'unit.liter')}`}
                </Text>
              </View>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted }}>
                {lang === 'ar' ? 'فاضل ' : `${dec((TARGET - total) / 1000, 1)} ${tr(lang, 'unit.liter')} left · `}
                <Num size={11} color={t.color.textMuted}>{lang === 'ar' ? dec((TARGET - total) / 1000, 1) : int(filled)}</Num>
                {lang === 'ar' ? ` ${tr(lang, 'unit.liter')} · ` : ` ${tr(lang, 'unit.of')} `}
                <Num size={11} color={t.color.textMuted}>{lang === 'ar' ? int(filled) : int(SEGMENTS)}</Num>
                {lang === 'ar' ? ` ${tr(lang, 'unit.of')} ` : ' '}
                {lang === 'ar' ? <Num size={11} color={t.color.textMuted}>{int(SEGMENTS)}</Num> : null}
                {lang === 'ar' ? ' أجزاء' : tr(lang, 'water.glasses')}
              </Text>
            </View>
          </View>

        </View>
      </GlassPanel>

      {/* today's glasses */}
      <View style={{ marginTop: 16, gap: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 2 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.body, color: t.color.text }}>{tr(lang, 'water.today')}</Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
            {tr(lang, 'water.entries', { n: int(log.length) })}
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
                  <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{tr(lang, 'water.ml')}</Text>
                </View>
              </View>
            ))}
          </View>
        </GlassPanel>
      </View>

      {/* the week, so the log is a record and not just today's four rows.
          The card takes the screen's slack: a taller plot reads as deliberate,
          where a dead band between the chart and the buttons reads as broken. */}
      <View style={{ marginTop: 16, flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 2, marginBottom: 10 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.body, color: t.color.text }}>{tr(lang, 'water.week')}</Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
            {avgLitres === null ? (
              tr(lang, 'water.noEntries')
            ) : (
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
                {tr(lang, 'water.average', { a: dec(avgLitres, 1) })}
              </Text>
            )}
          </Text>
        </View>
        <GlassPanel padding="lg" intensity={45} style={{ flex: 1 }}>
          {done.length === 0 ? (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              <Text style={{ fontFamily: t.fonts.bodyMedium, fontSize: t.type.caption, color: t.color.textMuted, textAlign: 'center' }}>
                {tr(lang, 'water.emptyWeek')}
              </Text>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim, textAlign: 'center' }}>
                {tr(lang, 'water.emptyWeekHint')}
              </Text>
            </View>
          ) : (
          <View style={{ flex: 1 }}>
            {/* no `fill`: a flex:1 plot inside a scroll view's content has no height
                to take, so the rules collapsed onto one line and the bars vanished */}
            <BarStrip
              values={weekSlots.map((w) => w.value ?? 0)}
              /* A day with no entry is not a zero-litre day: it keeps its column and
                 a dash, and gets no number, so the chart never invents a 0. */
              missing={weekSlots.map((w) => w.value === null)}
              labels={weekSlots.map((w) => w.label)}
              height={196}
              printAll
              target={TARGET / 1000}
              targetLabel={tr(lang, 'water.target', { a: dec(TARGET / 1000, 1) })}
              average={avgLitres}
              format={(v) => dec(v, 1)}
            />
          </View>
          )}
        </GlassPanel>
      </View>

      {/* the same two amounts as التغذية, plus taking the last one back */}
      <View style={{ gap: 10, marginTop: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 2 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.body, color: t.color.text }}>{tr(lang, 'water.quickAdd')}</Text>
          <Pressable
            testID="water-presets-edit"
            accessibilityRole="button"
            hitSlop={10}
            onPress={() => setEditing(true)}
            style={{ minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' }}
          >
            <Text style={{ fontFamily: t.fonts.bodyMedium, fontSize: t.type.label, color: t.color.accent }}>{tr(lang, 'water.edit')}</Text>
          </Pressable>
        </View>
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <PrimaryButton label={`${presetLabel(presets[0].label, lang)} ${int(presets[0].amount)} ${tr(lang, 'water.ml')}`} fullWidth onPress={() => add(presets[0].amount, presets[0].label)} />
          </View>
          <View style={{ flex: 1 }}>
            <GhostButton label={`${presetLabel(presets[1].label, lang)} ${int(presets[1].amount)} ${tr(lang, 'water.ml')}`} onPress={() => add(presets[1].amount, presets[1].label)} />
          </View>
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          {/* nothing logged yet: an undo that cannot undo reads as a dead button */}
          <GhostButton label={tr(lang, 'water.undo')} onPress={undo} disabled={log.length === 0} />
          <View style={{ flex: 1 }} />
          <GlassChip label={tr(lang, 'water.presetChip', { a: dec(TARGET / 1000, 1), b: int(SEGMENTS), c: int(CUP) })} />
        </View>
      </View>

      </ScrollView>

      {editing ? (
        <View style={StyleSheet.absoluteFill}>
          <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: t.color.scrim }]} onPress={() => setEditing(false)} />
          <View style={{ position: 'absolute', start: 0, end: 0, bottom: 0, paddingBottom: 10 }}>
            <BottomSheet title={tr(lang, 'water.presetsTitle')}>
              <View style={{ gap: 14 }}>
                {presets.map((p, i) => (
                  <View key={i} style={{ gap: 8 }}>
                    <FieldLabel>{i === 0 ? tr(lang, 'water.firstButton') : tr(lang, 'water.secondButton')}</FieldLabel>
                    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                      <View style={{ flex: 1 }}>
                        <TextField
                          value={p.label}
                          onChangeText={(v) => setWaterPreset(i, { label: v })}
                          placeholder={tr(lang, 'water.namePlaceholder')}
                          maxLength={12}
                        />
                      </View>
                      <View style={{ width: 148 }}>
                        <NumberField
                          value={p.amount}
                          onChange={(n) => setWaterPreset(i, { amount: n })}
                          min={30}
                          max={2000}
                          step={30}
                          suffix={tr(lang, 'water.ml')}
                        />
                      </View>
                    </View>
                  </View>
                ))}

                <View style={{ gap: 8 }}>
                  <FieldLabel>{tr(lang, 'water.customAmount')}</FieldLabel>
                  <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                    <View style={{ width: 148 }}>
                      <NumberField value={custom} onChange={setCustom} min={10} max={3000} step={10} suffix={tr(lang, 'water.ml')} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <PrimaryButton
                        label={tr(lang, 'water.logAmount', { n: int(custom) })}
                        fullWidth
                        onPress={() => {
                          add(custom, tr(lang, 'water.custom'));
                          setEditing(false);
                        }}
                      />
                    </View>
                  </View>
                </View>
              </View>
            </BottomSheet>
          </View>
        </View>
      ) : null}
    </View>
  );
}
