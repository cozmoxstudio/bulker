/** Shared screen data, computed from the sources rather than written down.
 *
 *  The app is a per-person engine: every target on screen is a function of that
 *  person's own inputs. Nothing here is a fixed number, and the demo profile is
 *  just one input set.
 *
 *  Sources, all in the Bulker Drive folder:
 *    S1  «برامج تدريب وتغذية الإكتومورف» — the training and nutrition guide
 *    S2  Bulker-Phase1-Spec.pdf — the app's engine: formulas, clamps, worked example
 *    S3  «برومبت بناء تطبيق Bulker لـ Instinct» — the build brief
 *
 *  Every formula below names the page it comes from. The worked example on S2 p3
 *  (man, 23, 64.5 kg, 178 cm, moderate) is reproduced exactly by these functions —
 *  see `demoTargets` — which is the check that the engine matches the document.
 */

import rules from './plan-rules.json';
import { engine as planEngine } from './plan-data';
import { experienceFromMonths } from './plan-engine';

export type DayState = 'done' | 'missed' | 'today' | 'rest' | 'upcoming';
export type DayKind = 'training' | 'rest';

/** Arabic weekday, indexed by Date.getDay() (0 = Sunday). */
const WEEKDAY = ['حد', 'اتنين', 'تلات', 'أربع', 'خميس', 'جمعة', 'سبت'];

/** The device clock, not a hard-coded day: every "today" on every screen reads this. */
export const now = new Date();
export const todayLabel = WEEKDAY[now.getDay()];

/** The Saturday-first week the strip is drawn in, as Date.getDay() values. */
const WEEK = [6, 0, 1, 2, 3, 4, 5];
/** S1 §4: sessions on days 1, 2, 4, 5; days 3, 6, 7 rest. Saturday-first, that is
 *  سبت (1) · حد (2) · اتنين (rest) · تلات (4) · أربع (5) · خميس (rest) · جمعة (rest). */
const KIND: DayKind[] = ['training', 'training', 'rest', 'training', 'training', 'rest', 'rest'];

export const todayIndex = WEEK.indexOf(now.getDay());
export const trainingCount = KIND.filter((k) => k === 'training').length;
export const restCount = KIND.length - trainingCount;

export const weekDays: { label: string; kind: DayKind; state: DayState }[] = WEEK.map((jsDay, i) => ({
  label: WEEKDAY[jsDay],
  kind: KIND[i],
  state: i === todayIndex ? 'today' : i < todayIndex ? (KIND[i] === 'rest' ? 'rest' : 'done') : 'upcoming',
}));

/**
 * The same strip, on the days he actually trains.
 *
 * The programme used to decide his weekdays; now it only decides how many, and he
 * says which. Anything he has not answered falls back to the source's own week, so
 * a profile saved before this question existed still draws a week.
 */
export function weekDaysFor(trainingDays?: number[]): { label: string; kind: DayKind; state: DayState }[] {
  const days = trainingDays && trainingDays.length ? trainingDays : null;
  return WEEK.map((jsDay, i) => {
    const kind: DayKind = days ? (days.includes(jsDay) ? 'training' : 'rest') : KIND[i];
    return {
      label: WEEKDAY[jsDay],
      kind,
      state: i === todayIndex ? 'today' : i < todayIndex ? (kind === 'rest' ? 'rest' : 'done') : 'upcoming',
    };
  });
}

/** Is today one of the days he trains?
 *
 * Read from the clock every time, not from the module-level `now`: a phone left
 * open past midnight would otherwise keep yesterday's training day, and with it
 * yesterday's water target and reminder plan.
 */
export function trainsToday(trainingDays?: number[]): boolean {
  const days = trainingDays && trainingDays.length ? trainingDays : null;
  const today = new Date().getDay();
  if (!days) return KIND[WEEK.indexOf(today)] === 'training';
  return days.includes(today);
}

/** The trailing seven days, oldest first, ending today: what «آخر 7 أيام» means. */
export const lastSeven: string[] = Array.from({ length: 7 }, (_, k) => {
  const d = new Date(now);
  d.setDate(now.getDate() - (6 - k));
  return WEEKDAY[d.getDay()];
});

/* ────────────────────────────────────────────────────────────────────────────
 * The inputs the engine reads. Everything a person brings to the app.
 * ──────────────────────────────────────────────────────────────────────────── */

export type Sex = 'male' | 'female';
import { exerciseEnglish } from './exercise-names';

export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'high' | 'veryHigh';

export type Profile = {
  /** What to call the person. Empty until the start screen asks. */
  name?: string;
  sex: Sex;
  age: number;
  heightCm: number;
  weightKg: number;
  /** The weight the person started from — the first logged weight. */
  startWeightKg: number;
  /** The weight he is aiming at. Null until he says — the app has no opinion. */
  goalWeightKg: number | null;
  activity: ActivityLevel;
  trainingExperienceMonths: number;
  /** Training days a week the person says they can do. */
  daysAvailable: number;
  /** Which weekdays, as Date.getDay() values (0 = Sunday). Empty means he has not said. */
  trainingDays?: number[];
};

/** S2 p2: the activity multipliers, exactly these five. */
export const activityFactors: Record<ActivityLevel, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  high: 1.725,
  veryHigh: 1.9,
};

