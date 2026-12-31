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
import { GlassTabBar, HouseIcon, UtensilsIcon, ChartColumnIcon, PersonIcon, DumbbellIcon } from '../lib/index';
import { addMeal, getMeals, choosePlan, getProfile, logWater, reloadFromStorage, resetProfile, updateProfile } from '../gallery/store';
import { setStepsGoal } from '../gallery/goals';
import { addWeighIn } from '../gallery/logs';
import { set as kvSet } from '../gallery/kv';

/* the state a phone is in after أول تشغيل and picking a plan */
updateProfile({ name: 'محمد', age: 23, heightCm: 178, weightKg: 64.5, activity: 'moderate', daysAvailable: 4, trainingDays: [6, 0, 1, 2], trainingExperienceMonths: 3, sex: 'male', goalWeightKg: null } as never);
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
 * One Health Connect shim, one generator, so every screen reads the same days.
 *
 * Two fixtures used to seed the same day with different numbers (?steps=1 held its
 * own week array while ?hist=1 generated its own), and a screenshot of «يوم» said
 * 7,215 while the same day said 4,200 in «أسبوع» and on the home screen. A harness
 * that disagrees with itself cannot show whether the app agrees with itself.
 *
 * ?steps=1 seeds 30 days, ?hist=1 seeds 400, ?hist=short seeds 60.
 */
const seedHealth = (dayCount: number) => {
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
  /*
   * Today's two-hour buckets must add up to today's own total. They used to be a
   * fixed array that summed to 7,215 while `days[today]` said 4,200, so «يوم» read
   * one number and «أسبوع» and the home card read another for the same day.
   */
  const shape = [40, 120, 780, 1420, 1980, 1240, 610, 520, 410, 95, 0, 0];
  const shapeSum = shape.reduce((a, b) => a + b, 0);
  const todayKey = `${now.getFullYear()}-${`${now.getMonth() + 1}`.padStart(2, '0')}-${`${now.getDate()}`.padStart(2, '0')}`;
  const todayTotal = days[todayKey] ?? 0;
  const hours = shape.map((v) => Math.round((v / shapeSum) * todayTotal));
  const drift = todayTotal - hours.reduce((a, b) => a + b, 0);
  /* the rounding lands on the busiest bucket: a -1 on an empty one made a record
     the app drops as a non-measurement, and the day read one step high */
  if (drift !== 0) hours[hours.indexOf(Math.max(...hours))] += drift;
  (globalThis as unknown as { __BULKER_HEALTH__?: unknown }).__BULKER_HEALTH__ = {
    days,
    hours,
    sleep,
    weights,
    history: dayCount >= 400,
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
};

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
  seedHealth(hist === 'short' ? 60 : 400);
} else if (new URLSearchParams(location.search).get('steps') === '1') {
  seedHealth(30);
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

/*
 * ?meals=1 writes three meals on the app's own log so التغذية can be seen with a
 * day's food in it. Fixture of this file only: the app never reads this param.
 */
if (new URLSearchParams(location.search).get('meals') === '1' && getMeals().length === 0) {
  addMeal({ name: 'فطار', detail: 'بيض وجبنة وعيش بلدي', kcal: 620, protein: 34 });
  addMeal({ name: 'غدا', detail: 'فراخ مشوية ورز وسلطة', kcal: 880, protein: 62 });
  addMeal({ name: 'سناك', detail: 'زبادي ومكسرات', kcal: 310, protein: 18 });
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
function HarnessTabBar({ active }: { active: number }) {
  const muted = '#A7ADB3';
  const accent = '#E06D22';
  const items = [
    { label: 'الرئيسية', icon: <HouseIcon size={22} strokeWidth={2} color={active === 0 ? accent : muted} /> },
    { label: 'تمارين', icon: <DumbbellIcon size={22} strokeWidth={2} color={active === 1 ? accent : muted} /> },
    { label: 'قائمة', icon: <UtensilsIcon size={22} strokeWidth={2} color={active === 2 ? accent : muted} /> },
    { label: 'تقدم', icon: <ChartColumnIcon size={22} strokeWidth={2} color={active === 3 ? accent : muted} /> },
    { label: 'شخصي', icon: <PersonIcon size={22} strokeWidth={2} color={active === 4 ? accent : muted} /> },
  ];
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}>
      <GlassTabBar active={active} items={items.map((i) => ({ ...i, onPress: () => {} }))} />
    </View>
  );
}

createRoot(document.getElementById('root')!).render(
  <ThemeProvider direction="rtl">
    <View style={{ width: 390, height: 844, backgroundColor: '#070910', overflow: 'hidden' }}>
      {screens[which] ?? screens.plan}
      {which === 'progress' ? <HarnessTabBar active={3} /> : null}
      {which === 'profile' ? <HarnessTabBar active={4} /> : null}
      {/* تمارين and قائمة are tabs in the app, so the bar belongs in their shots too:
          a shot without it showed a screen nobody sees on the phone */}
      {which === 'plan' ? <HarnessTabBar active={1} /> : null}
      {which === 'nutrition' ? <HarnessTabBar active={2} /> : null}
    </View>
  </ThemeProvider>,
);
