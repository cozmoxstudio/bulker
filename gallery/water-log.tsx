import React from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { useTokens } from '../src/theme/ThemeProvider';
import { num, formatInt } from '../src/i18n/format';
import {GlassPanel, GlassChip, PrimaryButton, GhostButton, IconButton, BackGlyph, DropletsIcon, Num, BottomSheet, TextField, NumberField, FieldLabel, CloseGlyph } from '../src/index';
import { waterWeek, lastSeven, todayLabel, waterCupMl, waterBottleMl, waterSegmentsFor, computeWater } from './data';
import { useProfile, trainingMinutesToday, useWater, waterMlTotal, logWater, undoWater, setWaterTotal, useWaterPresets, setWaterPreset } from './store';
import { BarStrip } from '../src/index';
import { SloshGauge } from '../src/components/SloshGauge';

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
  const [profile] = useProfile();
  const log = useWater();
  const TARGET = computeWater(profile, trainingMinutesToday(true));
  const SEGMENTS = waterSegmentsFor(TARGET);
  const total = waterMlTotal(log);
  const filled = Math.floor(total / CUP);
  // today's bar is today's total, not a frozen number: add a glass and the bar grows
  const weekNow = waterWeek.map((v, i) => (i === waterWeek.length - 1 ? total / 1000 : v));
  const done = weekNow.filter((v): v is number => v !== null);
  const avgLitres = done.reduce((a, b) => a + b, 0) / done.length;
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
    <View style={{ flex: 1, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16 }}>
      {/* header, same shape as التغذية */}
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 40 }}>
        <IconButton testID="back" label="رجوع" size="sm" tone="ghost" icon={<BackGlyph size={14} color={t.color.textMuted} />} onPress={() => onBack?.()} />
        <View style={{ flex: 1, alignItems: 'center', gap: 1 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.bodyLg, color: t.color.text }}>المياه</Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{`النهارده · ${todayLabel}`}</Text>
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
              label="مستوى المياه"
              unit="%"
            />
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
                <Num size={11} color={t.color.textMuted}>{dec((TARGET - total) / 1000, 1)}</Num>
                {' لتر · '}
                <Num size={11} color={t.color.textMuted}>{int(filled)}</Num>
                {' من '}
                <Num size={11} color={t.color.textMuted}>{int(SEGMENTS)}</Num>
                {' أجزاء'}
              </Text>
            </View>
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

      {/* the week, so the log is a record and not just today's four rows.
          The card takes the screen's slack: a taller plot reads as deliberate,
          where a dead band between the chart and the buttons reads as broken. */}
      <View style={{ marginTop: 16, flex: 1 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 2, marginBottom: 10 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.body, color: t.color.text }}>الأسبوع</Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
            {'المتوسط '}
            <Num size={11} color={t.color.textDim}>{dec(avgLitres, 1)}</Num>
            {' لتر في اليوم'}
          </Text>
        </View>
        <GlassPanel padding="lg" intensity={45} style={{ flex: 1 }}>
          <View style={{ flex: 1 }}>
            <BarStrip
              fill
              values={weekNow.map((v) => v ?? 0)}
              labels={lastSeven}
              height={196}
              target={TARGET / 1000}
              targetLabel={dec(TARGET / 1000, 1)}
              average={avgLitres}
              format={(v) => dec(v, 1)}
            />
          </View>
        </GlassPanel>
      </View>

      {/* the same two amounts as التغذية, plus taking the last one back */}
      <View style={{ gap: 10, marginTop: 16 }}>
        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <View style={{ flex: 1 }}>
            <PrimaryButton label={`${presets[0].label} ${int(presets[0].amount)} مل`} fullWidth onPress={() => add(presets[0].amount, presets[0].label)} />
          </View>
          <View style={{ flex: 1 }}>
            <GhostButton label={`${presets[1].label} ${int(presets[1].amount)} مل`} onPress={() => add(presets[1].amount, presets[1].label)} />
          </View>
          <IconButton
            testID="water-presets-edit"
            label="تعديل أزرار الإضافة"
            size="sm"
            tone="ghost"
            icon={<PencilGlyph size={15} color={t.color.textMuted} />}
            onPress={() => setEditing(true)}
          />
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <GhostButton label="تراجع" onPress={undo} />
          <View style={{ flex: 1 }} />
          <GlassChip label={`الهدف ${dec(TARGET / 1000, 1)} لتر · ${int(SEGMENTS)} أجزاء من ${int(CUP)} مل`} />
        </View>
      </View>

      {editing ? (
        <View style={StyleSheet.absoluteFill}>
          <Pressable style={[StyleSheet.absoluteFill, { backgroundColor: t.color.scrim }]} onPress={() => setEditing(false)} />
          <View style={{ position: 'absolute', start: 0, end: 0, bottom: 0, paddingBottom: 10 }}>
            <BottomSheet title="أزرار الإضافة">
              <View style={{ gap: 14 }}>
                {presets.map((p, i) => (
                  <View key={i} style={{ gap: 8 }}>
                    <FieldLabel>{i === 0 ? 'الزر الأول' : 'الزر الثاني'}</FieldLabel>
                    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                      <View style={{ flex: 1 }}>
                        <TextField
                          value={p.label}
                          onChangeText={(v) => setWaterPreset(i, { label: v })}
                          placeholder="الاسم"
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
                          suffix="مل"
                        />
                      </View>
                    </View>
                  </View>
                ))}

                <View style={{ gap: 8 }}>
                  <FieldLabel>كمية مش جاهزة</FieldLabel>
                  <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                    <View style={{ width: 148 }}>
                      <NumberField value={custom} onChange={setCustom} min={10} max={3000} step={10} suffix="مل" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <PrimaryButton
                        label={`سجّل ${int(custom)} مل`}
                        fullWidth
                        onPress={() => {
                          add(custom, 'كمية');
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

/** A pencil, the one thing this screen needed and the library did not have. */
function PencilGlyph({ size = 15, color }: { size?: number; color?: string }) {
  return (
    <View style={{ width: size, height: size, transform: [{ rotate: '45deg' }] }}>
      <View style={{ position: 'absolute', start: size * 0.3, top: 0, width: size * 0.36, height: size * 0.78, borderRadius: 1, backgroundColor: color }} />
      <View style={{ position: 'absolute', start: size * 0.34, top: size * 0.74, width: size * 0.28, height: size * 0.24, backgroundColor: color, borderBottomLeftRadius: 1, borderBottomRightRadius: 1 }} />
    </View>
  );
}