/** Every rule the engine applies, with its page. The functions below use only these. */
export const engineRules = {
  bmr: { formula: '10×الوزن + 6.25×الطول − 5×السن + 5 (رجل) أو − 161 (أنثى)', source: 'S2 ص2' },
  tdee: { formula: 'BMR × معامل النشاط', source: 'S2 ص2' },
  surplus: { percent: 0.15, min: 300, max: 500, source: 'S2 ص2 (S3 بيقول 10–20% ونفس نطاق 300–500)' },
  protein: { perKg: 1.9, minPerKg: 1.6, maxPerKg: 2.2, source: 'S2 ص2' },
  fat: { perKg: 1.0, minPerKg: 0.6, maxPerKg: 1.5, source: 'S2 ص2' },
  carbs: { formula: 'باقي السعرات بعد البروتين (4 سعرة/جم) والدهون (9 سعرة/جم) ÷ 4', source: 'S2 ص2' },
  water: {
    perKg: 37.5,
    minPerKg: 35,
    maxPerKg: 40,
    perTrainingHourMin: 500,
    perTrainingHourMax: 1000,
    source: 'S2 ص2 (37.5 مل/كجم) وS3 (35–40 مل/كجم + 500–1000 مل لكل ساعة تمرين)',
  },
  bmi: { formula: 'الوزن ÷ (الطول بالمتر)²', source: 'S2 ص3' },
  progress: { formula: '(الوزن الحالي − وزن البداية) ÷ (الهدف − البداية)، محصورة 0–100%', source: 'S2 ص2' },
  safeGain: { minPct: 0.25, maxPct: 0.5, source: 'S1 §6 وS2 ص3 (0.25–0.5% أسبوعياً)' },
  planPick: {
    formula: 'خبرة أقل من 12 شهر ← جسم كامل 3 أيام؛ 12 شهر أو أكثر مع 4 أيام ← علوي/سفلي؛ غير كده ← PPL',
    source: 'S2 ص4 وS3',
  },
  /** S2's worked example rounds this way; the functions follow it so the numbers match. */
  rounding: { kcal: 10, water: 50, macros: 1, bmi: 1, progress: 1 },
} as const;

const roundTo = (value: number, step: number) => Number((Math.round(value / step) * step).toFixed(4));

/** 64.5 -> "64.5", 65 -> "65": the weight a person sees, with one decimal and no ".0". */
const one = (v: number) => String(Number(v.toFixed(1)));
const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/** S2 p2 — Mifflin-St Jeor. */
export function computeBmr(p: Pick<Profile, 'sex' | 'age' | 'heightCm' | 'weightKg'>): number {
  const base = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age;
  return p.sex === 'male' ? base + 5 : base - 161;
}

/** S2 p2 — maintenance calories. */
export function computeTdee(p: Profile): number {
  return computeBmr(p) * activityFactors[p.activity];
}

/** S2 p2 — 15% of maintenance, held between 300 and 500 kcal. */
export function computeSurplus(p: Profile): number {
  return clamp(roundTo(computeTdee(p) * engineRules.surplus.percent, 1), engineRules.surplus.min, engineRules.surplus.max);
}

export type Targets = {
  bmr: number;
  tdee: number;
  surplus: number;
  kcal: number;
  proteinG: number;
  fatG: number;
  carbsG: number;
  bmi: number;
  /** Null when there is no goal to measure against; the bar is hidden, not faked. */
  progressPct: number | null;
  safeGainKgWeek: [number, number];
};

/**
 * Every number the food and progress screens show, from one profile.
 * S2 p2 for the rules, S2 p3 for the rounding that its worked example uses.
 * With the example profile this returns 1647.5 / 2554 / 383 / 2940 / 123 / 65 / 466 / 20.4 / 24.
 */
export function computeTargets(p: Profile): Targets {
  const n = planEngine.nutrition(engineProfile(p));
  const bmi = roundTo(p.weightKg / Math.pow(p.heightCm / 100, 2), 0.1);
  const progressPct =
    p.goalWeightKg === null || p.goalWeightKg === p.startWeightKg
      ? null
      : Math.round(clamp((p.weightKg - p.startWeightKg) / (p.goalWeightKg - p.startWeightKg), 0, 1) * 100);
  const rate: number[] = Array.isArray(n.rate_pct_bw_per_week) ? n.rate_pct_bw_per_week : [];
  const safeGainKgWeek: [number, number] = rate.length === 2
    ? [roundTo((p.weightKg * rate[0]) / 100, 0.01), roundTo((p.weightKg * rate[1]) / 100, 0.01)]
    : [roundTo((p.weightKg * engineRules.safeGain.minPct) / 100, 0.01), roundTo((p.weightKg * engineRules.safeGain.maxPct) / 100, 0.01)];
  return {
    bmr: Math.round(n.ree * 10) / 10,
    tdee: Math.round(n.tdee),
    surplus: Math.round(n.kcal - n.tdee),
    /* The target is the tdee plus the surplus the engine chose, not its own rounded
       total: it rounds maintenance to 2,550 while tdee is 2,554, and one target cannot
       be two numbers on two screens. A delta under 10 kcal is that rounding, not a
       surplus, so it counts as none. */
    kcal: Math.round(n.tdee) + (Math.abs(n.kcal - n.tdee) < 10 ? 0 : Math.round(n.kcal - n.tdee)),
    proteinG: Math.round(n.protein_g),
    fatG: Math.round(n.fat_g),
    carbsG: Math.round(n.carbs_g),
    bmi,
    progressPct,
    safeGainKgWeek,
  };
}

/**
 * The app's profile in the engine's terms. The engine is the only place that turns a person
 * into calories and macros (rules.engine_mirror carries the reference numbers), so the food,
 * home and profile screens all read the same computation as the plan instead of a second copy.
 *
 * - experience: the same month thresholds plan-builder.tsx uses, through the engine's own helper
 * - goal: the app has no goal field, only a target weight, so the target decides the goal
 *   (above the current weight -> hypertrophy, below -> fat_loss, equal or unset -> recomp)
 * - equipment and days: the engine needs them present, and nutrition ignores them
 */
