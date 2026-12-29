import React from 'react';
import { Text, View } from 'react-native';
import { GlassPanel, PrimaryButton } from '../lib/index';
import { useTokens } from '../lib/theme/ThemeProvider';
import { useLang } from './lang';
import { useProfile } from './store';
import { planIsStale } from './plan-source';
import type { Plan } from './plan-engine';

/**
 * «خطتك اتبنت على أرقام قديمة» — a plan that was built on numbers he has since
 * changed says so, instead of quietly rebuilding under him.
 *
 * Drop-in: it reads the profile itself, so the only thing a screen has to pass is
 * the plan it is showing and what the rebuild button should do.
 *
 *   <PlanStaleBanner plan={plan} onNew={onNew} />
 *
 * Renders nothing when the plan still matches the profile.
 */

const L = (lang: 'ar' | 'en', ar: string, en: string) => (lang === 'ar' ? ar : en);

export function PlanStaleBanner({ plan, onNew }: { plan: Plan; onNew?: () => void }) {
  const t = useTokens();
  const lang = useLang();
  const [profile] = useProfile();
  /* The plan in hand against the profile now: a banner, never a silent rebuild. */
  const stale = planIsStale(plan, profile as unknown as Record<string, unknown>);
  if (!stale) return null;

  return (
    <GlassPanel testID="plan-stale" padding="lg" intensity={50}>
      <View style={{ gap: 8 }}>
        <Text style={{ fontFamily: t.fonts.bodyBold, fontSize: t.type.body, color: t.color.text, writingDirection: lang }}>
          {L(lang, 'خطتك اتبنت على أرقام قديمة', 'Your plan was built on older numbers')}
        </Text>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted, lineHeight: 21, writingDirection: lang }}>
          {L(lang,
            'الوزن أو أيام التمرين أو الهدف اتغيّر بعد ما اتبنت الخطة دي. ابنِ خطة جديدة تاخد الأرقام الجديدة.',
            'Your weight, training days or goal changed after this plan was built. Build a new one from the new numbers.')}
        </Text>
        <PrimaryButton testID="plan-stale-rebuild" label={L(lang, 'ابنِ خطة جديدة', 'Build a new plan')} onPress={() => onNew?.()} fullWidth />
      </View>
    </GlassPanel>
  );
}
