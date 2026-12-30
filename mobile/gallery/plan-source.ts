import React from 'react';
import { useGeneratedPlan } from './plan-store';
import type { Plan as EnginePlan, PlanDay as EngineDay, Exercise as EngineExercise } from './plan-engine';
import { documentSessionFor, weekDaysFor, todayIndex, type PlanDay, type PlanExercise } from './data';
import { exerciseNameAr, muscleArabic } from './plan-arabic';
import { useProfile } from './store';

/**
 * Where the screen gets its session from.
 *
 * Until now the app built a plan on his own numbers and then trained him on the
 * fixed document plan: `home.tsx` and `workout.tsx` read `todaySession` out of
 * `data.ts`, which is `planDays[0]` — always session one, whoever he is. This
 * module is the one place that decides: the built plan when there is one, the
 * document plan when there is not.
 */

/** The engine's exercise in the shape the screens already render. */
function toExercise(ex: EngineExercise): PlanExercise {
  const primary = (ex as unknown as { primary?: string[] }).primary;
  return {
    name: exerciseNameAr(ex.name),
    muscle: primary && primary.length ? (muscleArabic[primary[0]] ?? primary[0]) : '',
    sets: ex.sets,
    reps: ex.reps,
    rir: String(ex.rir),
    restS: ex.rest_sec,
    weight: null,
    mediaId: '',
    gif: '',
  };
}

function toDay(day: EngineDay, i: number): PlanDay {
  return {
    session: i + 1,
    programDay: i + 1,
    name: day.day,
    nameEn: day.day,
    setsTotal: day.exercises.reduce((s, e) => s + e.sets, 0),
    exercises: day.exercises.map(toExercise),
  };
}

/**
 * Which of the plan's days is today.
 *
 * The plan has one day per training day he answered, in order, so today is the
 * n-th training day of the week, counting from Sunday. A rest day still shows the
 * next session: the card is the session he is working towards, and Home already
 * says «يوم راحة» above it.
 */
export function sessionForToday(plan: EnginePlan | null, trainingDays?: number[]) {
  if (!plan || !Array.isArray(plan.days) || plan.days.length === 0) {
    return { session: documentSessionFor(trainingDays), fromPlan: false as const };
  }
  const days = plan.days.map(toDay);
  const week = weekDaysFor(trainingDays);
  const before = week.slice(0, todayIndex + 1).filter((d) => d.kind === 'training').length;
  const n = week[todayIndex]?.kind === 'training' ? before - 1 : before;
  return { session: days[Math.max(0, n) % days.length], fromPlan: true as const };
}

export function useTodaySession() {
  const plan = useGeneratedPlan();
  const [profile] = useProfile();
  return sessionForToday(plan, profile.trainingDays);
}

/** Answers the built plan was made from; a change here means the plan is out of date. */
const ANSWERED = ['weight_kg', 'days_per_week', 'goal', 'activity_level', 'experience', 'injuries'] as const;

export function planIsStale(plan: EnginePlan | null, profile: Record<string, unknown>): boolean {
  if (!plan) return false;
  const made = plan.profile as Record<string, unknown>;
  const now: Record<string, unknown> = {
    weight_kg: profile.weightKg,
    days_per_week: profile.daysAvailable,
    goal: profile.goal,
    activity_level: profile.activity,
    experience: profile.experience,
    injuries: profile.injuries,
  };
  return ANSWERED.some((k) => {
    const a = made?.[k];
    const b = now[k];
    if (Array.isArray(a) || Array.isArray(b)) return JSON.stringify(a ?? []) !== JSON.stringify(b ?? []);
    if (a === undefined || a === null || b === undefined || b === null) return false;
    return String(a) !== String(b);
  });
}

export function usePlanIsStale() {
  const plan = useGeneratedPlan();
  const [profile] = useProfile();
  return planIsStale(plan, profile as unknown as Record<string, unknown>);
}

/**
 * The next session after today, and how many days away it is.
 *
 * A rest day still has a next session, and the card names it instead of offering a
 * button that opens nothing: «الجلسة الجاية: كذا بكرة» is the whole point of the day.
 */
export function nextSession(plan: EnginePlan | null, trainingDays?: number[]) {
  const week = weekDaysFor(trainingDays);
  const training = week.map((d, i) => (d.kind === 'training' ? i : -1)).filter((i) => i >= 0);
  if (!training.length) return null;
  const days = plan && Array.isArray(plan.days) && plan.days.length ? plan.days.map(toDay) : null;
  let pos = training.findIndex((i) => i > todayIndex);
  let away: number;
  if (pos >= 0) away = training[pos] - todayIndex;
  else { pos = 0; away = 7 - todayIndex + training[0]; }
  if (days) return { session: days[pos % days.length], daysAway: away, fromPlan: true as const };
  const { planDays } = require('./data') as { planDays: PlanDay[] };
  return { session: planDays[pos % planDays.length], daysAway: away, fromPlan: false as const };
}

export function useNextSession() {
  const plan = useGeneratedPlan();
  const [profile] = useProfile();
  return nextSession(plan, profile.trainingDays);
}