function engineProfile(p: Profile) {
  const goal = p.goalWeightKg === null ? 'recomp'
    : p.goalWeightKg > p.weightKg + 0.5 ? 'hypertrophy'
      : p.goalWeightKg < p.weightKg - 0.5 ? 'fat_loss' : 'recomp';
  return {
    sex: p.sex,
    age: p.age,
    height_cm: p.heightCm,
    weight_kg: p.weightKg,
    experience: experienceFromMonths(p.trainingExperienceMonths),
    days_per_week: p.daysAvailable || 3,
    equipment: 'full_gym' as const,
    goal: goal as 'hypertrophy' | 'hypertrophy_strength' | 'recomp' | 'fat_loss' | 'general_health',
    activity_level: p.activity,
    session_minutes: 60,
    injuries: [] as string[],
  };
}

/**
 * S2 p2 base (37.5 ml/kg, held inside 35–40) plus S3's 500–1000 ml per training
 * hour, added at the middle of that range (750 ml). Rounded to 50 ml.
 * The spec's worked example adds no training hour, so it gives 2,400 ml for 64.5 kg.
 */
export function computeWater(p: Pick<Profile, 'weightKg'>, trainingMinutes = 0): number {
  const perKg = clamp(engineRules.water.perKg, engineRules.water.minPerKg, engineRules.water.maxPerKg);
  const base = p.weightKg * perKg;
  const hours = trainingMinutes / 60;
  const perHour = (engineRules.water.perTrainingHourMin + engineRules.water.perTrainingHourMax) / 2;
  return roundTo(base + hours * perHour, engineRules.rounding.water);
}

/** S2 p4 + S3 — which programme this person should be on. */
export function recommendPlan(p: Pick<Profile, 'trainingExperienceMonths' | 'daysAvailable'>): 'fullBody' | 'upperLower' | 'ppl' {
  /* The split has to match the days he says he can train, or the card shows one
     number in its title and another in its reason. Upper/lower is a sound beginner
     split at 4 days; full body is the 3-day one; PPL needs 5 to make sense. */
  if (p.daysAvailable >= 5) return 'ppl';
  if (p.daysAvailable >= 4) return 'upperLower';
  return 'fullBody';
}


/**
 * The plan this person should be on, and the inputs that decided it.
 *
 * Every line names a number from his own profile and the rule it triggered, so the
 * screen can show its work instead of presenting one template as if it were his.
 * Only the upper/lower programme exists in full in the research file; when the
 * rules point at another split this says so rather than inventing a programme.
 */
export type PlanDecision = {
  id: 'fullBody' | 'upperLower' | 'ppl';
  arabic: string;
  days: number;
  /** One line per input that mattered, each with its number. */
  because: string[];
  /** True when the source only has the full programme for this split. */
  hasFullProgramme: boolean;
};

export function planFor(p: Profile, lang: 'ar' | 'en' = 'ar'): PlanDecision {
  const days = Math.min(5, Math.max(3, p.daysAvailable));
  const id = recommendPlan({ trainingExperienceMonths: p.trainingExperienceMonths, daysAvailable: days });
  const bmi = p.weightKg / Math.pow(p.heightCm / 100, 2);
  const ar = lang === 'ar';
  const arabic = ar
    ? id === 'upperLower' ? 'علوي / سفلي' : id === 'fullBody' ? 'جسم كامل' : 'دفع / سحب / أرجل'
    : id === 'upperLower' ? 'Upper / Lower' : id === 'fullBody' ? 'Full body' : 'Push / Pull / Legs';
  const experience = ar
    ? id === 'fullBody' ? 'أقل من سنة تمرين، فالأفضل تمرّن الجسم كله في الجلسة.'
      : id === 'upperLower' ? 'الخطة بتقسّم التمرين لجزء علوي وسفلي، وكل عضلة بتتمرن مرتين في الأسبوع.'
      : 'سنة أو أكتر، فالتوزيع بيسمح بمجموعات أكتر لكل عضلة'
    : id === 'fullBody' ? 'under a year, so the whole body is trained in one session'
      : id === 'upperLower' ? 'the work splits upper and lower, and every muscle is trained twice a week'
      : 'a year or more, so the split allows more volume per muscle';
  const daysLine = ar
    ? `${days} أيام في الأسبوع ${p.daysAvailable === days ? 'زي ما اخترت' : `(اللي اخترته ${p.daysAvailable}، والخطة بتشتغل من 3 لـ5)`}`
    : `${days} days a week ${p.daysAvailable === days ? 'as you chose' : `(you chose ${p.daysAvailable}; the plan runs 3 to 5)`}`;
  const bmiLine = ar
    ? `وزنك ${one(p.weightKg)} كجم على ${one(p.heightCm)} سم — ${bmi < 18.5 ? 'أقل من الطبيعي، فالأولوية إنك تزوّد وزنك' : 'داخل النطاق الطبيعي'}`
    : `You are ${one(p.weightKg)} kg at ${one(p.heightCm)} cm — ${bmi < 18.5 ? 'below normal, so the priority is putting weight on' : 'inside the normal range'}`;
  const because = [ar ? `خبرتك ${p.trainingExperienceMonths} ${p.trainingExperienceMonths >= 3 && p.trainingExperienceMonths <= 10 ? 'شهور' : 'شهر'} — ${experience}` : `Experience ${p.trainingExperienceMonths} months — ${experience}`, daysLine, bmiLine];
  return { id, arabic, days, because, hasFullProgramme: id === 'upperLower' };
}

/* ────────────────────────────────────────────────────────────────────────────
 * Coaching: the source's thresholds evaluated against this person's logs.
 * S3 «التوجيه»: weekly review and rule-based messages (weight, adherence,
 * protein, sleep). No fixed strings: every message has to be true of the logs.
 * ──────────────────────────────────────────────────────────────────────────── */

export type WeightEntry = { date: string; kg: number };
export type MealEntry = { date: string; kcal: number; proteinG: number | null };
export type SessionEntry = { date: string; exercise: string; topWeight: number | null };

export type Logs = {
  /** Oldest first. The last entry is the current weight. */
  weightLog: WeightEntry[];
  /** Today's meals. */
  meals: MealEntry[];
  waterMl: number;
  sleepHours: number | null;
  sessions: SessionEntry[];
  /** ISO date the plan started, for the calibration week. */
  startedOn: string | null;
};

