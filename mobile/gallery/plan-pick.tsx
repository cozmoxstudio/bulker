import React from 'react';
import { ScrollView, View, Text } from 'react-native';
import { useTokens } from '../lib/theme/ThemeProvider';
import { num, formatInt, countUnit } from '../lib/i18n/format';
import {
  GlassPanel, GlassChip, SectionHeaderRow, PrimaryButton, OutlineButton, Badge, CheckGlyph, IconButton, BackGlyph, Num,
} from '../lib/index';
import { planFor } from './data';
import { useProfile } from './store';
import { useLang } from './lang';
import { t as tr } from '../lib/i18n/strings';

/**
 * الخطة, before a plan is chosen.
 *
 * The build prompt asks for this state explicitly: the suitable plans, one of
 * them recommended, and the reason for the recommendation. Only Upper / Lower
 * exists in full in the research file, so the other two are shown as drafts that
 * still need his approval — the prompt says to show them before they are adopted.
 */

const int = (v: number) => formatInt(v);

type Plan = {
  /** The store key this card writes when he picks it. */
  id: 'upperLower' | 'fullBody' | 'ppl';
  name: string;
  arabic: string;
  level: string;
  days: number;
  forWhom: string;
  reason?: string;
  state: 'recommended' | 'draft';
};

/* Each card's copy is a key pair, so the picker reads in the chosen language
   without a second list to keep in sync. */
const plans: { id: Plan['id']; name: string; arabicKey: 'plan.name.upperLower' | 'plan.name.fullBody' | 'plan.name.ppl'; levelKey: 'pick.level.beginner' | 'pick.level.mid'; days: number; forWhomKey: 'pick.forWhom.upperLower' | 'pick.forWhom.fullBody' | 'pick.forWhom.ppl'; reasonKey?: 'pick.reason.upperLower' }[] = [
  { id: 'upperLower', name: 'Upper / Lower', arabicKey: 'plan.name.upperLower', levelKey: 'pick.level.mid', days: 4, forWhomKey: 'pick.forWhom.upperLower', reasonKey: 'pick.reason.upperLower' },
  { id: 'fullBody', name: 'Full Body', arabicKey: 'plan.name.fullBody', levelKey: 'pick.level.beginner', days: 3, forWhomKey: 'pick.forWhom.fullBody' },
  { id: 'ppl', name: 'Push / Pull / Legs', arabicKey: 'plan.name.ppl', levelKey: 'pick.level.mid', days: 3, forWhomKey: 'pick.forWhom.ppl' },
];

const experienceLabel = (m: number, lang: 'ar' | 'en') =>
  m <= 0 ? tr(lang, 'pick.exp.none') : m < 6 ? tr(lang, 'pick.exp.lt6') : m < 12 ? tr(lang, 'pick.exp.6to12') : tr(lang, 'pick.exp.gt1y');

export function PlanPicker({ onBack, onChoose }: { onBack?: () => void; onChoose?: (id: Plan['id']) => void } = {}) {
  const t = useTokens();
  /* The recommendation comes from his own two answers — days a week and how long
     he has trained — never from a fixed card order. */
  const [profile] = useProfile();
  const lang = useLang();
  const decision = planFor(profile, lang);
  const answers = tr(lang, 'pick.answers', { days: int(profile.daysAvailable), exp: experienceLabel(profile.trainingExperienceMonths, lang), unit: countUnit(lang, profile.daysAvailable, 'days') });
  return (
    <View style={{ flex: 1, paddingBottom: 20 }}>
      {/* header: same shape as التغذية, with the RTL back chevron every sub-screen has */}
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 40, paddingHorizontal: 16, marginTop: 8 }}>
        <IconButton testID="back" label={tr(lang, 'action.back')} size="sm" tone="ghost" icon={<BackGlyph size={14} color={t.color.textMuted} />} onPress={() => onBack?.()} />
        <View style={{ flex: 1, alignItems: 'center', gap: 1 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.bodyLg, color: t.color.text }}>{tr(lang, 'pick.title')}</Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{tr(lang, 'pick.subtitle')}</Text>
        </View>
        <View style={{ width: 32 }} />
      </View>
      {/* the three splits are taller than one screen: as a plain View the third card
          and its button were cut off with no way to reach them, and the footer note
          painted in the navigation-bar band behind the tab bar */}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingHorizontal: 20, gap: 24, paddingBottom: 96, marginTop: 10 }} showsVerticalScrollIndicator={false}>
        {/* his answers, so the recommendation is not a black box */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 }}>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{tr(lang, 'pick.basedOn')}</Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted }}>{answers}</Text>
        </View>
        {plans.map((p) => {
          const rec = p.id === decision.id;
          return (
            <GlassPanel key={p.name} padding="lg" intensity={rec ? 65 : 45} style={rec ? { borderColor: t.color.accentLine } : undefined}>
              <View style={{ gap: 8 }}>
                {/* name over its Arabic: on one line the two plus the chip were
                    wider than the card, and «Push / Pull / Legs» broke mid-name */}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={{ gap: 2 }}>
                    <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.bodyLg, color: t.color.text }}>{p.name}</Text>
                    {/* in English the name above already is the split's name */}
                    {lang === 'ar' ? (
                      <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{tr(lang, p.arabicKey)}</Text>
                    ) : null}
                  </View>
                  <View style={{ flex: 1 }} />
                  {rec ? <GlassChip label={tr(lang, 'pick.recommended')} active /> : <GlassChip label={tr(lang, 'pick.draft')} />}
                </View>
                {/* one sentence, wrapped: with a spacer in the row the third item broke
                    into two lines with a gap in the middle of it */}
                <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', columnGap: 10, rowGap: 3 }}>
                  <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted }}>{tr(lang, p.levelKey)}</Text>
                  <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>·</Text>
                  <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted }}>
                    <Num size={11} color={t.color.textMuted}>{int(p.days)}</Num>
                    {` ${tr(lang, 'plan.daysPerWeek')}`}
                  </Text>
                  <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{tr(lang, p.forWhomKey)}</Text>
                </View>
                {rec ? (
                  <View style={{ gap: 4 }}>
                    {decision.because.slice(0, 2).map((line) => (
                      <Text key={line} style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted, lineHeight: t.type.caption * t.leading.normal }}>
                        {line}
                      </Text>
                    ))}
                  </View>
                ) : null}
                {p.reason && !rec ? (
                  <View style={{ flexDirection: 'row', gap: 6, alignItems: 'flex-start' }}>
                    <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: t.color.accentSoft, alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
                      <CheckGlyph size={8} color={t.color.accent} />
                    </View>
                    <Text style={{ flex: 1, fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted, lineHeight: t.type.caption * t.leading.normal }}>
                      {tr(lang, p.reasonKey)}
                    </Text>
                  </View>
                ) : null}
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {rec ? (
                    <PrimaryButton label={tr(lang, 'pick.choose')} onPress={() => onChoose?.(p.id)} fullWidth />
                  ) : (
                    <OutlineButton label={tr(lang, 'pick.chooseToo')} fullWidth onPress={() => onChoose?.(p.id)} />
                  )}
                </View>
              </View>
            </GlassPanel>
          );
        })}

        {/* no icon here: the trend glyph at 16 px read as a stray mark at 1x,
            so the sentence stands on its own */}
        <View style={{ paddingHorizontal: 4, marginTop: 20 }}>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim, lineHeight: t.type.micro * t.leading.normal }}>
            {tr(lang, 'pick.footer')}
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}
