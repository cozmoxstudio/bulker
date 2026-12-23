import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useTokens } from '../src/theme/ThemeProvider';
import { GlassPanel, PrimaryButton, GhostButton, TextField, NumberField, Num, FieldLabel, IconButton, BackGlyph, InfoRow, GlassChip } from '../src/index';
import { num, formatInt } from '../src/i18n/format';
import { computeTargets, computeBmr, computeTdee, computeWater } from './data';
import { useProfile } from './store';
import { useLang, setLang } from './lang';
import { t as tr } from '../src/i18n/strings';
import { bmiOf, bmiBand } from './onboarding';

/**
 * حسابي — the numbers the whole app is computed from, and the only place that
 * changes them. Everything here is the profile object itself: edit the weight and
 * the calorie and water targets on the other screens move with it.
 */

export function ProfileScreen({ onBack }: { onBack?: () => void } = {}) {
  const t = useTokens();
  const [profile, setProfile] = useProfile();
  const lang = useLang();
  const [editing, setEditing] = React.useState(false);
  const [draft, setDraft] = React.useState(profile);

  const targets = computeTargets(profile);
  const bmi = bmiOf(profile.heightCm, profile.weightKg);

  const save = () => {
    setProfile(draft);
    setEditing(false);
  };

  return (
    <ScrollView
      testID="profile-screen"
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 40, gap: 12 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 40 }}>
        <IconButton testID="back" label="رجوع" size="sm" tone="ghost" icon={<BackGlyph size={14} color={t.color.textMuted} />} onPress={() => onBack?.()} />
        <View style={{ flex: 1, alignItems: 'center', gap: 1 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.bodyLg, color: t.color.text }}>حسابي</Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
            {profile.name ? profile.name : 'من غير اسم'}
          </Text>
        </View>
        <View style={{ width: 32 }} />
      </View>

      <GlassPanel padding="lg" intensity={55}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ gap: 2 }}>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>مؤشر كتلة الجسم</Text>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
              <Num size={t.type.title}>{num(bmi.toFixed(1))}</Num>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>BMI</Text>
            </View>
          </View>
          <View style={{ flex: 1 }} />
          <Text style={{ fontFamily: t.fonts.bodyMedium, fontSize: t.type.caption, color: t.color.textMuted }}>{bmiBand(bmi)}</Text>
        </View>
      </GlassPanel>

      {editing ? (
        <GlassPanel padding="lg" intensity={50}>
          <View style={{ gap: 14 }}>
            <View style={{ gap: 6 }}>
              <FieldLabel>الاسم</FieldLabel>
              <TextField value={draft.name ?? ''} onChangeText={(v) => setDraft({ ...draft, name: v })} placeholder="اسمك" maxLength={24} />
            </View>
            <View style={{ gap: 6 }}>
              <FieldLabel>السن</FieldLabel>
              <NumberField value={draft.age} onChange={(n) => setDraft({ ...draft, age: n })} min={13} max={90} suffix="سنة" />
            </View>
            <View style={{ gap: 6 }}>
              <FieldLabel>الطول</FieldLabel>
              <NumberField value={draft.heightCm} onChange={(n) => setDraft({ ...draft, heightCm: n })} min={120} max={230} suffix="سم" />
            </View>
            <View style={{ gap: 6 }}>
              <FieldLabel>الوزن</FieldLabel>
              <NumberField value={draft.weightKg} onChange={(n) => setDraft({ ...draft, weightKg: n })} min={30} max={250} step={0.5} suffix="كجم" />
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <PrimaryButton label="حفظ" onPress={save} />
              </View>
              <View style={{ flex: 1 }}>
                <GhostButton label="إلغاء" onPress={() => { setDraft(profile); setEditing(false); }} />
              </View>
            </View>
          </View>
        </GlassPanel>
      ) : (
        <GlassPanel padding="lg" intensity={50}>
          <InfoRow label="الاسم" value={profile.name || '—'} />
          <InfoRow label="السن" value={`${formatInt(profile.age)} سنة`} />
          <InfoRow label="الطول" value={`${formatInt(profile.heightCm)} سم`} />
          <InfoRow label="الوزن" value={`${num(profile.weightKg.toFixed(1))} كجم`} />
          <View style={{ marginTop: 12 }}>
            <PrimaryButton label="عدّل البيانات" onPress={() => { setDraft(profile); setEditing(true); }} />
          </View>
        </GlassPanel>
      )}

      <GlassPanel padding="lg" intensity={45}>
        <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.label, color: t.color.text, marginBottom: 8 }}>الأرقام المحسوبة منك</Text>
        <InfoRow label="السعرات اليومية" value={`${formatInt(Math.round(targets.kcal))} سعرة`} />
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim, paddingHorizontal: t.space.xl, paddingBottom: t.space.md, lineHeight: t.type.microSm * t.leading.normal }}>
          {`+${formatInt(Math.round(targets.kcal - Math.round(computeTdee(profile))))} سعرة فوق احتياجك اليومي (${formatInt(Math.round(computeTdee(profile)))}): زيادة 15% لبناء العضل، بين 300 و500 سعرة.`}
        </Text>
        <InfoRow label="البروتين" value={`${formatInt(Math.round(targets.proteinG))} جم`} />
        <InfoRow label="المياه" value={`${num((computeWater(profile, 0) / 1000).toFixed(1))} لتر`} />
        <InfoRow label="BMR" value={`${formatInt(Math.round(computeBmr(profile)))} سعرة`} />
        <InfoRow label="TDEE" value={`${formatInt(Math.round(computeTdee(profile)))} سعرة`} />
      </GlassPanel>

      {/* the language is a setting like any other: it changes the app now, and it
          survives a restart */}
      <GlassPanel testID="lang-panel" padding="lg" intensity={45}>
        <View style={{ gap: 10 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.caption, color: t.color.text }}>{tr(lang, 'profile.language')}</Text>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <GlassChip testID="lang-ar" label={tr(lang, 'profile.arabic')} active={lang === 'ar'} onPress={() => setLang('ar')} />
            <GlassChip testID="lang-en" label={tr(lang, 'profile.english')} active={lang === 'en'} onPress={() => setLang('en')} />
          </View>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>{tr(lang, 'profile.languageHint')}</Text>
        </View>
      </GlassPanel>

    </ScrollView>
  );
}
