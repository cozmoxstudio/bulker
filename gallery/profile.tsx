import React from 'react';
import { View, Text, ScrollView } from 'react-native';
import { useTokens } from '../src/theme/ThemeProvider';
import { num, formatInt } from '../src/i18n/format';
import {
  GlassPanel, GlassTabBar, SectionHeaderRow, ListRow, LabeledProgressBar, DangerButton,
  HouseIcon, ClipboardIcon, TrendIcon, PersonIcon, DumbbellIcon, ChevronGlyph, UploadTile,
  Stepper, ChipToggle,
} from '../src/index';
import { plan, computeTargets, activityFactors, ActivityLevel, Sex } from './data';
import { useProfile } from './store';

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

/** One editable field: its Arabic label, then the control. */
function ProfileField({ label, children, testID }: { label: string; children: React.ReactNode; testID?: string }) {
  const t = useTokens();
  return (
    <View testID={testID} style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted, width: 58 }}>{label}</Text>
      <View style={{ flex: 1 }}>{children}</View>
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
  // this screen is the input: every number below is computed from it
  const [profile, setProfile] = useProfile();
  const weight = profile.weightKg;
  const heightCm = profile.heightCm;
  const computed = computeTargets(profile);
  const bmi = computed.bmi;
  const start = profile.startWeightKg;
  const goal = profile.goalWeightKg;
  const reach = computed.progressPct;

  return (
    <View style={{ flex: 1, paddingBottom: 96 }}>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }} showsVerticalScrollIndicator={false}>
      {/* who he is */}
      <View style={{ paddingHorizontal: 16, paddingTop: 10, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: t.color.surfaceRaised, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: t.color.lineStrong }}>
          <Text style={{ fontFamily: t.fonts.bodyBold, fontSize: 22, color: t.color.text }}>م</Text>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.title, color: t.color.text }}>مستخدم</Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{`عضو من ديسمبر 2026 · خطة ${plan.name}`}</Text>
        </View>
      </View>

      <View style={{ paddingHorizontal: 16, marginTop: 14, gap: 12 }}>
        {/* the inputs: every target in the app is computed from these */}
        <GlassPanel padding="lg" intensity={55}>
          <View style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.body, color: t.color.text }}>بياناتك</Text>
              <View style={{ flex: 1 }} />
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>من هنا بتتحسب كل الأهداف</Text>
            </View>
            <ProfileField label="الوزن" testID="field-weight">
              <Stepper
                value={weight}
                unit="كجم"
                onDecrement={() => setProfile({ weightKg: Math.max(30, Math.round((weight - 0.5) * 10) / 10) })}
                onIncrement={() => setProfile({ weightKg: Math.round((weight + 0.5) * 10) / 10 })}
              />
            </ProfileField>
            <ProfileField label="الطول">
              <Stepper
                value={heightCm}
                unit="سم"
                onDecrement={() => setProfile({ heightCm: Math.max(120, heightCm - 1) })}
                onIncrement={() => setProfile({ heightCm: Math.min(220, heightCm + 1) })}
              />
            </ProfileField>
            <ProfileField label="العمر">
              <Stepper
                value={profile.age}
                unit="سنة"
                onDecrement={() => setProfile({ age: Math.max(14, profile.age - 1) })}
                onIncrement={() => setProfile({ age: Math.min(90, profile.age + 1) })}
              />
            </ProfileField>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted, width: 58 }}>الجنس</Text>
              <ChipToggle label="ذكر" selected={profile.sex === 'male'} onPress={() => setProfile({ sex: 'male' as Sex })} />
              <ChipToggle label="أنثى" selected={profile.sex === 'female'} onPress={() => setProfile({ sex: 'female' as Sex })} />
            </View>
            <View style={{ gap: 6 }}>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>النشاط</Text>
              <View testID="field-activity" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {([
                  ['sedentary', 'قليل'],
                  ['light', 'خفيف'],
                  ['moderate', 'متوسط'],
                  ['high', 'عالي'],
                  ['veryHigh', 'عالي جداً'],
                ] as [ActivityLevel, string][]).map(([key, label]) => (
                  <ChipToggle key={key} label={label} selected={profile.activity === key} onPress={() => setProfile({ activity: key })} />
                ))}
              </View>
              <Text style={{ fontFamily: t.fonts.body, fontSize: 9, color: t.color.textDim }}>
                {'معامل النشاط '}
                <Num size={9} color={t.color.textDim}>{dec(activityFactors[profile.activity], 2)}</Num>
              </Text>
            </View>
            <ProfileField label="هدف الوزن" testID="field-goal">
              <Stepper
                value={goal}
                unit="كجم"
                onDecrement={() => setProfile({ goalWeightKg: Math.max(weight + 0.5, Math.round((goal - 0.5) * 10) / 10) })}
                onIncrement={() => setProfile({ goalWeightKg: Math.round((goal + 0.5) * 10) / 10 })}
              />
            </ProfileField>
          </View>
        </GlassPanel>

        {/* the four numbers the prompt asks for */}
        <GlassPanel padding="lg" intensity={55}>
          <View style={{ gap: 12 }}>
            {/* weight and height are the inputs above; these two are computed from them */}
            <View style={{ flexDirection: 'row', gap: 12 }}>
              <Stat label="BMI" value={dec(bmi)} unit="كجم/م²" />
              <View style={{ flex: 1 }} />
              <Stat label="الوصول للهدف" value={`${int(reach)}%`} unit="" />
            </View>
            <LabeledProgressBar label="نسبة الوصول للهدف" percent={reach} value={`${int(reach)}%`} />
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
              {'بدايتك '}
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
      </ScrollView>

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