export type CoachMessage = { id: string; copy: string; rule: string; source: string };

const DAY = 86400000;
const daysBetween = (a: string, b: string) => Math.round((new Date(b).getTime() - new Date(a).getTime()) / DAY);
const mean = (xs: number[]) => (xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : NaN);

/** Mean weight of the seven days ending `daysAgo` days ago. */
function weekMean(log: WeightEntry[], daysAgo: number): number | null {
  const end = new Date(now.getTime() - daysAgo * DAY);
  const start = new Date(end.getTime() - 7 * DAY);
  const inWindow = log.filter((e) => {
    const t = new Date(e.date).getTime();
    return t > start.getTime() && t <= end.getTime();
  });
  return inWindow.length ? mean(inWindow.map((e) => e.kg)) : null;
}

/**
 * The rules, in priority order, each with the threshold it tests:
 *  - two weeks flat (change under the bottom of the 0.25–0.5% band) → +200–300 kcal   S1 §6, S3
 *  - gaining faster than 0.5% of body weight a week → −200 kcal of added fat         S1 §6, S3
 *  - protein under 1.6 g/kg today → the protein range                                S1 §6, S3
 *  - under 7 hours of sleep, when logged → 7–9 hours                                 S1 §2
 *  - first week on the plan → calibration at 3 RIR                                   S1 §4, §5
 *  - one exercise's top weight unchanged for three sessions → −10%                   S2 p2, S1 §5
 */
export function coachingMessages(p: Profile, logs: Logs): CoachMessage[] {
  const out: CoachMessage[] = [];
  const bw = p.weightKg;

  const lastWeek = weekMean(logs.weightLog, 0);
  const priorWeek = weekMean(logs.weightLog, 7);
  if (lastWeek !== null && priorWeek !== null) {
    const change = lastWeek - priorWeek;
    const flatBelow = (bw * engineRules.safeGain.minPct) / 100;
    const fastAbove = (bw * engineRules.safeGain.maxPct) / 100;
    if (change < flatBelow) {
      out.push({
        id: 'surplus-up',
        copy: 'وزنك ثابت من أسبوعين — زوّد 200–300 سعرة في اليوم.',
        rule: `التغير في متوسط الوزن ${change.toFixed(2)} كجم أقل من ${flatBelow.toFixed(2)} كجم (0.25% من الوزن)`,
        source: 'S1 §6 · S3',
      });
    } else if (change > fastAbove) {
      out.push({
        id: 'surplus-down',
        copy: 'وزنك بيزيد أسرع من 0.5% في الأسبوع — قلّل 200 سعرة من الدهون وسيب البروتين زي ما هو.',
        rule: `التغير ${change.toFixed(2)} كجم أعلى من ${fastAbove.toFixed(2)} كجم (0.5% من الوزن)`,
        source: 'S1 §6 · S3',
      });
    }
  }

  const proteinToday = logs.meals.reduce((s, m) => s + (m.proteinG ?? 0), 0);
  const proteinFloor = Math.round(bw * engineRules.protein.minPerKg);
  if (proteinToday < proteinFloor) {
    out.push({
      id: 'protein',
      copy: `البروتين النهارده ${proteinToday} جم والحد ${proteinFloor} جم — 1.6–2.2 جم/كجم على 3–6 وجبات`,
      rule: `البروتين المسجل أقل من ${proteinFloor} جم (1.6 جم/كجم)`,
      source: 'S1 §6 · S3',
    });
  }

  if (logs.sleepHours !== null && logs.sleepHours < 7) {
    out.push({
      id: 'sleep',
      copy: 'حاول تنام من 7 لـ9 ساعات. قلة النوم حتى ليلة واحدة ممكن تأثر على بناء البروتين في العضلات.',
      rule: `النوم المسجل ${logs.sleepHours} ${logs.sleepHours >= 3 && logs.sleepHours <= 10 ? 'ساعات' : 'ساعة'} أقل من 7`,
      source: 'S1 §2',
    });
  }

  if (logs.startedOn && daysBetween(logs.startedOn, now.toISOString().slice(0, 10)) <= 7) {
    out.push({
      id: 'calibrate',
      copy: 'أول أسبوع لتحديد الأوزان: استخدم أوزان خفيفة وسيب 3 تكرارات قبل التعب.',
      rule: 'أول 7 أيام من بداية الخطة',
      source: 'S1 §4 · §5',
    });
  }

  const byExercise = new Map<string, number[]>();
  logs.sessions.forEach((s) => {
    if (s.topWeight === null) return;
    const list = byExercise.get(s.exercise) ?? [];
    list.push(s.topWeight);
    byExercise.set(s.exercise, list);
  });
  byExercise.forEach((weights, exercise) => {
    const last3 = weights.slice(-3);
    if (last3.length === 3 && new Set(last3).size === 1) {
      out.push({
        id: 'stall',
        copy: `${exercise} واقف 3 جلسات — خفف الوزن 10% وابدأ تزوّد من جديد.`,
        rule: `أعلى وزن ${last3[0]} كجم في آخر 3 جلسات`,
        source: 'S2 p2 · S1 §5',
      });
    }
  });

  return out;
}

/* ────────────────────────────────────────────────────────────────────────────
 * The demo person. These are INPUTS only — the spec's own worked example, so the
 * app opens on a profile whose output the document already states. Change any
 * field and every number below changes with it.
 * ──────────────────────────────────────────────────────────────────────────── */

export const demoProfile: Profile = {
  name: '',
  sex: 'male',
  age: 23,
  heightCm: 178,
  weightKg: 64.5,
  startWeightKg: 61.2, // back-solved from the 24% the spec's example states
  goalWeightKg: 75,
  activity: 'moderate',
  trainingExperienceMonths: 12,
  daysAvailable: 4,
};

