/**
 * A throwaway harness: the real التمرين screen, mounted on its own.
 *
 * It exists so the new layout (picture, name, three buttons) can be looked at and
 * pressed instead of described. The page prints what it measured into a <pre>, so
 * `chrome --dump-dom` returns the numbers without a driver.
 *
 * `?dir=ltr` flips the language and the layout direction, because the screen has to
 * read correctly both ways, not only in Arabic.
 */
import React from 'react';
import { createRoot } from 'react-dom/client';
import { View } from 'react-native';
import { ThemeProvider } from '../lib/theme/ThemeProvider';
import { WorkoutScreen } from '../gallery/workout';
import { choosePlan, updateProfile } from '../gallery/store';
import { setLang } from '../gallery/lang';

/* the same state a phone is in after أول تشغيل and picking a plan: this harness
   renders التمرين, not the screens in front of it */
updateProfile({ name: 'محمد', age: 24, activity: 'moderate', daysAvailable: 4, trainingDays: [6, 0, 1, 2], trainingExperienceMonths: 3, sex: 'male', goalWeightKg: null } as never);
choosePlan('upperLower');

const params = new URLSearchParams(location.search);
const ltr = params.get('dir') === 'ltr';
/* his own numbers by default; ?h= overrides them so a render can prove the sentence
   reads the profile instead of a constant */
const heightCm = Number(params.get('h') ?? 178);
const weightKg = Number(params.get('w') ?? 64.5);
updateProfile({ heightCm, weightKg } as never);
if (ltr) {
  setLang('en');
  document.documentElement.setAttribute('dir', 'ltr');
  document.documentElement.setAttribute('lang', 'en');
}

function Page() {
  return (
    <View style={{ width: 390, height: 844, backgroundColor: '#070910', overflow: 'hidden' }}>
      <WorkoutScreen onBack={() => undefined} />
    </View>
  );
}

createRoot(document.getElementById('root')!).render(
  <ThemeProvider direction={ltr ? 'ltr' : 'rtl'}>
    <Page />
  </ThemeProvider>,
);
