import React from 'react';
import { ScrollView, View, Text, Pressable } from 'react-native';
import { useTokens } from '../lib/theme/ThemeProvider';
import { num, formatInt } from '../lib/i18n/format';
import {
  GlassPanel, GlassChip, PrimaryButton, GhostButton, IconButton, BackGlyph, FootprintsIcon, LabeledProgressBar,
  Num,
} from '../lib/index';
import { healthStatus, askForSteps, readStepsWeek, readTodayBuckets, readTodayStepsBoth, type HealthStatus, type StepsReading } from './health';
import { BarStrip, HourBuckets } from '../lib/index';
import { lastSevenDays } from './measure';

const WEEKDAY_AR = ['حد', 'اتنين', 'تلات', 'أربع', 'خميس', 'جمعة', 'سبت'];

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

function Header({ onBack }: { onBack?: () => void }) {
  const t = useTokens();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 40 }}>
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
    <ScrollView
      testID="steps-screen"
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 24, flexGrow: 1 }}
      showsVerticalScrollIndicator={false}
    >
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
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.bodyLg, color: t.color.textMuted, textAlign: 'center', lineHeight: t.type.bodyLg * t.leading.snug, paddingHorizontal: 4 }}>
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
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim, textAlign: 'center', lineHeight: t.type.micro * t.leading.normal, paddingTop: 6 }}>
            تقدر تمنح الإذن في أي وقت من إعدادات Health Connect. لحد ما تسمح، الخطوات هتفضل فاضية.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
}

/** Two-hour bucket labels, 00:00 → 22:00; the values come from the phone. */
const hourLabels = ['6ص', '8ص', '10ص', '12م', '2م', '4م', '6م', '8م', '10م', '12ص', '2ص', '4ص'];