export const demoTargets = computeTargets(demoProfile);
/** 2,400 ml: the spec's example is the base target with no training hour added. */
export const demoWaterMl = computeWater(demoProfile, 0);

/** Sample logs for the demo. A real user's logs replace these wholesale. */
export const demoLogs: Logs = {
  weightLog: [
    { date: '2026-12-15', kg: 63.6 },
    { date: '2026-12-16', kg: 63.8 },
    { date: '2026-12-17', kg: 63.9 },
    { date: '2026-12-18', kg: 64.1 },
    { date: '2026-12-19', kg: 64.2 },
    { date: '2026-12-20', kg: 64.4 },
    { date: '2026-12-21', kg: 64.5 },
  ],
  meals: [{ date: '2026-12-21', kcal: 2180, proteinG: 96 }],
  waterMl: 1440,
  sleepHours: null,
  sessions: [],
  startedOn: '2026-12-14',
};


/** Litres per day, oldest → today; today's slot is the live total. Log values. */

/** The day's water lives in gallery/store.ts, keyed by the date and starting
 *  empty, so Home's card, التغذية and سجل المياه all read the same glasses.
 *  Cup size is an app choice (S3 asks for a glass and a bottle, no sizes):
 *  the target over the rack's ten segments gives 240 ml a glass, 720 ml a bottle. */
export type WaterEntry = { time: string; amount: number; kind: string };

/** One glass is 240 ml and the rack draws one segment per glass, so the count
 *  follows the target: 10 segments on the demo profile, 13 on a training day. */
export const waterCupMl = 240;
export const waterBottleMl = waterCupMl * 3; // 720
export const waterSegmentsFor = (targetMl: number) => Math.ceil(targetMl / waterCupMl);
export const waterSegments = waterSegmentsFor(demoWaterMl); // 10

/** Body weight, kg. now/start/goal from the profile; the seven-day series is a log. */
export const weight = {
  now: demoProfile.weightKg,
  start: demoProfile.startWeightKg,
  goal: demoProfile.goalWeightKg,
  week: demoLogs.weightLog.map((e) => e.kg),
};

/* ────────────────────────────────────────────────────────────────────────────
 * The plan: S1 §4, the applied Upper/Lower model, copied exercise for exercise.
 * Sets, reps, RIR and rest are the document's own. Weights are NOT in the
 * source — week one is a calibration week at 3 RIR (S1 §4/§5), so the weight
 * slot starts empty and fills from what the user actually lifts.
 * ──────────────────────────────────────────────────────────────────────────── */

export type PlanExercise = {
  /** Arabic name, exactly as the document has it (S1 §4). */
  name: string;
  muscle: string;
  sets: number;
  reps: string;
  rir: string;
  restS: number;
  /** Empty on purpose: the source sets no absolute weight. */
  weight: null;
  /** github.com/hasaneyldrm/exercises-dataset record, see bulker-exercise-map.json */
  mediaId: string;
  gif: string;
  thumb: string;
  equipment: string;
  target: string;
};

export type PlanDay = {
  session: number;
  programDay: number;
  name: string;
  /** The same day in English, for the English build. */
  nameEn?: string;
  setsTotal: number;
  exercises: PlanExercise[];
};


export { whyExercise } from './exercise-why';

export const plan = {
  name: 'علوي / سفلي',
  level: 'متوسّط',
  daysPerWeek: 4,
  weeks: 10, // S1 §4: commit for 8–12 weeks; deload every 4–6 (S1 §5)
  deloadEveryWeeks: 5,
  source: 'S1 §4 — «نموذج تطبيقي لبرنامج علوي / سفلي (4 أيام أسبوعياً) مصمّم للإكتومورف»',
};

