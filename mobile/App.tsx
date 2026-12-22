/**
 * The Bulker app, on a phone.
 *
 * The design system lives one level up (this repo is the library, not the app), so
 * this file only wires it up: fonts, the theme provider, the error boundary, and the
 * screens that exist in this build.
 *
 * The first build shipped only اليوم and المياه, but Home navigates to eight screen
 * names — tapping the steps card asked for 'steps-gate', nothing matched, and React
 * unmounted the tree, which is the blank screen محمد saw. Every name is now either
 * rendered or deliberately ignored: an unbuilt screen leaves you where you are
 * instead of emptying the app.
 */
import React, { useState } from 'react';
import { I18nManager, StatusBar, View } from 'react-native';
import { useFonts } from 'expo-font';
import { ThemeProvider } from './lib/theme/ThemeProvider';
import { fontAssets } from './lib/theme/fonts';
import { GradientBackground } from './lib/index';
import { Home, ScreenName } from './gallery/home';
import { WaterLog } from './gallery/water-log';
import { StepsScreen, StepsGate } from './gallery/steps';
import { ErrorBoundary } from './ErrorBoundary';

// The screens are RTL-first; on a device that has never been told, RN lays text out
// LTR until this is set. It only takes effect on a fresh install, which is this build.
I18nManager.allowRTL(true);
I18nManager.forceRTL(true);

/** What this build can actually draw. Everything else keeps you where you are. */
const BUILT: ScreenName[] = ['home', 'water', 'steps', 'steps-gate'];

function App() {
  const [fontsLoaded] = useFonts(fontAssets);
  const [screen, setScreen] = useState<ScreenName>('home');

  const go = (next: ScreenName) => setScreen(BUILT.includes(next) ? next : 'home');

  if (!fontsLoaded) return <View style={{ flex: 1, backgroundColor: '#1C1F22' }} />;

  return (
    <ErrorBoundary>
      <ThemeProvider direction="rtl">
        <StatusBar barStyle="light-content" />
        <GradientBackground style={{ flex: 1 }}>
          <View style={{ flex: 1 }}>
            {/* each screen gets its own boundary: one screen failing must not take
                the shell down with it, which is what a blank app looked like */}
            <ErrorBoundary key={screen}>
              {screen === 'home' ? <Home mode="training" live go={go} /> : null}
              {screen === 'water' ? <WaterLog onBack={() => go('home')} /> : null}
              {screen === 'steps-gate' ? <StepsGate onBack={() => go('home')} onAllow={() => go('steps')} /> : null}
              {screen === 'steps' ? <StepsScreen onBack={() => go('home')} /> : null}
            </ErrorBoundary>
          </View>
        </GradientBackground>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