export function StepsScreen({ onBack }: { onBack?: () => void } = {}) {
  const t = useTokens();
  /*
   * The numbers on this screen come from the phone, or the screen says it has none.
   * It used to draw a sample week (7,420 today) as if it were his, which is exactly
   * the "وهمي" he called out. The week array below is only ever the real read.
   */
  const [status, setStatus] = React.useState<HealthStatus>('unsupported');
  const [week, setWeek] = React.useState<(number | null)[] | null>(null);
  const [buckets, setBuckets] = React.useState<number[] | null>(null);
  const [busy, setBusy] = React.useState(false);
  /* The same day counted twice: every record summed, and the records merged where
     they overlap. Two sources double-counting is visible here instead of hidden. */
  const [both, setBoth] = React.useState<StepsReading | null>(null);

  React.useEffect(() => {
    let alive = true;
    (async () => {
      const s = await healthStatus();
      if (!alive) return;
      setStatus(s);
      if (s === 'granted') {
        const days = await readStepsWeek(7);
        const hours = await readTodayBuckets();
        const reading = await readTodayStepsBoth();
        if (alive) {
          if (days.length) setWeek(days);
          setBuckets(hours);
          setBoth(reading);
        }
      }
    })();
    return () => { alive = false; };
  }, []);

  const connect = async () => {
    setBusy(true);
    const s = await askForSteps();
    setStatus(s);
    if (s === 'granted') {
      const days = await readStepsWeek(7);
      const hours = await readTodayBuckets();
      const reading = await readTodayStepsBoth();
      if (days.length) setWeek(days);
      setBuckets(hours);
      setBoth(reading);
    }
    setBusy(false);
  };

  if (status !== 'granted' || !week) {
    return (
      <ScrollView testID="steps-screen" style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 24, flexGrow: 1 }} showsVerticalScrollIndicator={false}>
        <Header onBack={onBack} />
        <GlassPanel padding="lg" intensity={55} style={{ marginTop: 16 }}>
          <View style={{ gap: 10 }}>
            <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.body, color: t.color.text }}>
              {status === 'unsupported' ? 'Health Connect مش متاح على الجهاز' : 'لسه مربوطش بـHealth Connect'}
            </Text>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted, lineHeight: t.type.caption * t.leading.normal }}>
              {status === 'unsupported'
                ? 'الخطوات بتتقرا من Health Connect. لو مش متثبت أو مش متاح على الموبايل، مفيش أرقام تتعرض — ومش بنعرض أرقام من عندنا.'
                : 'الصلاحية بتدّي التطبيق يقرا عدد خطواتك النهارده وآخر ٧ أيام من Health Connect. من غيرها مفيش أرقام.'}
            </Text>
            {status !== 'unsupported' ? <PrimaryButton label={busy ? 'بيفتح الصلاحية…' : 'اربط Health Connect'} onPress={connect} disabled={busy} /> : null}
          </View>
        </GlassPanel>
      </ScrollView>
    );
  }

  /* Only the days the phone has a record for: a missing day is not a zero day. */
  const measured = week.filter((v): v is number => v !== null && Number.isFinite(v));
  const weekLabels = lastSevenDays().map((d) => WEEKDAY_AR[d.getDay()]);
  const today = week[week.length - 1];
  const best = measured.length ? Math.max(...measured) : null;
  const avg = measured.length ? Math.round(measured.reduce((a, b) => a + b, 0) / measured.length) : null;
  const worst = measured.length ? Math.min(...measured) : null;

  return (
    <ScrollView
      testID="steps-screen"
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 24, flexGrow: 1 }}
      showsVerticalScrollIndicator={false}
    >
      <Header onBack={onBack} />

      <GlassPanel padding="lg" intensity={55} style={{ marginTop: 12 }}>
        <View style={{ gap: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between' }}>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>النهارده</Text>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim }}>
              {measured.length === 0 ? 'مفيش قياسات' : `${int(measured.length)} من 7 أيام فيها قياس`}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
            {today === null ? (
              <Text style={{ fontFamily: t.fonts.bodyBold, fontSize: t.type.bodyLg, color: t.color.textMuted }}>النهارده لسه</Text>
            ) : (
              <>
                <Num size={34}>{int(today)}</Num>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textDim }}>خطوة النهارده</Text>
              </>
            )}
          </View>
        </View>
      </GlassPanel>

      {/* one day, two counts: the raw sum and the overlap-merged one */}
      {both ? (
        <GlassPanel testID="steps-both" padding="lg" intensity={45} style={{ marginTop: 12 }}>
          <View style={{ gap: 8 }}>
            <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.caption, color: t.color.text }}>نفس اليوم بحسابين</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>جمع كل السجلات</Text>
                <Num size={20}>{int(both.raw)}</Num>
              </View>
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>بعد دمج التداخل</Text>
                <Num size={20}>{int(both.deduped)}</Num>
              </View>
            </View>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim, lineHeight: t.type.microSm * t.leading.normal }}>
              {both.records === 0
                ? 'مفيش سجلات خطوات النهارده.'
                : both.raw === both.deduped
                  ? `${int(both.records)} سجل، ومفيش تداخل بينهم — الرقمين متساويين.`
                  : `${int(both.records)} سجل، وفيهم تداخل — الفرق ${int(both.raw - both.deduped)} خطوة كانت بتتحسب مرتين.`}
            </Text>
          </View>
        </GlassPanel>
      ) : null}

      {/* the seven days the card summarises */}
      <View style={{ marginTop: 16 }}>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', paddingHorizontal: 2, marginBottom: 10 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.body, color: t.color.text }}>آخر 7 أيام</Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>خطوات كل يوم</Text>
        </View>
        <GlassPanel padding="lg" intensity={45}>
          <View style={{ gap: 8 }}>
            {measured.length === 0 ? (
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted, lineHeight: t.type.caption * t.leading.normal }}>
                مفيش قياسات في آخر 7 أيام، فمفيش رسم. أول ما Health Connect يرجع سجلات، الرسم هيتبني عليها.
              </Text>
            ) : (
            <View testID="steps-week-bars">
            <BarStrip
              values={week.map((v) => v ?? 0)}
              missing={week.map((v) => v === null)}
              labels={weekLabels}
              height={86}
            />
            </View>
            )}
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
              الشرطة القصيرة معناها اليوم ده مفيش له سجل في Health Connect — مختلف عن يوم فيه صفر خطوة
            </Text>
            <View style={{ height: 1, backgroundColor: t.color.line, marginTop: 4 }} />
            <View style={{ flexDirection: 'row', gap: 10, marginTop: 6 }}>
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>أفضل يوم</Text>
                <Num size={13}>{best === null ? '—' : int(best)}</Num>
              </View>
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>المتوسط</Text>
                <Num size={13}>{avg === null ? '—' : int(avg)}</Num>
              </View>
              <View style={{ flex: 1, gap: 1 }}>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>أقل يوم</Text>
                <Num size={13}>{worst === null ? '—' : int(worst)}</Num>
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
            {buckets && buckets.some((v) => v > 0) ? (
              <>
                <HourBuckets values={buckets} labels={hourLabels} peakIndex={buckets.indexOf(Math.max(...buckets))} height={62} />
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
                  {'أعلى ساعتين في اليوم · العمود الملوّن · من Health Connect · الساعة الفاضية صفر خطوة فعلًا لأن اليوم نفسه فيه سجلات'}
                </Text>
              </>
            ) : (
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim, lineHeight: t.type.micro * t.leading.normal }}>
                مفيش قياسات لكل ساعتين لحد دلوقتي، فمفيش رسم. أول ما Health Connect يرجع سجلات النهارده الرسم هيظهر.
              </Text>
            )}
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
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim, lineHeight: t.type.micro * t.leading.normal }}>
            الخطوات بتتقرا من حساس الموبايل. لو الموبايل مش معاك، الخطوات مش هتتسجل، والتطبيق مش بيزوّدها.
          </Text>
        </View>
      </GlassPanel>
    </ScrollView>
  );
}