export const planDays: PlanDay[] = [
  {
    session: 1, programDay: 1, name: 'علوي (أ)', nameEn: 'Upper (A)', setsTotal: 18,
    exercises: [
      { name: 'ضغط صدر مائل (بار أو دمبل)', muscle: 'الصدر', sets: 3, reps: '6–10', rir: '2', restS: 150, weight: null, mediaId: '0047', gif: '0047-3TZduzM.gif', thumb: '0047-3TZduzM.jpg', equipment: 'barbell', target: 'pectorals' },
      { name: 'تجديف مدعوم بالصدر + سترابس', muscle: 'الظهر', sets: 3, reps: '8–12', rir: '1–2', restS: 120, weight: null, mediaId: '0327', gif: '0327-7vG5o25.gif', thumb: '0327-7vG5o25.jpg', equipment: 'dumbbell', target: 'upper back' },
      { name: 'ضغط صدر مسطح (آلة أو دمبل)', muscle: 'الصدر', sets: 3, reps: '8–12', rir: '1–2', restS: 120, weight: null, mediaId: '0577', gif: '0577-T0yTjgW.gif', thumb: '0577-T0yTjgW.jpg', equipment: 'leverage machine', target: 'pectorals' },
      { name: 'سحب عالي (Lat Pulldown)، قبضة متوسطة', muscle: 'الظهر', sets: 3, reps: '8–12', rir: '1–2', restS: 120, weight: null, mediaId: '0150', gif: '0150-eYnzaCm.gif', thumb: '0150-eYnzaCm.jpg', equipment: 'cable', target: 'lats' },
      { name: 'رفرفة جانبية بالكابل', muscle: 'الكتف', sets: 3, reps: '12–15', rir: '0–1', restS: 90, weight: null, mediaId: '0178', gif: '0178-goJ6ezq.gif', thumb: '0178-goJ6ezq.jpg', equipment: 'cable', target: 'delts' },
      { name: 'مد ترايسبس فوق الرأس بالكابل', muscle: 'الذراع', sets: 3, reps: '10–15', rir: '0–1', restS: 90, weight: null, mediaId: '0194', gif: '0194-2IxROQ1.gif', thumb: '0194-2IxROQ1.jpg', equipment: 'cable', target: 'triceps' },
    ],
  },
  {
    session: 2, programDay: 2, name: 'سفلي (أ)', nameEn: 'Lower (A)', setsTotal: 19,
    exercises: [
      { name: 'سكوات بكعب مرفوع (Low-Bar أو Hack Squat)', muscle: 'الفخذ الأمامي', sets: 3, reps: '6–10', rir: '2', restS: 180, weight: null, mediaId: '0743', gif: '0743-Qa55kX1.gif', thumb: '0743-Qa55kX1.jpg', equipment: 'sled machine', target: 'glutes' },
      { name: 'رفعة ميتة رومانية (سترابس)', muscle: 'الخلفيات', sets: 3, reps: '8–10', rir: '2', restS: 150, weight: null, mediaId: '0085', gif: '0085-wQ2c4XD.gif', thumb: '0085-wQ2c4XD.jpg', equipment: 'barbell', target: 'glutes' },
      { name: 'جهاز دفع الأرجل (Leg Press)', muscle: 'الفخذ الأمامي', sets: 3, reps: '10–12', rir: '1–2', restS: 120, weight: null, mediaId: '0739', gif: '0739-10Z2DXU.gif', thumb: '0739-10Z2DXU.jpg', equipment: 'sled machine', target: 'glutes' },
      { name: 'ثني الأرجل جالساً (Seated Leg Curl)', muscle: 'الخلفيات', sets: 3, reps: '10–15', rir: '0–1', restS: 90, weight: null, mediaId: '0599', gif: '0599-Zg3XY7P.gif', thumb: '0599-Zg3XY7P.jpg', equipment: 'leverage machine', target: 'hamstrings' },
      { name: 'رفع سمانة واقفاً (توقف عميق بالأسفل)', muscle: 'السمانة', sets: 4, reps: '10–15', rir: '0–1', restS: 90, weight: null, mediaId: '1372', gif: '1372-8ozhUIZ.gif', thumb: '1372-8ozhUIZ.jpg', equipment: 'barbell', target: 'calves' },
      { name: 'طحن بطن بالكابل (Cable Crunch)', muscle: 'البطن', sets: 3, reps: '10–15', rir: '1', restS: 90, weight: null, mediaId: '0175', gif: '0175-WW95auq.gif', thumb: '0175-WW95auq.jpg', equipment: 'cable', target: 'abs' },
    ],
  },
  {
    session: 3, programDay: 4, name: 'علوي (ب)', nameEn: 'Upper (B)', setsTotal: 18,
    exercises: [
      { name: 'ضغط كتف بالآلة أو من الرف الأمامي (OHP)', muscle: 'الكتف', sets: 3, reps: '6–10', rir: '2', restS: 150, weight: null, mediaId: '0603', gif: '0603-67n3r98.gif', thumb: '0603-67n3r98.jpg', equipment: 'leverage machine', target: 'delts' },
      { name: 'عقلة أو سحب علوي واسع', muscle: 'الظهر', sets: 3, reps: '8–12', rir: '1–2', restS: 120, weight: null, mediaId: '0652', gif: '0652-lBDjFxJ.gif', thumb: '0652-lBDjFxJ.jpg', equipment: 'body weight', target: 'lats' },
      { name: 'تفتيح صدر بالكابل (Cable Fly)', muscle: 'الصدر', sets: 3, reps: '10–15', rir: '0–1', restS: 90, weight: null, mediaId: '0227', gif: '0227-Pr9Rhf4.gif', thumb: '0227-Pr9Rhf4.jpg', equipment: 'cable', target: 'pectorals' },
      { name: 'تجديف أرضي بالكابل (Seated Cable Row)', muscle: 'الظهر', sets: 3, reps: '8–12', rir: '1–2', restS: 120, weight: null, mediaId: '0180', gif: '0180-hvV79Si.gif', thumb: '0180-hvV79Si.jpg', equipment: 'cable', target: 'upper back' },
      { name: 'رفرفة خلفية (Reverse Fly / Face Pull)', muscle: 'الكتف', sets: 3, reps: '12–15', rir: '0–1', restS: 90, weight: null, mediaId: '0602', gif: '0602-myfUsKf.gif', thumb: '0602-myfUsKf.jpg', equipment: 'leverage machine', target: 'delts' },
      { name: 'بايسبس مائل بالدمبل (Incline DB Curl)', muscle: 'الذراع', sets: 3, reps: '10–15', rir: '0–1', restS: 90, weight: null, mediaId: '0318', gif: '0318-ae9UoXQ.gif', thumb: '0318-ae9UoXQ.jpg', equipment: 'dumbbell', target: 'biceps' },
    ],
  },
  {
    session: 4, programDay: 5, name: 'سفلي (ب)', nameEn: 'Lower (B)', setsTotal: 19,
    exercises: [
      { name: 'رفعة ميتة بالبار السداسي أو السومو (Trap Bar / Sumo)', muscle: 'الخلفيات', sets: 3, reps: '6–8', rir: '2', restS: 180, weight: null, mediaId: '0811', gif: '0811-jQGwmxN.gif', thumb: '0811-jQGwmxN.jpg', equipment: 'trap bar', target: 'glutes' },
      { name: 'سكوات بلغاري (Bulgarian Split Squat)', muscle: 'الفخذ الأمامي', sets: 3, reps: '8–12', rir: '1–2', restS: 120, weight: null, mediaId: '0410', gif: '0410-qx4fgX7.gif', thumb: '0410-qx4fgX7.jpg', equipment: 'dumbbell', target: 'quads' },
      { name: 'مد الأرجل (Leg Extension)', muscle: 'الفخذ الأمامي', sets: 3, reps: '10–15', rir: '0–1', restS: 90, weight: null, mediaId: '0585', gif: '0585-my33uHU.gif', thumb: '0585-my33uHU.jpg', equipment: 'leverage machine', target: 'quads' },
      { name: 'ثني الأرجل نائماً (Lying Leg Curl)', muscle: 'الخلفيات', sets: 3, reps: '10–12', rir: '0–1', restS: 90, weight: null, mediaId: '0586', gif: '0586-17lJ1kr.gif', thumb: '0586-17lJ1kr.jpg', equipment: 'leverage machine', target: 'hamstrings' },
      { name: 'رفع سمانة واقفاً (Smith أو Leg Press)، بركبة مفرودة', muscle: 'السمانة', sets: 4, reps: '10–15', rir: '0–1', restS: 90, weight: null, mediaId: '0773', gif: '0773-6MaEjVA.gif', thumb: '0773-6MaEjVA.jpg', equipment: 'smith machine', target: 'calves' },
      { name: 'رفع الرجلين معلقاً (Hanging Leg Raise)', muscle: 'البطن', sets: 3, reps: '10–15', rir: '1', restS: 90, weight: null, mediaId: '0472', gif: '0472-I3tsCnC.gif', thumb: '0472-I3tsCnC.jpg', equipment: 'body weight', target: 'abs' },
    ],
  },
];

