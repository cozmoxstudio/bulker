import {
  dateKey, daysBetween, sleepAverage, weeklyWeightMeans, latestWaist, latestPain,
  type TrainingLogs,
} from './logs.ts';
import type { Plan } from './plan-engine.ts';
import { num, formatDate } from '../../src/i18n/format.ts';

/**
 * The 14-day review.
 *
 * `rules.tracking.review_cadence_days` sets the cadence: training 14, calories 14, photos 28.
 * `rules.tracking.signals_to_act` says what the review is allowed to change: add load, add sets,
 * deload, change calories — and each one points at the rule that decides it. Every message this
 * module produces carries `basis`, the dataset key it comes from, so nothing on the screen is an
 * opinion of the code.
 *
 * Missing data is named, never filled: a review with three weigh-ins says it has three weigh-ins
 * and does not guess a trend.
 */

export type CoachingKind =
  | 'weight' | 'calories' | 'load' | 'sets' | 'deload' | 'sleep' | 'pain' | 'waist' | 'missing';

export type CoachingMessage = {
  id: string;
  kind: CoachingKind;
  text_ar: string;
  text_en: string;
  /** The dataset key that decides this message. Never empty. */
  basis: string;
};

/** One line of the before/after screen: what changes, from what to what. */
export type ReviewChange = { id: string; kind: 'calories' | 'sets'; before: number; after: number };

export type Review = {
  due: boolean;
  days_since: number | null;
  cadence_days: number;
  window: { from: string; to: string; days: number } | null;
  weight: {
    weeks: number;
    trend_kg_per_week: number | null;
    target_kg_per_week: number | null;
    status: 'stalled' | 'fast' | 'on_track' | 'unknown';
  };
  calories: { current_kcal: number | null; delta_kcal: number; why: string | null };
  deload: { needed: boolean; trigger: string | null };
  load: { ready: boolean };
  messages: CoachingMessage[];
  missing: string[];
  /** Short stable id of this review's content: the same numbers never ask twice. */
  fingerprint: string;
  changes: ReviewChange[];
};

type Rules = Record<string, any>;

const round1 = (n: number) => Math.round(n * 10) / 10;

/**
 * The rate the plan is aiming at, in kg per week, positive for gain.
 *
 * nutrition.rate_pct_bw_per_week is the reference's band (percent of body weight per week), and it
 * is the only rate the engine returns — reading a kg/week key that does not exist made this return
 * null for every real plan, so the calorie correction never fired outside the tests.
 */
function targetRate(plan: Plan): number | null {
  const n = (plan.nutrition ?? {}) as Record<string, any>;
  const kg = Number((plan.profile as any)?.weight_kg ?? NaN);
  const direct = Number(n.rate_kg_per_week ?? n.target_rate_kg_per_week ?? NaN);
  if (Number.isFinite(direct)) return direct;
  const band = n.rate_pct_bw_per_week;
  if (Array.isArray(band) && band.length === 2 && Number.isFinite(kg)) {
    return round1((((Number(band[0]) + Number(band[1])) / 2) * kg) / 100);
  }
  const pct = Number(n.surplus_pct ?? NaN);
  if (Number.isFinite(pct) && Number.isFinite(kg)) return round1((kg * (pct / 100)) / 4.33);
  return null;
}

