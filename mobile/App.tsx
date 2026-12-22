/**
 * The Bulker app, on a phone.
 *
 * The design system lives one level up (this repo is the library, not the app), so
 * this file only wires it up: fonts, the theme provider, and the two screens worth
 * putting on a device tonight — اليوم and المياه. Everything inside is the real
 * component code the gallery renders, including the Skia water gauge.
 */
import React, { useState } from 'react';
import { I18nManager, StatusBar, View } from 'react-native';
import { useFonts } from 'expo-font';
import { ThemeProvider } from './lib/theme/ThemeProvider';
import { fontAssets } from './lib/theme/fonts';
import { GradientBackground } from './lib/index';
import { Home, ScreenName } from './gallery/home';
import { WaterLog } from './gallery/water-log';

// The screens are RTL-first; on a device that has never been told, RN lays text out
// LTR until this is set. It only takes effect on a fresh install, which is this build.
I18nManager.allowRTL(true);
I18nManager.forceRTL(true);

function App() {
  const [fontsLoaded] = useFonts(fontAssets);
  const [screen, setScreen] = useState<ScreenName>('home');

  if (!fontsLoaded) return <View style={{ flex: 1, backgroundColor: '#1C1F22' }} />;

  return (
    <ThemeProvider direction="rtl">
      <StatusBar barStyle="light-content" />
      <GradientBackground style={{ flex: 1 }}>
        <View style={{ flex: 1 }}>
          {screen === 'home' ? <Home mode="training" live go={setScreen} /> : null}
          {screen === 'water' ? <WaterLog onBack={() => setScreen('home')} /> : null}
        </View>
      </GradientBackground>
    </ThemeProvider>
  );
}

export default App;