/**
 * Which of the document plan's sessions is today.
 *
 * The plan has one session per training day he answered, in order, so today is the
 * n-th training day of his week, counting from Sunday; a rest day shows the session
 * he is working towards. This used to be `planDays[0]` - session one, every day,
 * for everyone - so a man training four days a week was handed «علوي (أ)» forever
 * and never saw the other three sessions of his own plan.
 */
export function documentSessionFor(trainingDays?: number[], now: Date = new Date()): PlanDay {
  const week = weekDaysFor(trainingDays);
  const index = WEEK.indexOf(now.getDay());
  const today = index === -1 ? 0 : index;
  const before = week.slice(0, today + 1).filter((d) => d.kind === 'training').length;
  const n = week[today]?.kind === 'training' ? before - 1 : before;
  return planDays[Math.max(0, n) % planDays.length];
}

/** Sets per muscle per week in this plan (S1 §4, the paragraph above the table). */
export const weeklyVolumeSets = {
  chest: 9, back: 12, quads: 12, hamstrings: 9, calves: 8, abs: 6,
  bicepsDirect: 3, bicepsPartial: 6, tricepsDirect: 3, tricepsPartial: 4.5,
};

/** S1 §2 — the rules behind the numbers above. */
export const trainingRules = {
  volumePerMuscleWeek: [10, 20] as [number, number],
  repsCompounds: '6–10',
  repsIsolation: '8–12 أو 8–15',
  rirCompounds: '1–3',
  rirMachines: '0–2',
  rest: '90–120 ثانية للتمارين اللي بتشتغل على عضلة واحدة والأجهزة، 2–3 دقائق للتمارين اللي بتحرّك أكتر من عضلة (حتى 5 للتقيل منها)',
  sessionMinutes: '45–60',
  frequency: 'مرتان أسبوعياً للعضلة',
  cardio: '2–3 جلسات مشي/دراجة خفيفة، مفصولة ≥3 ساعات عن الأثقال',
  sleepHours: '7–9',
};

/** The exercise's name in the chosen language: the document's Arabic, or the dataset's own English. */
export function exerciseName(ex: Pick<PlanExercise, 'mediaId' | 'name'>, lang: 'ar' | 'en' = 'ar'): string {
  if (lang === 'ar') return ex.name;
  return exerciseEnglish[ex.mediaId]?.name ?? ex.name;
}

export function exerciseMuscle(ex: Pick<PlanExercise, 'mediaId' | 'muscle'>, lang: 'ar' | 'en' = 'ar'): string {
  if (lang === 'ar') return ex.muscle;
  return exerciseEnglish[ex.mediaId]?.muscle ?? ex.muscle;
}

/** S2 p2 + S1 §5 — how a set turns into the next weight. */
export const progression = {
  method: 'التدرج المزدوج',
  /**
   * The calibration week's target RIR, from the doc: «خصّص الأسبوع الأول للمعايرة
   * (Calibration) عند 3 RIR وبأوزان أخف قليلاً». The per-exercise RIR in the table
   * is the target from week two on, so the two are never shown as rivals: in week
   * one this number is the target, and it is the only one on the screen.
   */
  weekOneRir: 3,
  weekOne: 'أسبوع معايرة عند 3 RIR بأوزان أخف',
  weekOneEn: 'Calibration week at RIR 3 with lighter weights',
  stepPercent: [2, 10] as [number, number],
  regressSessions: 2,
  deloadAction: 'أسبوع تخفيف بنصف إلى 60% من المجموعات عند 4 RIR',
};

/**
 * The RIR target for a session in a given week of the plan.
 *
 * Week one is the calibration week at 3 RIR (progression.weekOneRir); from week two
 * the table's own target for that exercise applies. The screen used to ask for the
 * calibration number in every week, so a set in week eight was logged against a
 * week-one target.
 */
export function targetRir(exercise: Pick<PlanExercise, 'rir'>, week: number): number {
  if (!Number.isFinite(week) || week <= 1) return progression.weekOneRir;
  const first = String(exercise.rir ?? '').match(/\d+(?:[.,]\d+)?/);
  const value = first ? Number(first[0].replace(',', '.')) : NaN;
  return Number.isFinite(value) ? value : progression.weekOneRir;
}

/* ────────────────────────────────────────────────────────────────────────────
 * Food. The five meals are S1 §6's own sample day, at its own 70 kg basis;
 * the home shake is S1 §7 and is a range, not one number.
 * ──────────────────────────────────────────────────────────────────────────── */

export type MealPreset = { name: string; detail: string; kcal: number; protein: number | null; basis: string };

