import React from 'react';
import { createRoot } from 'react-dom/client';
import { View, Text } from 'react-native';
import { ThemeProvider, useTokens } from '../src/theme/ThemeProvider';
import {
  GradientBackground, GlassPanel, GlowRing, GlassChip, GlassTabBar, TopoTexture,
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

/** Two identical contour fields, left fading to nothing, right at full strength. */
function FalloffProof() {
  const t = useTokens();
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      {[
        { key: 'fade', fade: true, caption: 'تلاشي · المستخدم' },
        { key: 'flat', fade: false, caption: 'بدون تلاشي' },
      ].map((c) => (
        <View key={c.key} testID={`falloff-${c.key}`} style={{ flex: 1, gap: 6 }}>
          <View
            style={{
              height: 300,
              borderRadius: t.radius.md,
              overflow: 'hidden',
              backgroundColor: t.color.canvasDeep,
            }}
          >
            <TopoTexture fade={c.fade} />
            <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, top: 0 }}>
              <View style={{ flex: 1 }} />
              <GlassPanel tone="panel" padding="sm" radius="sm" intensity={40} style={{ margin: 8 }}>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted }}>
                  منطقة البطاقات
                </Text>
              </GlassPanel>
            </View>
          </View>
          <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.microSm, color: t.color.textDim }}>
            {c.caption}
          </Text>
        </View>
      ))}
    </View>
  );
}

function Surfaces() {
  const t = useTokens();
  return (
    <View testID="surfaces" style={{ width: 390 }}>
      <GradientBackground>
        <View style={{ padding: 18, gap: 16 }}>
          <View style={{ gap: 8 }}>
            <Label>لوح زجاجي · حلقة متوهجة</Label>
            <GlassPanel>
              <View style={{ alignItems: 'center', gap: 14 }}>
                <GlowRing percent={68} size={168} stroke={10} label="مؤشر النشاط" showValue={false}>
                  <Text style={{ fontFamily: t.fonts.display, fontSize: t.type.displayLg, color: t.color.text }}>68</Text>
                </GlowRing>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.caption, color: t.color.textMuted }}>
                  خفيف · 42 دقيقة
                </Text>
              </View>
            </GlassPanel>
          </View>

          <View style={{ gap: 8 }}>
            <Label>تدرّج اللوح · حدّ علوي ١px</Label>
            <GlassPanel padding="lg">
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

          <View style={{ gap: 8 }}>
            <Label>درجات الزجاج · 0.08 لوح / 0.14 شريحة</Label>
            <View style={{ flexDirection: 'row', gap: 8, alignItems: 'stretch' }}>
              <GlassPanel tone="panel" padding="md" radius="md" intensity={45} style={{ flex: 1 }}>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted }}>لوح 0.08</Text>
              </GlassPanel>
              <GlassPanel tone="bright" padding="md" radius="md" intensity={45} style={{ flex: 1 }}>
                <Text style={{ fontFamily: t.fonts.body, fontSize: t.type.micro, color: t.color.textMuted }}>لوح 0.14</Text>
              </GlassPanel>
            </View>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              <GlassChip label="التمرين" icon={<DumbbellGlyph size={14} color={t.color.accent} />} active />
              <GlassChip label="التقدم" icon={<ProgressGlyph size={14} color={t.color.textMuted} />} />
              <GlassChip label="الخطة" icon={<PlanGlyph size={14} color={t.color.textMuted} />} />
            </View>
          </View>

          <View style={{ gap: 8 }}>
            <Label>تلاشي النقش · 0.09 أعلى · صفر أسفل</Label>
            <FalloffProof />
          </View>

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
