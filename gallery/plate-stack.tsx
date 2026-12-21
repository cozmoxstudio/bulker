import React from 'react';
import { View, Text, Pressable } from 'react-native';
import Svg, { Ellipse, Rect } from 'react-native-svg';
import { useTokens } from '../src/theme/ThemeProvider';
import { num, formatInt } from '../src/i18n/format';
import { GlassPanel, GlassChip, PrimaryButton, GhostButton, SectionHeaderRow, ChevronGlyph } from '../src/index';

/**
 * Plate Stack — the rest-day game.
 *
 * The build prompt describes it in one line: a small game on the rest day where
 * you tap to stack plates, a short session, with no penalties and no nagging. So
 * this screen has one action, one number, and nothing that can be lost.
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

/** The stack itself: one plate per tap, drawn as plates on a bar. */
function Stack({ count }: { count: number }) {
  const t = useTokens();
  const shown = Math.min(count, 12);
  const widths = [148, 128, 112, 136, 120, 104, 128, 112, 140, 124, 116, 132];
  const h = 20;
  const gap = 3;
  return (
    <Svg width="100%" height={340} viewBox="0 0 200 340">
      {/* the bar the plates slide onto; it starts under the top plate so no stub shows */}
      <Rect x={93} y={26} width={14} height={298} rx={4} fill={t.color.lineStrong} />
      {/* plates, bottom up, thick enough to read as plates */}
      {Array.from({ length: shown }).map((_, i) => {
        const w = widths[i % widths.length];
        const y = 302 - (i + 1) * (h + gap);
        const top = i === shown - 1;
        return (
          <React.Fragment key={i}>
            <Rect x={100 - w / 2} y={y} width={w} height={h} rx={7} fill={top ? t.color.accent : t.color.surfaceRaised} stroke={top ? t.color.accent : t.color.lineStrong} strokeWidth={2} />
            <Rect x={100 - w / 2 + 5} y={y + 5} width={w - 10} height={4} rx={2} fill={top ? 'rgba(28,31,34,0.30)' : 'rgba(244,245,246,0.07)'} />
          </React.Fragment>
        );
      })}
      {/* the floor */}
      <Rect x={16} y={324} width={168} height={3} rx={1.5} fill={t.color.line} />
    </Svg>
  );
}

export function PlateStack({ onBack }: { onBack?: () => void } = {}) {
  const t = useTokens();
  const stacked = 12;
  const best = 18;

  return (
    <View style={{ flex: 1, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 16 }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 40 }}>
        <Pressable testID="stack-back" style={{ width: 32, alignItems: 'flex-end' }} onPress={() => onBack?.()}>
          <ChevronGlyph size={18} color={t.color.text} />
        </Pressable>
        <View style={{ flex: 1, alignItems: 'center', gap: 1 }}>
          <Text style={{ fontFamily: t.fonts.bodySemibold, fontSize: t.type.bodyLg, color: t.color.text }}>يوم راحة</Text>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>لعبة قصيرة · من غير عقوبات</Text>
        </View>
        <View style={{ width: 32 }} />
      </View>

      <GlassPanel padding="lg" intensity={55} style={{ marginTop: 12, flex: 1 }}>
        <View style={{ alignItems: 'center', gap: 4, flex: 1, justifyContent: 'center' }}>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.accent }}>Plate Stack</Text>
          <View style={{ alignSelf: 'stretch' }}>
            <Stack count={stacked} />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6 }}>
            <Num size={39}>{int(stacked)}</Num>
            <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted, marginBottom: 7 }}>طارة مرصوصة</Text>
          </View>
        </View>
      </GlassPanel>

      <View style={{ marginTop: 12, gap: 10 }}>
        <PrimaryButton label="اضغط ترص طارة" fullWidth onPress={() => {}} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim }}>أحسن نتيجة</Text>
          <Num size={12} color={t.color.textMuted}>{int(best)}</Num>
          <View style={{ flex: 1 }} />
          <GlassChip label="جلسة 30 ثانية" />
        </View>
      </View>

      <View style={{ gap: 8, marginTop: 12 }}>
        <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textDim, textAlign: 'center', lineHeight: t.type.micro * t.leading.normal }}>
          {'اللعبة للراحة بس. لو مش عايز تكمل، اقفلها وارجع لليوم عادي.'}
        </Text>
        <GhostButton label="خلصت الجلسة" onPress={() => onBack?.()} />
      </View>
    </View>
  );
}