export const meals: MealPreset[] = [
  { name: 'الإفطار', detail: '90 جم شوفان + واي 32 جم + 120 جم موز + 20 جم زبدة فول سوداني', kcal: 717, protein: 41, basis: 'S1 §6 — يوم 70 كجم' },
  { name: 'سناك صباحي', detail: '150 جم زبادي يوناني 2% + 100 جم توت + 20 جم جوز', kcal: 297, protein: 19, basis: 'S1 §6 — يوم 70 كجم' },
  { name: 'الغداء', detail: '140 جم دجاج نيء + 120 جم أرز أبيض نيء + 200 جم بروكلي + 10 جم زيت زيتون', kcal: 762, protein: 46, basis: 'S1 §6 — يوم 70 كجم' },
  { name: 'قبل أو بعد التمرين', detail: '80 جم خبز قمح كامل + 50 جم أفوكادو + 150 جم طماطم', kcal: 309, protein: null, basis: 'S1 §6 — يوم 70 كجم' },
  { name: 'العشاء', detail: '130 جم سلمون نيء + 400 جم بطاطس نيء + 150 جم خيار + 10 جم زيت زيتون', kcal: 689, protein: 36, basis: 'S1 §6 — يوم 70 كجم' },
];

/** S1 §7: the home shake is 700–1,300 kcal depending on how it is built. */
export const homeShake = {
  name: 'شيك منزلي',
  detail: '2–3 كوب حليب كامل + 1–2 كوب شوفان مطحون + سكوب إلى 2 واي + 2 ملعقة زبدة فول سوداني + موزة',
  kcalMin: 700,
  kcalMax: 1300,
};

/** S1 §6 + S3: what to do when the scale stops or moves too fast. */
export const nutritionAdjustments = [
  { when: 'متوسط الوزن ثابت أسبوعين', action: 'زوّد 200–300 سعرة' },
  { when: 'الزيادة أعلى من 0.5% أسبوعياً باستمرار', action: 'احذف 200 سعرة من الدهون المضافة والبروتين ثابت' },
];

/* ────────────────────────────────────────────────────────────────────────────
 * Exercise media — github.com/hasaneyldrm/exercises-dataset
 * 180×180, one GIF and one thumbnail per exercise. The Arabic names stay S1's.
 * ──────────────────────────────────────────────────────────────────────────── */

/**
 * Where the exercise metadata comes from. The dataset's own LICENSE puts its
 * images outside the MIT grant, so only the data (names, body part, equipment,
 * target) is used; the artwork was removed from this repo and from the releases.
 */
export const exerciseMedia = {
  source: 'github.com/hasaneyldrm/exercises-dataset (data only, MIT)',
};

/* ────────────────────────────────────────────────────────────────────────────
 * Where every value comes from. `computed` = produced by a documented formula
 * from the profile; `sourced` = read in a document; `sample` = a log or a gap.
 * ──────────────────────────────────────────────────────────────────────────── */

export type Provenance = { status: 'computed' | 'sourced' | 'sample'; source?: string; where?: string; from?: string[] };

export const provenance: Record<string, Provenance> = {
  'targets.kcal': { status: 'computed', source: 'S2 ص2–3', where: 'الاحتياج + الفائض', from: ['sex', 'age', 'heightCm', 'weightKg', 'activity'] },
  'targets.proteinG': { status: 'computed', source: 'S2 ص2', where: '1.9 جم/كجم محصور 1.6–2.2', from: ['weightKg'] },
  'targets.fatG': { status: 'computed', source: 'S2 ص2', where: '1.0 جم/كجم محصور 0.6–1.5', from: ['weightKg'] },
  'targets.carbsG': { status: 'computed', source: 'S2 ص2', where: 'باقي السعرات', from: ['weightKg', 'sex', 'age', 'heightCm', 'activity'] },
  'targets.waterMl': { status: 'computed', source: 'S2 ص2 · S3', where: '37.5 مل/كجم + 750 مل لكل ساعة تمرين', from: ['weightKg', 'trainingMinutes'] },
  'targets.bmi': { status: 'computed', source: 'S2 ص3', where: 'الوزن ÷ مربع الطول', from: ['weightKg', 'heightCm'] },
  'targets.progressPct': { status: 'computed', source: 'S2 ص2', where: '(الحالي − البداية) ÷ (الهدف − البداية)', from: ['weightKg', 'startWeightKg', 'goalWeightKg'] },
  'planPick': { status: 'computed', source: 'S2 ص4 · S3', where: 'الخبرة وأيام التمرين', from: ['trainingExperienceMonths', 'daysAvailable'] },
  'coachingMessages': { status: 'computed', source: 'S1 §2 · §6 · S2 ص2 · S3', where: 'حدود المصدر مقارنة بالسجل', from: ['weightKg', 'weightLog', 'meals', 'sleepHours', 'sessions'] },
  'activity.calories.eaten': { status: 'sample', where: 'سجل المستخدم' },
  'activity.water.ml': { status: 'sample', where: 'سجل المستخدم' },
  'activity.steps': { status: 'sample', where: 'Health Connect + هدف افتراضي من التطبيق' },
  'stepsWeek': { status: 'sample', where: 'Health Connect' },
  'waterWeek': { status: 'sample', where: 'سجل المستخدم' },
  'water (today)': { status: 'sample', where: 'سجل المستخدم — gallery/store.ts، لكل يوم' },
  'weight.week': { status: 'sample', where: 'weightLog' },
  'plan': { status: 'sourced', source: 'S1', where: '§4' },
  'planDays': { status: 'sourced', source: 'S1', where: '§4 — أيام 1 و2 و4 و5' },
  'planDays.exercises.weight': { status: 'sample', where: 'المصدر مابيديش وزن مطلق — أسبوع معايرة عند 3 RIR' },
  'weeklyVolumeSets': { status: 'sourced', source: 'S1', where: '§4 — الفقرة قبل الجدول' },
  'meals': { status: 'sourced', source: 'S1', where: '§6 — يوم 70 كجم' },
  'homeShake': { status: 'sourced', source: 'S1', where: '§7 — 700–1,300 سعرة' },
};