export function reviewPlan({
  plan, logs, rules, today = dateKey(), lastReviewDate,
}: {
  plan: Plan;
  logs: TrainingLogs;
  rules: Rules;
  today?: string;
  lastReviewDate?: string | null;
}): Review {
  const cadence = Number(rules?.tracking?.review_cadence_days?.training ?? 14);
  const since = lastReviewDate ? daysBetween(lastReviewDate, today) : null;
  const due = since === null ? true : since >= cadence;

  const messages: CoachingMessage[] = [];
  const missing: string[] = [];
  const push = (m: CoachingMessage) => messages.push(m);

  // --- window: the two weeks the review looks at -----------------------------------------------
  const from = dateKey(new Date(new Date(`${today}T00:00:00`).getTime() - (cadence - 1) * 86400000));
  const weighIns = (logs.weighIns ?? []).filter((w) => w.date >= from && w.date <= today);
  const window = { from, to: today, days: cadence };

  // --- weight trend ---------------------------------------------------------------------------
  const weeks = weeklyWeightMeans(logs, today);
  const target = targetRate(plan);
  let trend: number | null = null;
  if (weeks.length >= 2) {
    const last = weeks[weeks.length - 1];
    const prev = weeks[weeks.length - 2];
    if (last.days >= 3 && prev.days >= 3) trend = round1(last.mean - prev.mean);
  }
  let weightStatus: Review['weight']['status'] = 'unknown';
  if (trend !== null && target !== null) {
    if (target > 0) {
      if (trend <= 0 || trend < target * 0.5) weightStatus = 'stalled';
      else if (trend > target * 2) weightStatus = 'fast';
      else weightStatus = 'on_track';
    } else {
      // a cut: the rate is negative and losing slower than half the target is the stall
      if (trend >= 0 || trend > target * 0.5) weightStatus = 'stalled';
      else if (trend < target * 2) weightStatus = 'fast';
      else weightStatus = 'on_track';
    }
  }

  // --- calories: nutrition.adjustment_algorithm -----------------------------------------------
  const currentKcal = Number((plan.nutrition as any)?.kcal ?? NaN);
  let deltaKcal = 0;
  let calorieWhy: string | null = null;
  const step = 200; // inside the reference's 150-250 window, and under its 300 ceiling
  if (weightStatus === 'stalled') {
    deltaKcal = target !== null && target < 0 ? -step : step;
    calorieWhy = 'nutrition.adjustment_algorithm.rules';
    push({
      id: 'calories-up',
      kind: 'calories',
      basis: 'nutrition.adjustment_algorithm.rules',
      text_ar: deltaKcal > 0
        ? `وزنك واقف آخر أسبوعين. زوّد ${num(Math.abs(deltaKcal))} سعرة في اليوم وشوف الأسبوع الجاي.`
        : `وزنك واقف آخر أسبوعين. قلّل ${num(Math.abs(deltaKcal))} سعرة في اليوم وشوف الأسبوع الجاي.`,
      text_en: `Your weight has been flat for two weeks. Change calories by ${Math.abs(deltaKcal)} a day and check next week.`,
    });
  } else if (weightStatus === 'fast') {
    deltaKcal = target !== null && target < 0 ? step : -step;
    calorieWhy = 'nutrition.adjustment_algorithm.rules';
    push({
      id: 'calories-down',
      kind: 'calories',
      basis: 'nutrition.adjustment_algorithm.rules',
      text_ar: `وزنك بيتغيّر أسرع من الهدف. عدّل ${num(Math.abs(deltaKcal))} سعرة في اليوم.`,
      text_en: `Your weight is moving faster than the target. Adjust ${Math.abs(deltaKcal)} calories a day.`,
    });
  } else if (weightStatus === 'on_track') {
    push({
      id: 'calories-hold',
      kind: 'calories',
      basis: 'nutrition.adjustment_algorithm.rules',
      text_ar: 'وزنك ماشي حسب الهدف. مفيش داعي نغيّر السعرات.',
      text_en: 'Weight is on target — no calorie change.',
    });
  }
  if (Math.abs(deltaKcal) > 300) deltaKcal = Math.sign(deltaKcal) * 300; // the reference's hard ceiling

  // --- deload triggers ------------------------------------------------------------------------
  let deloadTrigger: string | null = null;
  const sleep = sleepAverage(logs, today, 7);
  if (sleep && sleep.avg < 6) {
    deloadTrigger = 'deload.triggers';
    push({
      id: 'sleep',
      kind: 'sleep',
      basis: 'deload.triggers',
      text_ar: `نومك متوسطه ${num(sleep.avg)} ساعة آخر ${num(sleep.nights)} ليالي. الأسبوع ده خفّف المجموعات وارجع تكمل.`,
      text_en: `Sleep averages ${sleep.avg} h over the last ${sleep.nights} nights. Take this week easier and pick it back up.`,
    });
  }
  const joints = ['low_back', 'knee_patellofemoral', 'shoulder_subacromial', 'elbow_tendinopathy', 'wrist', 'hip', 'ankle'];
  for (const joint of joints) {
    const pain = latestPain(logs, joint);
    if (!pain || pain.score <= 3) continue;
    const age = daysBetween(pain.date, today);
    if (age > 7) {
      deloadTrigger = 'deload.triggers';
      push({
        id: `pain-${joint}`,
        kind: 'pain',
        basis: 'deload.triggers',
        text_ar: `وجع ${joint} فوق ${num('3/10')} بقاله ${num(age)} يوم. وقّف التمرين اللي بيوجعه وشوف أسبوع.`,
        text_en: `Joint pain above 3/10 for ${age} days. Stop the exercise that provokes it and review.`,
      });
    }
  }
  if (deloadTrigger) {
    push({
      id: 'deload',
      kind: 'deload',
      basis: 'deload.triggers',
      text_ar: 'الأسبوع الجاي أسبوع تخفيف: قلّل المجموعات من 30 لـ50% وسيب 4–5 تكرارات قبل التعب.',
      text_en: 'Next week is a lighter week: 30–50% fewer sets, and stop 4–5 reps before you feel tired.',
    });
  }

  // --- add load: progression.primary_model ----------------------------------------------------
  /* "Top of the rep range at the target RIR" is the reference's own add-load signal, so the plan's
     prescription is what the logged sets are compared against. */
  const prescribed = new Map<string, { top: number; rir: number }>();
  for (const d of plan.days ?? []) {
    for (const x of d.exercises) {
      const [lo, hi] = String(x.reps).split(/[-\u2013]/).map((v) => parseInt(v, 10));
      const top = Number.isFinite(hi) ? hi : lo;
      const rir = Number(String(x.rir).replace(/[^0-9.]/g, ''));
      if (Number.isFinite(top)) prescribed.set(x.name, { top, rir: Number.isFinite(rir) ? rir : 2 });
    }
  }
  const setLogs = logs.setLogs ?? [];
  const recent = setLogs.filter((s) => s.date >= from && s.date <= today && s.sets.length > 0);
  const atTop = recent.filter((entry) => {
    const p = prescribed.get(entry.exercise);
    if (!p) return false;
    const last = entry.sets[entry.sets.length - 1];
    return last.reps >= p.top && (last.rir === null || last.rir <= p.rir);
  }).length;
  const loadReady = recent.length >= 4 && atTop >= Math.ceil(recent.length * 0.6);
  if (loadReady) {
    push({
      id: 'load',
      kind: 'load',
      basis: 'rules.tracking.signals_to_act.add_load',
      text_ar: 'وصلت لآخر عدد تكرارات مطلوب في معظم المجموعات. زوّد الوزن الجلسة الجاية وابدأ بعدد تكرارات أقل.',
      text_en: 'You hit the top of the range on most sets — add load next session and start at the bottom.',
    });
  }

  // --- waist: nutrition.adjustment_algorithm inputs -------------------------------------------
  const waist = latestWaist(logs);
  if (waist && daysBetween(waist.date, today) <= 7) {
    push({
      id: 'waist',
      kind: 'waist',
      basis: 'nutrition.adjustment_algorithm.inputs',
      text_ar: `الخصر آخر قياس ${num(waist.cm)} سم (${formatDate(waist.date, 'ar')}). قيسه كل أسبوع عشان نعرف الزيادة دهون ولا عضل.`,
      text_en: `Last waist ${waist.cm} cm (${formatDate(waist.date, 'en')}). Measure weekly.`,
    });
  }

  // --- what is missing, said plainly ----------------------------------------------------------
  if (weighIns.length < 7) missing.push(`وزن ${num(weighIns.length)} يوم من ${num(cadence)}`);
  if (!logs.intake.some((d) => d.date >= from && d.date <= today && d.complete)) missing.push('سعرات اليوم');
  if (!sleep) missing.push('ساعات النوم');
  if (!waist) missing.push('محيط الخصر');
  if (missing.length) {
    push({
      id: 'missing',
      kind: 'missing',
      basis: 'rules.tracking.log',
      text_ar: `عشان المراجعة تبقى دقيقة، ناقص: ${missing.join('، ')}.`,
      text_en: `For an accurate review, missing: ${missing.join(', ')}.`,
    });
  }

  /* What the person will see before/after, and the fingerprint the rejection is stored against. */
  const changes: ReviewChange[] = [];
  const baseKcal = Number((plan.nutrition as any)?.kcal ?? NaN);
  if (Number.isFinite(baseKcal) && deltaKcal !== 0) {
    changes.push({ id: 'kcal', kind: 'calories', before: Math.round(baseKcal), after: Math.round(baseKcal + deltaKcal) });
  }
  if (deloadTrigger) {
    const totalSets = (plan.days ?? []).reduce((s, d) => s + d.exercises.reduce((a, x) => a + x.sets, 0), 0);
    changes.push({ id: 'sets', kind: 'sets', before: totalSets, after: Math.round(totalSets * 0.55) });
  }
  const fingerprint = changes.length
    ? `${changes.map((c) => `${c.id}:${c.before}>${c.after}`).join('|')}`
    : 'none';

  return {
    fingerprint,
    changes,
    due,
    days_since: since,
    cadence_days: cadence,
    window,
    weight: { weeks: weeks.length, trend_kg_per_week: trend, target_kg_per_week: target, status: weightStatus },
    calories: { current_kcal: Number.isFinite(currentKcal) ? currentKcal : null, delta_kcal: deltaKcal, why: calorieWhy },
    deload: { needed: deloadTrigger !== null, trigger: deloadTrigger },
    load: { ready: loadReady },
    messages,
    missing,
  };
}

/**
 * The plan as the person is living it: what they accepted is applied to the numbers the screens show.
 *
 * `reviews.applied` is the record of an accepted change; this turns it into the plan itself, so the
 * calories on screen are the calories they agreed to, and a deload week really carries fewer sets.
 * Nothing is applied until `applyReviewChange` has written that record.
 */
export function applyChangesToPlan(plan: Plan, applied?: { kcalDelta?: number; deload?: boolean } | null): Plan {
  if (!applied || (!applied.kcalDelta && !applied.deload)) return plan;
  const nutrition = { ...(plan.nutrition ?? {}) } as Record<string, any>;
  if (Number.isFinite(Number(applied.kcalDelta)) && Number(applied.kcalDelta) !== 0) {
    const base = Number(nutrition.kcal);
    if (Number.isFinite(base)) nutrition.kcal = Math.round(base + Number(applied.kcalDelta));
  }
  const days = applied.deload
    ? (plan.days ?? []).map((d) => ({
      ...d,
      exercises: d.exercises.map((x) => ({ ...x, sets: Math.max(2, Math.round(x.sets * 0.55)) })),
    }))
    : plan.days;
  return { ...plan, nutrition, days } as Plan;
}
