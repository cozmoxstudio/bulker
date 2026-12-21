import React from 'react';
import { View, Text } from 'react-native';
import { useTokens } from '../src/theme/ThemeProvider';
import { num, formatInt } from '../src/i18n/format';
import {
  GlassPanel, GlassTabBar, SectionHeaderRow, ListRow, LabeledProgressBar, DangerButton,
  HouseIcon, ClipboardIcon, TrendIcon, PersonIcon, DumbbellIcon, ChevronGlyph, UploadTile,
} from '../src/index';
import { profile, plan } from './data';

/**
 * حسابي.
 *
 * The build prompt lists this screen's contents: photo and username at the top;
 * weight, height, BMI and the goal percentage; a BMI calculator that says it does
 * not tell muscle from fat; changing the plan and the goal without wiping the
 * history; before-and-after progress photos; notification settings; and deleting
 * the account.
 *
 * The four numbers are the engine's own worked example (S2 p3): 64.5 kg now,
 * 178 cm, BMI 20.4, and the goal percentage is its published 24% —
 * (64.5 − 61.2) / (75 − 61.2) = 0.239.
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

/** A disclosure chevron that points the RTL way (left). */
function ChevronBack() {
  return (
    <View style={{ transform: [{ rotate: '180deg' }] }}>
      <ChevronGlyph size={12} color="#7C858C" />
    </View>
  );
}

function Stat({ label, value, unit }: { label: string; value: string; unit: string }) {
  const t = useTokens();
  return (
    <View style={{ flex: 1, gap: 1 }}>
      <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{label}</Text>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 4 }}>
        <Num size={20}>{value}</Num>
        <Text style={{ fontFamily: t.fonts.body, fontSize: 10, color: t.color.textMuted, marginBottom: 3 }}>{unit}</Text>
      </View>
    </View>
  );
}

export function ProfileScreen({ go }: { go?: (s: any) => void } = {}) {
  const t = useTokens();
  const weight = profile.weightKg;
  const heightCm = profile.heightCm;
  const bmi = weight / Math.pow(heightCm / 100, 2);
  const start = profile.startWeightKg;
  const goal = profile.goalWeightKg;
  const reach = Math.round(((weight - start) / (goal - start)) * 100);

  return (
    <View style={{ flex: 1, paddingBottom: 96 }}>
      {/* who he is */}
      <View style={{ paddingHorizontal: 16, paddingTop: 10, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: t.color.surfaceRaised, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: t.color.lineStrong }}>
          <Text style={{ fontFamily: t.fonts.bodyBold, fontSize: 22, color: t.color.text }}>م</Text>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.title, color: t.color.text }}>محمد إبراهيم</Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{`عضو من ديسمبر 2026 · خطة ${plan.name}`}</Text>
        </View>
      </View>

      <View style={{ paddingHorizontal: 16, marginTop: 14, gap: 12 }}>
        {/* the four numbers the prompt asks for */}
        <GlassPanel padding="lg" intensity={55}>
          <View style={{ gap: 12 }}>
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Stat label="الوزن" value={dec(weight)} unit="كجم" />
              <Stat label="الطول" value={int(heightCm)} unit="سم" />
              <Stat label="BMI" value={dec(bmi)} unit="كجم/م²" />
            </View>
            <LabeledProgressBar label="نسبة الوصول للهدف" percent={reach} value={`${int(reach)}%`} />
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
              {'بدأت من '}
              <Num size={11} color={t.color.textMuted}>{dec(start)}</Num>
              {' كجم · الهدف '}
              <Num size={11} color={t.color.textMuted}>{int(goal)}</Num>
              {' كجم'}
            </Text>
          </View>
        </GlassPanel>

        {/* the calculator, with its caveat */}
        <GlassPanel padding="lg" intensity={45}>
          <View style={{ gap: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.body, color: t.color.text }}>حاسبة BMI</Text>
              <View style={{ flex: 1 }} />
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
                <Num size={11} color={t.color.textMuted}>{dec(weight)}</Num>
                {' ÷ ('}
                <Num size={11} color={t.color.textMuted}>{dec(heightCm / 100, 2)}</Num>
                {' × '}
                <Num size={11} color={t.color.textMuted}>{dec(heightCm / 100, 2)}</Num>
                {')'}
              </Text>
            </View>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim, lineHeight: 18 }}>
              {'BMI ما بيفرقش بين العضل والدهون، فممكن يبان عالي وانت عضلاتك كتير. خده مؤشر مش حكم.'}
            </Text>
          </View>
        </GlassPanel>

        <GlassPanel padding="xxs" intensity={45}>
          <View>
            <View testID="profile-change-plan">
              <ListRow title="تغيير الخطة" subtitle="من غير ما يتسح السجل" trailing={<ChevronBack />} onPress={() => go?.('picker')} />
            </View>
            <View style={{ height: 1, backgroundColor: t.color.line, marginHorizontal: t.space.xl }} />
            <ListRow title="تغيير الهدف" subtitle={`الوزن المستهدف ${int(goal)} كجم`} trailing={<ChevronBack />} />
            <View style={{ height: 1, backgroundColor: t.color.line, marginHorizontal: t.space.xl }} />
            <ListRow title="إعدادات الإشعارات" subtitle="التمرين · المياه · المراجعة الأسبوعية" trailing={<ChevronBack />} />
          </View>
        </GlassPanel>

        <View>
          <SectionHeaderRow title="صور التقدم" />
          <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: 4 }}>
            <View style={{ width: 104 }}>
              <UploadTile label="قبل" />
            </View>
            <View style={{ width: 104 }}>
              <UploadTile label="بعد" />
            </View>
            <View style={{ flex: 1 }} />
          </View>
        </View>

        <DangerButton label="مسح الحساب" onPress={() => {}} />
      </View>

      <GlassTabBar
        active={3}
        items={[
          { label: 'الرئيسية', icon: <HouseIcon size={23} color={t.color.textMuted} />, onPress: () => go?.('home') },
          { label: 'الخطة', icon: <ClipboardIcon size={22} color={t.color.textMuted} />, onPress: () => go?.('plan') },
          { label: 'التقدم', icon: <TrendIcon size={23} strokeWidth={2.4} color={t.color.textMuted} />, onPress: () => go?.('home') },
          { label: 'حسابي', icon: <PersonIcon size={24} color={t.color.accent} />, onPress: () => go?.('profile') },
        ]}
        fab={{ label: 'ابدأ تمرين', icon: <DumbbellIcon size={23} color={t.color.textInverse} />, onPress: () => go?.('workout') }}
        fabInline
        style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}
      />
    </View>
  );
}
