/**
 * The Bulker app, on a phone.
 *
 * The design system lives one level up (this repo is the library, not the app), so
 * this file only wires it up: fonts, the theme provider, and the two screens worth
 * putting on a device tonight — اليوم and المياه. Everything inside is the real
 * component code the gallery renders, including the Skia water gauge.
 */
import React, { useState } from 'react';
import { StatusBar, View } from 'react-native';
import { useFonts } from 'expo-font';
import { ThemeProvider } from '../src/theme/ThemeProvider';
import { fontAssets } from '../src/theme/fonts';
import { GradientBackground } from '../src/index';
import { Home, ScreenName } from '../gallery/home';
import { WaterLog } from '../gallery/water-log';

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
