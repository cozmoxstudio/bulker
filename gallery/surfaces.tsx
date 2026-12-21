import React from 'react';
import { createRoot } from 'react-dom/client';
import { View, Text } from 'react-native';
import { ThemeProvider, useTokens } from '../src/theme/ThemeProvider';
import {
  GradientBackground, GlassPanel, GlowRing, GlassChip, GlassTabBar,
  HomeGlyph, PlanGlyph, ProgressGlyph, UserGlyph, PlusGlyph, DumbbellGlyph,
} from '../src/index';

function Label({ children }: { children: string }) {
  const t = useTokens();
  return (
    <Text
      style={{
        fontFamily: t.fonts.bodyMedium,
        fontSize: t.type.micro,
        color: t.color.textDim,
        letterSpacing: 0.4,
      }}
    >
      {children}
    </Text>
  );
}

function Surfaces() {
  const t = useTokens();
  return (
    <View testID="surfaces" style={{ width: 390, height: 700 }}>
      <GradientBackground>
        <View style={{ flex: 1, padding: 18, gap: 16 }}>
          <View style={{ gap: 8 }}>
            <Label>لوح زجاجي · حلقة متوهجة</Label>
            <GlassPanel>
              <View style={{ alignItems: 'center', gap: 14 }}>
                <GlowRing percent={68} size={168} stroke={10} label="مؤشر النشاط" showValue={false}>
                  <Text style={{ fontFamily: t.fonts.display, fontSize: 44, color: t.color.text }}>68</Text>
                </GlowRing>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>
                  خفيف · 42 دقيقة
                </Text>
              </View>
            </GlassPanel>
          </View>

          <View style={{ gap: 8 }}>
            <Label>شرائح زجاجية</Label>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              <GlassChip label="التمرين" icon={<DumbbellGlyph size={14} color={t.color.accent} />} active />
              <GlassChip label="التقدم" icon={<ProgressGlyph size={14} color={t.color.textMuted} />} />
              <GlassChip label="الخطة" icon={<PlanGlyph size={14} color={t.color.textMuted} />} />
            </View>
          </View>

          <View style={{ gap: 8 }}>
            <Label>لوح زجاجي · بطاقة عادية</Label>
            <GlassPanel intensity={45} padding="lg">
              <View style={{ gap: 6 }}>
                <Text style={{ fontFamily: t.fonts.bodyBold, fontSize: t.type.bodyLg, color: t.color.text }}>
                  تمرين النهارده
                </Text>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>
                  قوة الجزء العلوي · 6 تمارين · 45 دقيقة
                </Text>
              </View>
            </GlassPanel>
          </View>

          <View style={{ flex: 1 }} />

          <View style={{ gap: 8 }}>
            <Label>شريط سفلي زجاجي · زر عائم</Label>
            <GlassTabBar
              active={0}
              items={[
                { label: 'الرئيسية', icon: <HomeGlyph size={20} color={t.color.accent} /> },
                { label: 'الخطة', icon: <PlanGlyph size={20} color={t.color.textMuted} /> },
                { label: 'التقدم', icon: <ProgressGlyph size={20} color={t.color.textMuted} /> },
                { label: 'حسابي', icon: <UserGlyph size={20} color={t.color.textMuted} /> },
              ]}
              fab={{
                label: 'ابدأ تمرين',
                icon: <PlusGlyph size={22} color={t.color.textInverse} />,
              }}
            />
          </View>
        </View>
      </GradientBackground>
    </View>
  );
}

createRoot(document.getElementById('root')!).render(
  <ThemeProvider direction="rtl">
    <View style={{ backgroundColor: '#070910', padding: 0, alignItems: 'center' }}>
      <Surfaces />
    </View>
  </ThemeProvider>,
);
