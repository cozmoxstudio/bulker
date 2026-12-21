import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { useTokens } from '../src/theme/ThemeProvider';
import { num, formatInt } from '../src/i18n/format';
import {
  GlassPanel, GlassChip, PrimaryButton, GhostButton, IconButton, BackGlyph, FootprintsIcon, LabeledProgressBar,
} from '../src/index';
import { stepsWeek, lastSeven } from './data';

/**
 * الخطوات — the screen behind the steps card, and the permission gate in front of it.
 *
 * Steps are not something the app can count. They come from the phone's own
 * sensor, through Health Connect, so the screen cannot exist before the user
 * grants that access. That is why the gate is a real state of this screen and
 * not a modal on top of it: with no permission there is nothing to show, and
 * saying so is the honest screen.
 *
 * `StepsGate` is the state with no permission. `StepsScreen` is the state after
 * it: today's number, the same 7 days the card shows, and where they came from.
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

function Header({ onBack }: { onBack?: () => void }) {
  const t = useTokens();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', height: 40 }}>
      <IconButton testID="back" label="رجوع" size="sm" tone="ghost" icon={<BackGlyph size={14} color={t.color.textMuted} />} onPress={() => onBack?.()} />
      <View style={{ flex: 1, alignItems: 'center', gap: 1 }}>
        <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.bodyLg, color: t.color.text }}>الخطوات</Text>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>من Health Connect</Text>
      </View>
      <View style={{ width: 32 }} />
    </View>
  );
}

/** No permission yet: say what is needed and why, and offer the two honest choices. */
export function StepsGate({ onBack, onAllow }: { onBack?: () => void; onAllow?: () => void } = {}) {
  const t = useTokens();
  return (
    <View style={{ flex: 1, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16 }}>
      <Header onBack={onBack} />
      {/* even space between the four things, so nothing pools at the bottom */}
      <View style={{ flex: 1, justifyContent: 'space-evenly' }}>
        <View style={{ alignItems: 'center', gap: 16 }}>
          <View
            style={{
              width: 84, height: 84, borderRadius: 42,
              alignItems: 'center', justifyContent: 'center',
              backgroundColor: t.color.accentSoft, borderWidth: 1, borderColor: t.color.accentLine,
            }}
          >
            <FootprintsIcon size={34} color={t.color.accent} />
          </View>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.title, color: t.color.text, textAlign: 'center' }}>
            الخطوات محتاجة إذنك
          </Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.bodyLg, color: t.color.textMuted, textAlign: 'center', lineHeight: 26, paddingHorizontal: 4 }}>
            التطبيق مش بيعدّ خطواتك بنفسه. بيقراها من حساس الموبايل عن طريق Health Connect، ومش هيقرا حاجة غير الخطوات.
          </Text>
        </View>

        <GlassPanel padding="xl" intensity={45}>
          <View style={{ gap: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>هيتقرا</Text>
              <View style={{ flex: 1 }} />
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.text }}>عدد الخطوات · النهارده وآخر 7 أيام</Text>
            </View>
            <View style={{ height: 1, backgroundColor: t.color.line }} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>مش هيتقرا</Text>
              <View style={{ flex: 1 }} />
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.text }}>الموقع · النوم · النبض</Text>
            </View>
          </View>
        </GlassPanel>

        <View style={{ gap: 10 }}>
          <PrimaryButton label="اسمح بالوصول" fullWidth onPress={() => onAllow?.()} />
          <GhostButton label="مش دلوقتي" onPress={() => onBack?.()} />
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim, textAlign: 'center', lineHeight: 18, paddingTop: 6 }}>
            تقدر تمنح الإذن في أي وقت من إعدادات Health Connect. لحد ما تسمح، الخطوات هتفضل فاضية.
          </Text>
        </View>
      </View>
    </View>
  );
}

/** Two-hour buckets for today, and they add up to the same 7,420 the card shows. */
const todayByHour = [0, 120, 780, 620, 300, 1460, 540, 980, 720, 640, 260, 1000];
const hourLabels = ['6ص', '8ص', '10ص', '12م', '2م', '4م', '6م', '8م', '10م', '12ص', '2ص', '4ص'];

