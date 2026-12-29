import React from 'react';
import { Modal, Text, View } from 'react-native';
import { GlassPanel, PrimaryButton, GhostButton } from '../src/index';
import { useTokens } from '../src/theme/ThemeProvider';
import { useLang } from './lang';
import { t } from '../src/i18n/strings';
import { dismissReview, applyReviewChange } from './logs';
import type { Review } from './review-engine';
import { formatInt } from './format-num';

/**
 * The plan-change flow, in two steps and never silently.
 *
 *   popup   «your progress needs a plan change» — yes / no
 *   changes before → after, and only «apply» changes anything
 *
 * No stores the fingerprint of this exact review, so it never asks again; a later review with
 * different numbers has a different fingerprint and asks again.
 */
export function ReviewFlow({ review, onApplied }: { review: Review; onApplied?: () => void }) {
  const tokens = useTokens();
  const lang = useLang();
  const [stage, setStage] = React.useState<'popup' | 'changes' | 'closed'>('popup');
  if (stage === 'closed' || !review.changes.length) return null;

  const row = (label: string, before: number, after: number) => (
    <View key={label} style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }}>
      <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.caption, color: tokens.color.textMuted, flex: 1, writingDirection: lang }}>
        {label}
      </Text>
      {/* "قبل" and "بعد" spelled out: an arrow between two numbers flips meaning in RTL. */}
      <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.caption, color: tokens.color.textDim, writingDirection: lang }}>
        {lang === 'ar' ? `قبل ${formatInt(before)}` : `before ${formatInt(before)}`}
      </Text>
      <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.caption, color: tokens.color.text, writingDirection: lang }}>
        {lang === 'ar' ? `بعد ${formatInt(after)}` : `after ${formatInt(after)}`}
      </Text>
    </View>
  );

  if (stage === 'popup') {
    /* A real pop-up: it covers the screen, dims what is behind it, and nothing behind it is
       reachable until the person answers. */
    return (
      <Modal transparent visible animationType="fade" onRequestClose={() => {}}>
        <View
          testID="review-popup"
          style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.62)', alignItems: 'center', justifyContent: 'center', padding: 24 }}
        >
          <View style={{ width: '100%', maxWidth: 420 }}>
            <GlassPanel padding="xl" style={{ gap: 10 }}>
        <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.body, color: tokens.color.text, writingDirection: lang }}>
          {t(lang, 'review.popup.title')}
        </Text>
        <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.caption, color: tokens.color.textDim, lineHeight: 21, writingDirection: lang }}>
          {t(lang, 'review.popup.body')}
        </Text>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <View style={{ flex: 1 }}>
                  <PrimaryButton testID="review-yes" label={t(lang, 'review.popup.yes')} onPress={() => setStage('changes')} fullWidth />
                </View>
                <View style={{ flex: 1 }}>
                  <GhostButton
                    testID="review-no"
                    label={t(lang, 'review.popup.no')}
                    onPress={() => { dismissReview(review.fingerprint); setStage('closed'); }}
                  />
                </View>
              </View>
            </GlassPanel>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <GlassPanel testID="review-changes" padding="xl" style={{ gap: 8 }}>
      <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.body, color: tokens.color.text, writingDirection: lang }}>
        {t(lang, 'review.review.title')}
      </Text>
      {review.changes.map((c) => row(
        c.kind === 'calories' ? (lang === 'ar' ? 'السعرات في اليوم' : 'Calories a day') : (lang === 'ar' ? 'المجموعات في الأسبوع' : 'Sets a week'),
        c.before,
        c.after,
      ))}
      <PrimaryButton
        testID="review-apply"
        label={t(lang, 'review.apply')}
        onPress={() => {
          const kcal = review.changes.find((c) => c.kind === 'calories');
          applyReviewChange({ kcalDelta: kcal ? kcal.after - kcal.before : 0, deload: review.changes.some((c) => c.kind === 'sets') });
          setStage('closed');
          onApplied?.();
        }}
        fullWidth
      />
    </GlassPanel>
  );
}
