import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { useTokens } from '../src/theme/ThemeProvider';
import { GlassPanel, PrimaryButton, GhostButton, TextField, NumberField, Num, FieldLabel, IconButton, BackGlyph, InfoRow, GlassChip } from '../src/index';
import { num, formatInt, countUnit } from '../src/i18n/format';
import { computeTargets, computeBmr, computeTdee, computeWater } from './data';
import { useProfile, waterTargetFor } from './store';
import { MeasurePanel } from './measure-panel';
import { consumeFocus } from './focus';
import { useLang, setLang } from './lang';
import { t as tr } from '../src/i18n/strings';
import { bmiOf, bmiBand } from './onboarding';

/**
 * حسابي — the numbers the whole app is computed from, and the only place that
 * changes them. Everything here is the profile object itself: edit the weight and
 * the calorie and water targets on the other screens move with it.
 */

export function ProfileScreen({
  onBack,
  syncCard,
}: {
  onBack?: () => void;
  /** «احفظ بياناتك», handed in by the app: the card needs the server, the screen does not. */
  syncCard?: React.ReactNode;
} = {}) {
  const t = useTokens();
  const [profile, setProfile] = useProfile();
  const lang = useLang();
  /* The home weight card asked for the weight field before navigating; the request is read once. */
  const [focusWeight, setFocusWeight] = React.useState(false);
  React.useEffect(() => { if (consumeFocus('weight')) setFocusWeight(true); }, []);
  const scrollRef = React.useRef<ScrollView | null>(null);
  /* The panel's y arrives from onLayout, after the first effect would have run, so it is state:
     the scroll re-runs once the layout is known. */
  const [panelY, setPanelY] = React.useState(0);
  React.useEffect(() => {
    if (!focusWeight || !panelY) return undefined;
    const id = setTimeout(() => scrollRef.current?.scrollTo({ y: Math.max(0, panelY - 24), animated: false }), 80);
    return () => clearTimeout(id);
  }, [focusWeight, panelY]);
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
      ref={scrollRef}
      testID="profile-screen"
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 40, gap: 12 }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 40 }}>
        <IconButton testID="back" label={tr(lang, 'action.back')} size="sm" tone="ghost" icon={<BackGlyph size={14} color={t.color.textMuted} />} onPress={() => onBack?.()} />
        <View style={{ flex: 1, alignItems: 'center', gap: 1 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.bodyLg, color: t.color.text }}>{tr(lang, 'account.title')}</Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>
            {profile.name ? profile.name : tr(lang, 'account.noName')}
          </Text>
        </View>
        <View style={{ width: 32 }} />
      </View>

      <GlassPanel padding="lg" intensity={55}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
          <View style={{ gap: 2 }}>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{tr(lang, 'account.bmi')}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
              <Num size={t.type.title}>{num(bmi.toFixed(1))}</Num>
              <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>BMI</Text>
            </View>
          </View>
          <View style={{ flex: 1 }} />
          <Text style={{ fontFamily: t.fonts.bodyMedium, fontSize: t.type.caption, color: t.color.textMuted }}>{bmiBand(bmi, lang)}</Text>
        </View>
      </GlassPanel>

      {editing ? (
        <GlassPanel padding="lg" intensity={50}>
          <View style={{ gap: 14 }}>
            <View style={{ gap: 6 }}>
              <FieldLabel>{tr(lang, 'account.name')}</FieldLabel>
              <TextField value={draft.name ?? ''} onChangeText={(v) => setDraft({ ...draft, name: v })} placeholder={tr(lang, 'account.namePlaceholder')} maxLength={24} />
            </View>
            <View style={{ gap: 6 }}>
              <FieldLabel>{tr(lang, 'account.age')}</FieldLabel>
              <NumberField value={draft.age} onChange={(n) => setDraft({ ...draft, age: n })} min={13} max={90} suffix={tr(lang, 'unit.year')} />
            </View>
            <View style={{ gap: 6 }}>
              <FieldLabel>{tr(lang, 'account.height')}</FieldLabel>
              <NumberField value={draft.heightCm} onChange={(n) => setDraft({ ...draft, heightCm: n })} min={120} max={230} suffix={tr(lang, 'unit.cm')} />
            </View>
            <View style={{ gap: 6 }}>
              <FieldLabel>{tr(lang, 'account.weight')}</FieldLabel>
              <NumberField value={draft.weightKg} onChange={(n) => setDraft({ ...draft, weightKg: n })} min={30} max={250} step={0.5} suffix={tr(lang, 'unit.kg')} />
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <View style={{ flex: 1 }}>
                <PrimaryButton label={tr(lang, 'account.save')} onPress={save} />
              </View>
              <View style={{ flex: 1 }}>
                <GhostButton label={tr(lang, 'account.cancel')} onPress={() => { setDraft(profile); setEditing(false); }} />
              </View>
            </View>
          </View>
        </GlassPanel>
      ) : (
        <GlassPanel padding="lg" intensity={50}>
          <InfoRow label={tr(lang, 'account.name')} value={profile.name || '—'} />
          <InfoRow label={tr(lang, 'account.age')} value={`${formatInt(profile.age)} ${tr(lang, 'unit.year')}`} />
          <InfoRow label={tr(lang, 'account.height')} value={`${formatInt(profile.heightCm)} ${tr(lang, 'unit.cm')}`} />
          <InfoRow label={tr(lang, 'account.weight')} value={`${num(profile.weightKg.toFixed(1))} ${tr(lang, 'unit.kg')}`} />
          <View style={{ marginTop: 12 }}>
            <PrimaryButton label={tr(lang, 'account.edit')} onPress={() => { setDraft(profile); setEditing(true); }} />
          </View>
        </GlassPanel>
      )}

      <GlassPanel padding="lg" intensity={45}>
        <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.label, color: t.color.text, marginBottom: 8 }}>{tr(lang, 'account.computed')}</Text>
        <InfoRow label={tr(lang, 'account.dailyKcal')} value={`${formatInt(Math.round(targets.kcal))} ${tr(lang, 'unit.kcal')}`} />
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim, paddingHorizontal: t.space.xl, paddingBottom: t.space.md, lineHeight: t.type.microSm * t.leading.normal }}>
          {tr(lang, 'account.surplusNote', { n: formatInt(Math.round(targets.kcal - Math.round(computeTdee(profile)))), tdee: formatInt(Math.round(computeTdee(profile))), unit: countUnit(lang, Math.round(targets.kcal - Math.round(computeTdee(profile))), 'kcal') })}
        </Text>
        <InfoRow label={tr(lang, 'account.protein')} value={`${formatInt(Math.round(targets.proteinG))} ${tr(lang, 'unit.gram')}`} />
        <InfoRow label={tr(lang, 'account.water')} value={`${num((waterTargetFor(profile) / 1000).toFixed(1))} ${tr(lang, 'unit.liter')}`} />
        <InfoRow label="BMR" value={`${formatInt(Math.round(computeBmr(profile)))} ${tr(lang, 'unit.kcal')}`} />
        <InfoRow label="احتياجك اليومي" value={`${formatInt(Math.round(computeTdee(profile)))} ${tr(lang, 'unit.kcal')}`} />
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

      <View onLayout={(e) => setPanelY(e.nativeEvent.layout.y)}>
        <MeasurePanel focus={focusWeight ? 'weight' : null} />
      </View>

      {syncCard}

    </ScrollView>
  );
}