export function StepsScreen({ onBack }: { onBack?: () => void } = {}) {
  const t = useTokens();
  const today = stepsWeek[stepsWeek.length - 1];  // the same 7,420 the Home card shows
  const target = 10000;
  const best = Math.max(...stepsWeek);
  const avg = Math.round(stepsWeek.reduce((a, b) => a + b, 0) / stepsWeek.length);
  const max = Math.max(best, target);

  return (
    <View style={{ flex: 1, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16 }}>
      <Header onBack={onBack} />

      <GlassPanel padding="lg" intensity={55} style={{ marginTop: 12 }}>
        <View style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>النهارده</Text>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim }}>
              {'فاضل '}
              <Num size={11} color={t.color.textDim}>{int(target - today)}</Num>
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
            <Num size={34}>{int(today)}</Num>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim }}>
              {'من '}
              <Num size={12} color={t.color.textDim}>{int(target)}</Num>
              {' خطوة'}
            </Text>
          </View>
          <LabeledProgressBar label="تقدّم اليوم" percent={(today / target) * 100} value="" />
        </View>
      </GlassPanel>

      {/* the seven days the card summarises */}
      <View style={{ marginTop: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 2, marginBottom: 10 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.body, color: t.color.text }}>آخر 7 أيام</Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>خطوات كل يوم</Text>
        </View>
        <GlassPanel padding="lg" intensity={45}>
          <View style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 8, height: 118 }}>
              {stepsWeek.map((v, i) => {
                const isToday = i === stepsWeek.length - 1;
                return (
                  <View key={i} style={{ flex: 1, justifyContent: 'flex-end' }}>
                    <View
                      style={{
                        height: Math.max(6, Math.round((v / max) * 118)),
                        borderRadius: 5,
                        backgroundColor: isToday ? t.color.accent : t.color.surfaceRaised,
                        borderWidth: 1,
                        borderColor: isToday ? t.color.accent : t.color.lineStrong,
                      }}
                    />
                  </View>
                );
              })}
            </View>
            {/* Arabic in SVG text does not shape reliably, so the labels are RN Text, one cell per bar */}
            <View style={{ flexDirection: 'row', gap: 8 }}>
              {lastSeven.map((label, i) => (
                <View key={label} style={{ flex: 1, alignItems: 'center' }}>
                  <Text
                    style={{
                      fontFamily: t.fonts.body,
                      fontSize: 10,
                      color: i === lastSeven.length - 1 ? t.color.accent : t.color.textDim,
                    }}
                  >
                    {label}
                  </Text>
                </View>
              ))}
            </View>
            <View style={{ height: 1, backgroundColor: t.color.line, marginTop: 4 }} />
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>أفضل يوم</Text>
                <Num size={13}>{int(best)}</Num>
              </View>
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>المتوسط</Text>
                <Num size={13}>{int(avg)}</Num>
              </View>
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>أقل يوم</Text>
                <Num size={13}>{int(Math.min(...stepsWeek))}</Num>
              </View>
            </View>
          </View>
        </GlassPanel>
      </View>

      {/* how the day is spread, so the number is not just one figure */}
      <View style={{ marginTop: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 2, marginBottom: 10 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.body, color: t.color.text }}>النهارده بالساعة</Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>كل ساعتين</Text>
        </View>
        <GlassPanel padding="lg" intensity={45}>
          <View style={{ gap: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 5, height: 64 }}>
              {todayByHour.map((v, i) => {
                const peak = Math.max(...todayByHour);
                return (
                  <View key={i} style={{ flex: 1, justifyContent: 'flex-end' }}>
                    <View
                      style={{
                        height: v === 0 ? 3 : Math.max(5, Math.round((v / peak) * 64)),
                        borderRadius: 3,
                        backgroundColor: v === 0 ? t.color.line : i === 5 ? t.color.accent : t.color.surfaceRaised,
                        borderWidth: v === 0 ? 0 : 1,
                        borderColor: i === 5 ? t.color.accent : t.color.lineStrong,
                      }}
                    />
                  </View>
                );
              })}
            </View>
            <View style={{ flexDirection: 'row', gap: 5 }}>
              {hourLabels.map((l, i) => (
                <View key={l} style={{ flex: 1, alignItems: 'center' }}>
                  <Text style={{ fontFamily: t.fonts.body, fontSize: 9, color: t.color.textDim }}>{i % 3 === 0 ? l : ''}</Text>
                </View>
              ))}
            </View>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
              {'أكتر حركة كانت بعد العصر · '}
              <Num size={11} color={t.color.textDim}>{int(1460)}</Num>
              {' خطوة'}
            </Text>
          </View>
        </GlassPanel>
      </View>

      {/* where the number comes from, and what it is not */}
      <View style={{ flex: 1 }} />
      <GlassPanel padding="lg" intensity={40} style={{ marginTop: 0 }}>
        <View style={{ gap: 8 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <FootprintsIcon size={15} color={t.color.textMuted} />
            <Text style={{ fontFamily: t.fonts.bodyMedium, fontSize: t.type.label, color: t.color.text }}>Health Connect</Text>
            <View style={{ flex: 1 }} />
            <GlassChip label="مسموح" />
          </View>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim, lineHeight: 18 }}>
            الخطوات بتتقرا من حساس الموبايل. لو الموبايل مش معاك، الخطوات مش هتتسجل، والتطبيق مش بيزوّدها.
          </Text>
        </View>
      </GlassPanel>
    </View>
  );
}
