/**
 * A throwaway harness: every screen of the app, mounted one at a time.
 *
 * `?screen=<name>` picks one; the page prints which screen painted and any error.
 * It exists so a screen can be looked at and screenshotted from the repo itself,
 * without a phone and without the shell's navigation.
 */
import React from 'react';
import { createRoot } from 'react-dom/client';
import { View } from 'react-native';
import { ThemeProvider } from '../lib/theme/ThemeProvider';
import { Home } from '../gallery/home';
import { WaterLog } from '../gallery/water-log';
import { StepsScreen, StepsGate } from '../gallery/steps';
import { ProfileScreen } from '../gallery/profile';
import { PlanScreen } from '../gallery/plan';
import { PlanBuilder } from '../gallery/plan-builder';
import { WorkoutScreen } from '../gallery/workout';
import { NutritionScreen } from '../gallery/nutrition';
import { GeneratedPlan } from '../gallery/plan-generated';
import { engine } from '../gallery/plan-data';
import { ExerciseTracker } from '../gallery/exercise';
import { Onboarding } from '../gallery/onboarding';
import { AuthScreen } from '../gallery/auth';
import { PlanPicker } from '../gallery/plan-pick';
import { choosePlan, updateProfile, setExerciseSets } from '../gallery/store';
import { documentSessionFor } from '../gallery/data';

/* a phone that has answered أول تشغيل, picked a plan and logged a little */
updateProfile({ name: 'محمد', age: 24, heightCm: 178, weightKg: 64.5, activity: 'moderate', daysAvailable: 4, trainingDays: [6, 0, 1, 2], trainingExperienceMonths: 3, sex: 'male', goalWeightKg: null } as never);
/* the session the harness's phone trains today, from the same rule the app uses */
const todaySession = documentSessionFor([6, 0, 1, 2]);
choosePlan('upperLower');
/* half of today's session is behind him: nine of the eighteen sets */
[3, 3, 3].forEach((n, i) => {
  const ex = todaySession.exercises[i];
  if (ex) setExerciseSets(`${ex.mediaId}-${i}`, Math.min(ex.sets, n));
});

/* a plan the engine actually built, so the generated-plan screen has one to draw */
const builtPlan = engine.generate({
  sex: 'male', age: 24, height_cm: 178, weight_kg: 64.5, experience: 'novice',
  days_per_week: 4, equipment: 'full_gym', goal: 'hypertrophy', session_minutes: 60,
  injuries: [], activity_level: 'moderate', pregnancy_status: null,
} as never) as never;

const which = new URLSearchParams(location.search).get('screen') ?? 'home';

const noop = () => undefined;
const screens: Record<string, React.ReactElement> = {
  onboarding: <Onboarding onDone={noop} />,
  auth: <AuthScreen mode="signup" api={{ signup: async () => ({ ok: true }), login: async () => ({ ok: true }) } as never} />,
  home: <Home mode="training" live go={noop} />,
  water: <WaterLog />,
  steps: <StepsScreen />,
  'steps-gate': <StepsGate />,
  profile: <ProfileScreen />,
  plan: <PlanScreen />,
  'plan-builder': <PlanBuilder />,
  'plan-pick': <PlanPicker />,
  workout: <WorkoutScreen />,
  exercise: <ExerciseTracker exercise={todaySession.exercises[0]} index={0} />,
  nutrition: <NutritionScreen />,
  'plan-generated': <GeneratedPlan plan={builtPlan} showReview={false} />,
};

createRoot(document.getElementById('root')!).render(
  <ThemeProvider direction="rtl">
    <View style={{ width: 390, height: 844, backgroundColor: '#070910', overflow: 'hidden' }}>
      {screens[which] ?? screens.home}
    </View>
  </ThemeProvider>,
);
