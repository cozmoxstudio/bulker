/**
 * Recording harness for the full-app walkthrough.
 *
 * Every screen here is the real screen at 390x844, and every transition is a
 * real click on the real control: the tab bar items, the action circle, the
 * back button, the calorie card, the session card and the «تغيير الخطة» row all
 * carry their own onPress in this harness. Nothing is a slideshow and nothing
 * switches screens on a timer.
 *
 * The only scaffolding is the rest-day switch: it is gallery-only, sits off
 * camera, and is bound to the space bar, exactly as in the Home recording.
 */
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { View } from 'react-native';
import { ThemeProvider, useTokens } from '../src/theme/ThemeProvider';
import { GradientBackground } from '../src/index';
import { Home, ScreenName } from './home';
import { WorkoutSession } from './workout';
import { PlanScreen } from './plan';
import { NutritionScreen } from './nutrition';
import { PlanPicker } from './plan-pick';
import { PlateStack } from './plate-stack';
import { ProfileScreen } from './profile';
import { WaterLog } from './water-log';
import { StepsScreen, StepsGate } from './steps';

function App() {
  const t = useTokens();
  const [screen, setScreen] = useState<ScreenName>('home');
  const [mode, setMode] = useState<'training' | 'rest'>('training');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        setMode((m) => (m === 'training' ? 'rest' : 'training'));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const go = (s: ScreenName) => setScreen(s);

  return (
    <View testID="record-frame" style={{ width: 390, height: 844, backgroundColor: t.color.canvas, overflow: 'hidden' }}>
      <GradientBackground style={{ flex: 1 }}>
        <View testID={`screen-${screen}`} style={{ flex: 1 }}>
          {screen === 'home' ? <Home mode={mode} live go={go} /> : null}
          {screen === 'workout' ? <WorkoutSession onClose={() => go('home')} /> : null}
          {screen === 'plan' ? <PlanScreen go={go} /> : null}
          {screen === 'nutrition' ? <NutritionScreen onBack={() => go('home')} /> : null}
          {screen === 'profile' ? <ProfileScreen go={go} /> : null}
          {screen === 'picker' ? <PlanPicker onBack={() => go('profile')} onChoose={() => go('plan')} /> : null}
          {screen === 'stack' ? <PlateStack onBack={() => go('home')} /> : null}
          {screen === 'water' ? <WaterLog onBack={() => go('home')} /> : null}
          {/* No Health Connect permission in the harness, so the steps card opens the
              gate. «اسمح بالوصول» moves to the granted screen to show what follows a
              real grant; the browser has no OS permission dialog, so nothing is
              actually requested or read. */}
          {screen === 'steps-gate' ? <StepsGate onBack={() => go('home')} onAllow={() => go('steps')} /> : null}
          {screen === 'steps' ? <StepsScreen onBack={() => go('home')} /> : null}
        </View>
      </GradientBackground>
    </View>
  );
}

createRoot(document.getElementById('root')!).render(
  <ThemeProvider direction="rtl">
    <App />
  </ThemeProvider>,
);
