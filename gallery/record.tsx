/**
 * Recording harness for the app video.
 *
 * Renders Home exactly as the gallery does, but with the content scrolling
 * natively (Home's `live` flag), so a real wheel scroll in the browser moves the
 * real screen. Nothing here is a slideshow: every frame comes from the running
 * app in the browser.
 *
 * The rest-day switch is gallery scaffolding, not app UI, so it is bound to the
 * space bar instead of drawn on screen: the recording is one continuous take and
 * the state change it triggers is real.
 */
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { View } from 'react-native';
import { ThemeProvider, useTokens } from '../src/theme/ThemeProvider';
import { GradientBackground } from '../src/index';
import { Home } from './home';

function Recorder() {
  const t = useTokens();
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
  return (
    <View testID="record-frame" style={{ width: 390, height: 844, backgroundColor: t.color.canvas, overflow: 'hidden' }}>
      <GradientBackground style={{ flex: 1 }}>
        <Home mode={mode} live />
      </GradientBackground>
    </View>
  );
}

createRoot(document.getElementById('root')!).render(
  <ThemeProvider direction="rtl">
    <Recorder />
  </ThemeProvider>,
);
