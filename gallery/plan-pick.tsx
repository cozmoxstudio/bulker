import React from 'react';
import { View, Text } from 'react-native';
import { useTokens } from '../src/theme/ThemeProvider';
import { num, formatInt } from '../src/i18n/format';
import {
  GlassPanel, GlassChip, SectionHeaderRow, PrimaryButton, OutlineButton, Badge, CheckGlyph, TrendIcon, IconButton, BackGlyph,
} from '../src/index';

/**
 * الخطة, before a plan is chosen.
 *
 * The build prompt asks for this state explicitly: the suitable plans, one of
 * them recommended, and the reason for the recommendation. Only Upper / Lower
 * exists in full in the research file, so the other two are shown as drafts that
 * still need his approval — the prompt says to show them before they are adopted.
 */

const int = (v: number) => formatInt(v);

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

type Plan = {
  name: string;
  arabic: string;
  level: string;
  days: number;
  forWhom: string;
  reason?: string;
  state: 'recommended' | 'draft';
};

const plans: Plan[] = [
  {
    name: 'Upper / Lower',
    arabic: 'علوي / سفلي',
    level: 'متوسط',
    days: 4,
    forWhom: 'من 6 شهور لسنتين تمرين',
    reason: 'بتدي كل عضلة مرتين في الأسبوع، و4 أيام مناسبة للوقت اللي اخترته.',
    state: 'recommended',
  },
  {
    name: 'Full Body',
    arabic: 'جسم كامل',
    level: 'مبتدئ',
    days: 3,
    forWhom: 'أقل من سنة تمرين',
    state: 'draft',
  },
  {
    name: 'Push / Pull / Legs',
    arabic: 'دفع / سحب / أرجل',
    level: 'متوسط',
    days: 3,
    forWhom: 'عايز حجم أكبر للذراعين والجزء العلوي',
    state: 'draft',
  },
];

export function PlanPicker({ onBack, onChoose }: { onBack?: () => void; onChoose?: () => void } = {}) {
  const t = useTokens();
  return (
    <View style={{ flex: 1, paddingBottom: 20 }}>
      {/* header: same shape as التغذية, with the RTL back chevron every sub-screen has */}
      <View style={{ flexDirection: 'row', alignItems: 'center', height: 40, paddingHorizontal: 16, marginTop: 8 }}>
        <IconButton testID="back" label="رجوع" size="sm" tone="ghost" icon={<BackGlyph size={14} color={t.color.textMuted} />} onPress={() => onBack?.()} />
        <View style={{ flex: 1, alignItems: 'center', gap: 1 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.bodyLg, color: t.color.text }}>اختار خطة</Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>على حسب مستواك والأيام اللي اخترتها</Text>
        </View>
        <View style={{ width: 32 }} />
      </View>
      <View style={{ flex: 1, paddingHorizontal: 16, gap: 14, paddingBottom: 8 }}>
        {plans.map((p) => {
          const rec = p.state === 'recommended';
          return (
            <GlassPanel key={p.name} padding="lg" intensity={rec ? 65 : 45} style={rec ? { borderColor: t.color.accentLine } : undefined}>
              <View style={{ gap: 8 }}>
                {/* name over its Arabic: on one line the two plus the chip were
                    wider than the card, and «Push / Pull / Legs» broke mid-name */}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={{ gap: 2 }}>
                    <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.bodyLg, color: t.color.text }}>{p.name}</Text>
                    <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{p.arabic}</Text>
                  </View>
                  <View style={{ flex: 1 }} />
                  {rec ? <GlassChip label="مقترحة" active /> : <GlassChip label="مسودة" />}
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                  <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted }}>{p.level}</Text>
                  <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>·</Text>
                  <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted }}>
                    <Num size={11} color={t.color.textMuted}>{int(p.days)}</Num>
                    {' أيام في الأسبوع'}
                  </Text>
                  <View style={{ flex: 1 }} />
                  <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>{p.forWhom}</Text>
                </View>
                {p.reason ? (
                  <View style={{ flexDirection: 'row', gap: 6, alignItems: 'flex-start' }}>
                    <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: t.color.accentSoft, alignItems: 'center', justifyContent: 'center', marginTop: 1 }}>
                      <CheckGlyph size={8} color={t.color.accent} />
                    </View>
                    <Text style={{ flex: 1, fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted, lineHeight: 20 }}>
                      {p.reason}
                    </Text>
                  </View>
                ) : null}
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  {rec ? (
                    <PrimaryButton label="اختار الخطة دي" onPress={() => onChoose?.()} fullWidth onPress={() => {}} />
                  ) : (
                    <OutlineButton label="راجعها الأول" fullWidth onPress={() => {}} />
                  )}
                </View>
              </View>
            </GlassPanel>
          );
        })}

        <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start', paddingHorizontal: 4, marginTop: 20 }}>
          <View style={{ width: 14, height: 14, marginTop: 2 }}>
            <TrendIcon size={14} color={t.color.textDim} />
          </View>
          <Text style={{ flex: 1, fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim, lineHeight: 18 }}>
            الخطة اللي تختارها بتتثبت، وتقدر تغيّرها بعدين من حسابك من غير ما يتسح السجل.
          </Text>
        </View>
      </View>
    </View>
  );
}
