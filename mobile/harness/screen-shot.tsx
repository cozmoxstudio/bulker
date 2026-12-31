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
import { NutritionScreen } from '../gallery/nutrition';
import { ProgressScreen } from '../gallery/progress';
import { GlassTabBar, HouseIcon, ClipboardIcon, TrendIcon, PersonIcon, DumbbellIcon } from '../lib/index';
import { choosePlan, getProfile, logWater, reloadFromStorage, resetProfile, updateProfile } from '../gallery/store';
import { setStepsGoal } from '../gallery/goals';
import { addWeighIn } from '../gallery/logs';
import { set as kvSet } from '../gallery/kv';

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

/*
 * ?steps=1 puts a week of step counts on the harness's Health Connect shim so the
 * ring can be seen at all. It is a fixture of this file and nothing else: the app
 * never reads this global, and on a phone the numbers come from Health Connect.
 */
if (new URLSearchParams(location.search).get('steps') === '1') {
  const week = [6120, 7430, 5210, 9180, 4380, 10340, 7215];
  const days: Record<string, number> = {};
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`;
    days[key] = week[6 - i];
  }
  (globalThis as unknown as { __BULKER_HEALTH__?: unknown }).__BULKER_HEALTH__ = {
    days,
    hours: [40, 120, 780, 1420, 1980, 1240, 610, 520, 410, 95, 0, 0],
  };
}

/*
 * ?water=800 logs that many millilitres on the harness's own store so the glass can
 * be seen at a level. Fixture of this file only; the app never reads this param.
 */
const waterSeed = Number(new URLSearchParams(location.search).get('water') ?? '0');
if (waterSeed > 0) logWater(waterSeed, 'water');

/*
 * ?hist=1 seeds a long Health Connect history so the month and year ranges can be
 * seen; ?hist=0 leaves the history permission out, which is the year's gate; and
 * ?hist=short seeds two months, which is the year's "not enough data" state.
 * Fixtures of this file and nothing else: the app never reads this global.
 */
const hist = new URLSearchParams(location.search).get('hist');
if (hist) {
  const dayCount = hist === 'short' ? 60 : 400;
  const days: Record<string, number> = {};
  const sleep: Record<string, number> = {};
  const weights: Record<string, number> = {};
  const now = new Date();
  for (let i = dayCount - 1; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`;
    /* one day in nine has no record at all: the gap has to be visible, not a zero */
    if (i % 9 === 4) continue;
    days[key] = 4200 + ((i * 977) % 5600);
    sleep[key] = Number((5.9 + ((i * 31) % 22) / 10).toFixed(1));
    if (i % 3 === 0) weights[key] = Number((64.5 + (i / dayCount) * 4).toFixed(1));
  }
  (globalThis as unknown as { __BULKER_HEALTH__?: unknown }).__BULKER_HEALTH__ = {
    days,
    hours: [40, 120, 780, 1420, 1980, 1240, 610, 520, 410, 95, 0, 0],
    sleep,
    weights,
    history: hist !== '0',
    summary: {
      sleepHours: 7.2,
      heartBpm: 66,
      heartSamples: 40,
      weightKg: 64.5,
      workouts: { sessions: 3, minutes: 145 },
      waterMl: 1200,
      kcalBurned: 2340,
      kcalEaten: 1980,
    },
  };
}

/*
 * ?goal=10800 opens the step goal with that number, the state شخصي produces when he
 * accepts the suggestion; ?wgoal=72 sets a weight goal, which stores the weight he is
 * on today as the starting weight. Fixtures of this file only.
 */
const goalParam = Number(new URLSearchParams(location.search).get('goal') ?? '0');
if (goalParam > 0) setStepsGoal({ enabled: true, value: goalParam });
const wGoalParam = Number(new URLSearchParams(location.search).get('wgoal') ?? '0');
if (wGoalParam > 0) {
  const now = getProfile();
  updateProfile({ goalWeightKg: wGoalParam, startWeightKg: now.weightKg });
}

/*
 * ?weigh=1 writes three weigh-ins over the last month on the app's own log, so the
 * weight card can show the date of the reading and the change. Fixture of this file.
 */
if (new URLSearchParams(location.search).get('weigh') === '1') {
  /*
   * The weight chart reads the store's own day series, which is hydrated from this key
   * at launch, so the fixture is written before the launch read rather than after it.
   */
  const weight: Record<string, number> = {};
  const now = new Date();
  for (const [back, kg] of [[29, 65.8], [14, 65.1], [1, 64.5]] as const) {
    const d = new Date(now);
    d.setDate(d.getDate() - back);
    weight[`${d.getFullYear()}-${`${d.getMonth() + 1}`.padStart(2, '0')}-${`${d.getDate()}`.padStart(2, '0')}`] = kg;
  }
  kvSet('bulker.history.v1', JSON.stringify({ water: {}, weight, sets: {} }));
  reloadFromStorage();
}

const screens: Record<string, React.ReactElement> = {
  plan: <PlanScreen />,
  profile: <ProfileScreen />,
  steps: <StepsScreen />,
  workout: <WorkoutScreen />,
  home: <Home mode="training" live />,
  nutrition: <NutritionScreen />,
  progress: <ProgressScreen />,
};

/**
 * The tab bar the app shell draws on every tab. The screen harness mounts one screen
 * on its own, so for تقدم it draws the same bar with تقدم selected - otherwise the
 * screenshot shows a screen nobody will ever see on the phone.
 */
function HarnessTabBar() {
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
      <GlassTabBar
        active={3}
        items={[
          { label: 'الرئيسية', icon: <HouseIcon size={22} strokeWidth={2} color="#A7ADB3" />, onPress: () => {} },
          { label: 'تمارين', icon: <DumbbellIcon size={22} strokeWidth={2} color="#A7ADB3" />, onPress: () => {} },
          { label: 'قائمة', icon: <ClipboardIcon size={22} strokeWidth={2} color="#A7ADB3" />, onPress: () => {} },
          { label: 'تقدم', icon: <TrendIcon size={22} strokeWidth={2} color="#E06D22" />, onPress: () => {} },
          { label: 'شخصي', icon: <PersonIcon size={22} strokeWidth={2} color="#A7ADB3" />, onPress: () => {} },
        ]}
      />
    </View>
  );
}

createRoot(document.getElementById('root')!).render(
  <ThemeProvider direction="rtl">
    <View style={{ width: 390, height: 844, backgroundColor: '#070910', overflow: 'hidden' }}>
      {screens[which] ?? screens.plan}
      {which === 'progress' ? <HarnessTabBar /> : null}
    </View>
  </ThemeProvider>,
);
