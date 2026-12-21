import React from 'react';
import { createRoot } from 'react-dom/client';
import { View, Text, ScrollView } from 'react-native';
import { ThemeProvider, useTokens } from '../src/theme/ThemeProvider';
import { sections } from './registry';

function Gallery() {
  const tokens = useTokens();
  const total = sections.reduce((n, s) => n + s.items.length, 0);
  let counter = 0;

  return (
    <View style={{ backgroundColor: tokens.color.canvas, minHeight: '100vh', paddingBottom: 40 }}>
      <View style={{ paddingHorizontal: 20, paddingTop: 28, paddingBottom: 16, gap: 6 }}>
        <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.caption, color: tokens.color.accent, letterSpacing: 1 }}>
          BULKER UI — مكتبة المكوّنات
        </Text>
        <Text style={{ fontFamily: tokens.fonts.display, fontSize: tokens.type.display, color: tokens.color.text, writingDirection: 'rtl' }}>
          {total} مكوّن
        </Text>
        <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.caption, color: tokens.color.textDim, writingDirection: 'rtl' }}>
          {sections.length} أقسام · وضع داكن · RTL
        </Text>
      </View>

      {sections.map((section) => (
        <View key={section.en} testID={`sec-${section.en}`} style={{ paddingHorizontal: 16, paddingTop: 22 }}>
          <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 10 }}>
            <Text style={{ fontFamily: tokens.fonts.bodySemibold, fontSize: tokens.type.body, color: tokens.color.text, writingDirection: 'rtl' }}>
              {section.title}
            </Text>
            <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.micro, color: tokens.color.textDim }}>
              {section.items.length}
            </Text>
          </View>
          <View style={{ height: 1, backgroundColor: tokens.color.line, marginBottom: 14 }} />
          <View style={{ gap: 14 }}>
            {section.items.map((item) => {
              counter += 1;
              return (
                <View
                  key={item.name}
                  testID={`item-${item.name}`}
                  style={{
                    backgroundColor: tokens.color.surface,
                    borderRadius: tokens.radius.lg,
                    borderWidth: 1,
                    borderColor: tokens.color.lineSoft,
                    padding: 16,
                    gap: 12,
                  }}
                >
                  {item.node}
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                    <Text style={{ fontFamily: tokens.fonts.numerals, fontSize: tokens.type.micro, color: tokens.color.textDim }}>{counter}</Text>
                    <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.micro, color: tokens.color.textMuted, writingDirection: 'ltr', textAlign: 'left', flex: 1 }}>{item.name}</Text>
                  </View>
                  {item.note ? (
                    <Text style={{ fontFamily: tokens.fonts.body, fontSize: tokens.type.microSm, color: tokens.color.textDim, marginTop: -6 }}>{item.note}</Text>
                  ) : null}
                </View>
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );
}

createRoot(document.getElementById('root')!).render(
  <ThemeProvider direction="rtl">
    <Gallery />
  </ThemeProvider>,
);
