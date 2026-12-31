/**
 * A throwaway harness: the screens the app shell renders, mounted one at a time.
 *
 * It exists because a bundle that builds is not a bundle that runs: the steps
 * screen shipped a `countUnit` that was never imported and died on
 * ReferenceError before it painted, while every node gate was green. This mounts
 * each screen in a real browser bundle and prints whether it painted and whether
 * anything threw.
 *
 * `?screen=plan|profile|steps|workout|home` picks one; the default walks them all.
 */
import React from 'react';
import { createRoot } from 'react-dom/client';
import { View } from 'react-native';
import { ThemeProvider } from '../lib/theme/ThemeProvider';
import { PlanScreen } from '../gallery/plan';
import { ProfileScreen } from '../gallery/profile';
import { StepsScreen } from '../gallery/steps';
import { WorkoutScreen } from '../gallery/workout';
import { Home } from '../gallery/home';
import { choosePlan, resetProfile, updateProfile } from '../gallery/store';

/* the state a phone is in after أول تشغيل and picking a plan */
updateProfile({ name: 'محمد', age: 24, heightCm: 178, weightKg: 64.5, activity: 'moderate', daysAvailable: 4, trainingDays: [6, 0, 1, 2], trainingExperienceMonths: 3, sex: 'male', goalWeightKg: null } as never);
choosePlan('upperLower');

const which = new URLSearchParams(location.search).get('screen') ?? 'plan';

/*
 * ?empty=1 renders a phone that has answered nothing and chosen no plan, so the
 * empty states are visible. Test state only: this file is the harness, never the app.
 */
if (new URLSearchParams(location.search).get('empty') === '1') {
  resetProfile();
  choosePlan(null as never);
}

const screens: Record<string, React.ReactElement> = {
  plan: <PlanScreen />,
  profile: <ProfileScreen />,
  steps: <StepsScreen />,
  workout: <WorkoutScreen />,
  home: <Home mode="training" live />,
};

createRoot(document.getElementById('root')!).render(
  <ThemeProvider direction="rtl">
    <View style={{ width: 390, height: 844, backgroundColor: '#070910', overflow: 'hidden' }}>
      {screens[which] ?? screens.plan}
    </View>
  </ThemeProvider>,
);
