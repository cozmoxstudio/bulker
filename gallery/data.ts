/** Shared screen data. One source of truth per fact across the five screens.
 *
 *  Every coaching value here comes from one of the three documents in the Bulker
 *  Drive folder, and each carries its source in `provenance` below.
 *    S1  «برامج تدريب وتغذية الإكتومورف» — the training/nutrition guide
 *    S2  Bulker-Phase1-Spec.pdf — the app's own engine, formulas and worked example
 *    S3  «برومبت بناء تطبيق Bulker لـ Instinct» — the build brief
 *
 *  Values the sources do not cover are marked `sample: true` and are NOT presented
 *  as sourced. They are logs (what the user did) or open decisions (the step goal).
 */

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

/** The trailing seven days, oldest first, ending today: what «آخر 7 أيام» means. */
export const lastSeven: string[] = Array.from({ length: 7 }, (_, k) => {
  const d = new Date(now);
  d.setDate(now.getDate() - (6 - k));
  return WEEKDAY[d.getDay()];
});

/* ────────────────────────────────────────────────────────────────────────────
 * The profile the screens are showing.
 * S2 p3 «مثال محسوب (بيانات الشاشات)»: man, 23, 64.5 kg, 178 cm, moderate
 * activity, goal 75 kg. The engine's own worked example, so the numbers on
 * every screen agree with the document.
 * ──────────────────────────────────────────────────────────────────────────── */

export const profile = {
  sex: 'male' as const,
  age: 23,
  heightCm: 178,
  weightKg: 64.5,
  startWeightKg: 61.2, // derived from the 24% in S2 p3: (64.5 − 61.2) ÷ (75 − 61.2) = 0.239
  goalWeightKg: 75,
  activity: 'moderate' as const,
  activityFactor: 1.55,
  trainingExperienceMonths: 12, // S2 p4: 12+ months with 4 days free → Upper/Lower
  daysAvailable: 4,
};

/** S2 p2–3, the engine's own output for that profile. */
export const targets = {
  bmr: 1647.5, // Mifflin-St Jeor: 10W + 6.25H − 5A + 5
  tdee: 2554, // BMR × 1.55
  surplus: 383, // 15% of TDEE, clamped 300–500
  kcal: 2940, // tdee + surplus
  proteinG: 123, // 1.9 g/kg, clamped 1.6–2.2
  fatG: 65, // 1.0 g/kg, clamped 0.6–1.5
  carbsG: 466, // the remainder
  waterMl: 2400, // 37.5 ml/kg; plus 500–1000 ml per training hour (S3)
  bmi: 20.4,
  progressPct: 24,
  safeGainKgWeek: [0.16, 0.32] as [number, number], // 0.25–0.5% of body weight
};

/** Today's activity, one row per tracked habit.
 *  calories/water targets are the engine's; steps.target is NOT in any source —
 *  it is a sample goal, flagged, and the screen should not present it as coaching. */
export const activity = {
  workout: { done: 12, total: 18 }, // sets logged today of today's 18 planned (S1 §4 day 1); the logged half is sample
  calories: { eaten: 2180, target: targets.kcal }, // eaten is a log
  water: { ml: 1500, target: targets.waterMl }, // ml is a log
  steps: { count: 7420, target: 10000, targetSample: true }, // both are device/log values, not coaching
};

/** Steps per day, oldest → today. Log values from the device, not coaching. */
export const stepsWeek = [6200, 7800, 4100, 9000, 5500, 4300, 7420];

/** Litres per day, oldest → today; today's slot is the live total. Log values. */
export const waterWeek: (number | null)[] = [1.8, 2.2, 1.4, 2.4, 1.5, 1.2, null];

/** The day's water, shared by Home's card and the log behind it, so a glass
 *  added on Home is the same glass the log lists.
 *  Cup 250 ml is an app choice (S3 asks for a glass and a bottle, no sizes);
 *  the 2,400 ml target makes 9.6 glasses, so the rack draws 10 and the last is partial. */
export type WaterEntry = { time: string; amount: number; kind: string };

export const waterLog: WaterEntry[] = [
  { time: '07:40', amount: 250, kind: 'كوب' },
  { time: '09:15', amount: 250, kind: 'كوب' },
  { time: '11:50', amount: 750, kind: 'زجاجة' },
  { time: '13:20', amount: 250, kind: 'كوب' },
];

export const waterTotalMl = () => waterLog.reduce((sum, e) => sum + e.amount, 0);

export const waterCupMl = 250;
export const waterBottleMl = 750;

/** Body weight, kg. now/start/goal are S2 p3; the seven-day series is a log. */
export const weight = {
  now: profile.weightKg,
  start: profile.startWeightKg,
  goal: profile.goalWeightKg,
  week: [63.6, 63.8, 63.9, 64.1, 64.2, 64.4, 64.5], // sample series ending at now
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
  session: number; // 1..4, the training sessions in order
  programDay: number; // 1, 2, 4, 5 — the document's day numbers
  name: string;
  setsTotal: number;
  exercises: PlanExercise[];
};

export const plan = {
  name: 'علوي / سفلي',
  level: 'متوسّط',
  daysPerWeek: 4,
  weeks: 10, // S1 §4: commit to one programme for 8–12 weeks; deload every 4–6 (S1 §5)
  deloadEveryWeeks: 5,
  source: 'S1 §4 — «نموذج تطبيقي لبرنامج علوي / سفلي (4 أيام أسبوعياً) مصمّم للإكتومورف»',
};

export const planDays: PlanDay[] = [
  {
    session: 1,
    programDay: 1,
    name: 'علوي (أ)',
    setsTotal: 18,
    exercises: [
      { name: 'ضغط صدر مائل (بار أو دمبل)', muscle: 'الصدر', sets: 3, reps: '6–10', rir: '2', restS: 150, weight: null, mediaId: '0047', gif: '0047-3TZduzM.gif', thumb: '0047-3TZduzM.jpg', equipment: 'barbell', target: 'pectorals' },
      { name: 'تجديف مدعوم بالصدر + Straps', muscle: 'الظهر', sets: 3, reps: '8–12', rir: '1–2', restS: 120, weight: null, mediaId: '0327', gif: '0327-7vG5o25.gif', thumb: '0327-7vG5o25.jpg', equipment: 'dumbbell', target: 'upper back' },
      { name: 'ضغط صدر مسطح (آلة أو دمبل)', muscle: 'الصدر', sets: 3, reps: '8–12', rir: '1–2', restS: 120, weight: null, mediaId: '0577', gif: '0577-T0yTjgW.gif', thumb: '0577-T0yTjgW.jpg', equipment: 'leverage machine', target: 'pectorals' },
      { name: 'سحب علوي (Lat Pulldown، قبضة متوسطة)', muscle: 'الظهر', sets: 3, reps: '8–12', rir: '1–2', restS: 120, weight: null, mediaId: '0150', gif: '0150-eYnzaCm.gif', thumb: '0150-eYnzaCm.jpg', equipment: 'cable', target: 'lats' },
      { name: 'رفرفة جانبية بالكابل', muscle: 'الكتف', sets: 3, reps: '12–15', rir: '0–1', restS: 90, weight: null, mediaId: '0178', gif: '0178-goJ6ezq.gif', thumb: '0178-goJ6ezq.jpg', equipment: 'cable', target: 'delts' },
      { name: 'مد ترايسبس فوق الرأس بالكابل', muscle: 'الذراع', sets: 3, reps: '10–15', rir: '0–1', restS: 90, weight: null, mediaId: '0194', gif: '0194-2IxROQ1.gif', thumb: '0194-2IxROQ1.jpg', equipment: 'cable', target: 'triceps' },
    ],
  },
  {
    session: 2,
    programDay: 2,
    name: 'سفلي (أ)',
    setsTotal: 19,
    exercises: [
      { name: 'سكوات بكعب مرفوع (Low-Bar أو Hack Squat)', muscle: 'الفخذ الأمامي', sets: 3, reps: '6–10', rir: '2', restS: 180, weight: null, mediaId: '0743', gif: '0743-Qa55kX1.gif', thumb: '0743-Qa55kX1.jpg', equipment: 'sled machine', target: 'glutes' },
      { name: 'رفعة ميتة رومانية (RDL + Straps)', muscle: 'الخلفيات', sets: 3, reps: '8–10', rir: '2', restS: 150, weight: null, mediaId: '0085', gif: '0085-wQ2c4XD.gif', thumb: '0085-wQ2c4XD.jpg', equipment: 'barbell', target: 'glutes' },
      { name: 'جهاز دفع الأرجل (Leg Press)', muscle: 'الفخذ الأمامي', sets: 3, reps: '10–12', rir: '1–2', restS: 120, weight: null, mediaId: '0739', gif: '0739-10Z2DXU.gif', thumb: '0739-10Z2DXU.jpg', equipment: 'sled machine', target: 'glutes' },
      { name: 'ثني الأرجل جالساً (Seated Leg Curl)', muscle: 'الخلفيات', sets: 3, reps: '10–15', rir: '0–1', restS: 90, weight: null, mediaId: '0599', gif: '0599-Zg3XY7P.gif', thumb: '0599-Zg3XY7P.jpg', equipment: 'leverage machine', target: 'hamstrings' },
      { name: 'رفع سمانة واقفاً (توقف عميق بالأسفل)', muscle: 'السمانة', sets: 4, reps: '10–15', rir: '0–1', restS: 90, weight: null, mediaId: '1372', gif: '1372-8ozhUIZ.gif', thumb: '1372-8ozhUIZ.jpg', equipment: 'barbell', target: 'calves' },
      { name: 'طحن بطن بالكابل (Cable Crunch)', muscle: 'البطن', sets: 3, reps: '10–15', rir: '1', restS: 90, weight: null, mediaId: '0175', gif: '0175-WW95auq.gif', thumb: '0175-WW95auq.jpg', equipment: 'cable', target: 'abs' },
    ],
  },
  {
    session: 3,
    programDay: 4,
    name: 'علوي (ب)',
    setsTotal: 18,
    exercises: [
      { name: 'ضغط كتف بالآلة أو OHP من Front Rack', muscle: 'الكتف', sets: 3, reps: '6–10', rir: '2', restS: 150, weight: null, mediaId: '0603', gif: '0603-67n3r98.gif', thumb: '0603-67n3r98.jpg', equipment: 'leverage machine', target: 'delts' },
      { name: 'عقلة أو سحب علوي واسع', muscle: 'الظهر', sets: 3, reps: '8–12', rir: '1–2', restS: 120, weight: null, mediaId: '0652', gif: '0652-lBDjFxJ.gif', thumb: '0652-lBDjFxJ.jpg', equipment: 'body weight', target: 'lats' },
      { name: 'تفتيح صدر بالكابل (Cable Fly)', muscle: 'الصدر', sets: 3, reps: '10–15', rir: '0–1', restS: 90, weight: null, mediaId: '0227', gif: '0227-Pr9Rhf4.gif', thumb: '0227-Pr9Rhf4.jpg', equipment: 'cable', target: 'pectorals' },
      { name: 'تجديف أرضي بالكابل (Seated Cable Row)', muscle: 'الظهر', sets: 3, reps: '8–12', rir: '1–2', restS: 120, weight: null, mediaId: '0180', gif: '0180-hvV79Si.gif', thumb: '0180-hvV79Si.jpg', equipment: 'cable', target: 'upper back' },
      { name: 'رفرفة خلفية (Reverse Fly / Face Pull)', muscle: 'الكتف', sets: 3, reps: '12–15', rir: '0–1', restS: 90, weight: null, mediaId: '0602', gif: '0602-myfUsKf.gif', thumb: '0602-myfUsKf.jpg', equipment: 'leverage machine', target: 'delts' },
      { name: 'بايسبس مائل بالدمبل (Incline DB Curl)', muscle: 'الذراع', sets: 3, reps: '10–15', rir: '0–1', restS: 90, weight: null, mediaId: '0318', gif: '0318-ae9UoXQ.gif', thumb: '0318-ae9UoXQ.jpg', equipment: 'dumbbell', target: 'biceps' },
    ],
  },
  {
    session: 4,
    programDay: 5,
    name: 'سفلي (ب)',
    setsTotal: 19,
    exercises: [
      { name: 'Trap Bar Deadlift أو Sumo (أو سحب من بلوكات)', muscle: 'الخلفيات', sets: 3, reps: '6–8', rir: '2', restS: 180, weight: null, mediaId: '0811', gif: '0811-jQGwmxN.gif', thumb: '0811-jQGwmxN.jpg', equipment: 'trap bar', target: 'glutes' },
      { name: 'سكوات بلغاري (Bulgarian Split Squat)', muscle: 'الفخذ الأمامي', sets: 3, reps: '8–12', rir: '1–2', restS: 120, weight: null, mediaId: '0410', gif: '0410-qx4fgX7.gif', thumb: '0410-qx4fgX7.jpg', equipment: 'dumbbell', target: 'quads' },
      { name: 'مد الأرجل (Leg Extension)', muscle: 'الفخذ الأمامي', sets: 3, reps: '10–15', rir: '0–1', restS: 90, weight: null, mediaId: '0585', gif: '0585-my33uHU.gif', thumb: '0585-my33uHU.jpg', equipment: 'leverage machine', target: 'quads' },
      { name: 'ثني الأرجل نائماً (Lying Leg Curl)', muscle: 'الخلفيات', sets: 3, reps: '10–12', rir: '0–1', restS: 90, weight: null, mediaId: '0586', gif: '0586-17lJ1kr.gif', thumb: '0586-17lJ1kr.jpg', equipment: 'leverage machine', target: 'hamstrings' },
      { name: 'رفع سمانة واقفاً على آلة Smith أو Leg Press بركبة مفرودة', muscle: 'السمانة', sets: 4, reps: '10–15', rir: '0–1', restS: 90, weight: null, mediaId: '0773', gif: '0773-6MaEjVA.gif', thumb: '0773-6MaEjVA.jpg', equipment: 'smith machine', target: 'calves' },
      { name: 'رفع الركبتين معلقاً (Hanging Leg Raises)', muscle: 'البطن', sets: 3, reps: '10–15', rir: '1', restS: 90, weight: null, mediaId: '0472', gif: '0472-I3tsCnC.gif', thumb: '0472-I3tsCnC.jpg', equipment: 'body weight', target: 'abs' },
    ],
  },
];

/** Which session is today is the user's schedule, not a sourced rule.
 *  The demo starts on session 1. */
export const todaySession = planDays[0];

/** Sets per muscle per week in this plan (S1 §4, the paragraph above the table). */
export const weeklyVolumeSets = {
  chest: 9,
  back: 12,
  quads: 12,
  hamstrings: 9,
  calves: 8,
  abs: 6,
  bicepsDirect: 3,
  bicepsPartial: 6,
  tricepsDirect: 3,
  tricepsPartial: 4.5,
};

/** S1 §2 — the rules behind the numbers above. */
export const trainingRules = {
  volumePerMuscleWeek: [10, 20] as [number, number],
  repsCompounds: '6–10',
  repsIsolation: '8–12 أو 8–15',
  rirCompounds: '1–3',
  rirMachines: '0–2',
  rest: '90–120 ثانية للعزل والأجهزة، 2–3 دقائق للمركّب (حتى 5 للمركّب الثقيل)',
  sessionMinutes: '45–60',
  frequency: 'مرتان أسبوعياً للعضلة',
  cardio: '2–3 جلسات مشي/دراجة خفيفة، مفصولة ≥3 ساعات عن الأثقال',
  sleepHours: '7–9',
};

/** S2 p2 + S1 §5 — how a set turns into the next weight. */
export const progression = {
  method: 'التدرج المزدوج',
  weekOne: 'أسبوع معايرة عند 3 RIR بأوزان أخف',
  stepPercent: [2, 10] as [number, number],
  stallSessions: 3,
  stallAction: 'خفض الوزن 10%',
  regressSessions: 2,
  deloadAction: 'أسبوع تخفيف بنصف إلى 60% من المجموعات عند 4 RIR',
};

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
  proteinMin: 0, // the source gives no protein figure for the shake
  proteinMax: 0,
};

/** S1 §6 + S3: what to do when the scale stops or moves too fast. */
export const nutritionAdjustments = [
  { when: 'متوسط الوزن ثابت أسبوعين', action: 'زوّد 200–300 سعرة' },
  { when: 'الزيادة أعلى من 0.5% أسبوعياً باستمرار', action: 'احذف 200 سعرة من الدهون المضافة والبروتين ثابت' },
];

/* ────────────────────────────────────────────────────────────────────────────
 * Coaching copy. S3 asks for a weekly review and rule-based messages; these are
 * the rules from S1/S2 written as the line the user reads.
 * ──────────────────────────────────────────────────────────────────────────── */

export const coachingMessages = [
  { id: 'surplus-up', when: 'متوسط الوزن ثابت أسبوعين', copy: 'الوزن واقف من أسبوعين — زوّد 200–300 سعرة في اليوم' },
  { id: 'surplus-down', when: 'الزيادة أعلى من 0.5% أسبوعياً باستمرار', copy: 'الزيادة أسرع من 0.5% في الأسبوع — قلل 200 سعرة من الدهون وسيب البروتين زي ما هو' },
  { id: 'protein', when: 'البروتين أقل من 1.6 جم/كجم', copy: 'البروتين تحت الحد — 1.6–2.2 جم/كجم في اليوم، موزعة على 3–6 وجبات' },
  { id: 'sleep', when: 'النوم أقل من 7 ساعات', copy: 'النوم 7–9 ساعات — ليلة واحدة من قلة النوم بتقلل بناء البروتين 18%' },
  { id: 'calibrate', when: 'أول أسبوع', copy: 'أسبوع معايرة: أوزان أخف و3 RIR عشان تظبط المسار' },
  { id: 'stall', when: 'تمرين واقف 3 جلسات', copy: 'التمرين ده واقف 3 جلسات — خفف الوزن 10% وابني تاني' },
];

/* ────────────────────────────────────────────────────────────────────────────
 * Exercise media — github.com/hasaneyldrm/exercises-dataset
 * 180×180, one GIF and one thumbnail per exercise. The Arabic names stay S1's.
 * Attribution string is required by the dataset's terms.
 * ──────────────────────────────────────────────────────────────────────────── */

export const exerciseMedia = {
  dir: 'assets/exercises',
  gifDir: 'assets/exercises/gifs',
  thumbDir: 'assets/exercises/thumbs',
  attribution: '© Gym visual — https://gymvisual.com/',
  source: 'github.com/hasaneyldrm/exercises-dataset',
};

/* ────────────────────────────────────────────────────────────────────────────
 * Where every value above comes from. `sourced` = read in a document;
 * `derived` = computed from a documented rule; `sample` = not covered.
 * ──────────────────────────────────────────────────────────────────────────── */

export type Provenance = { status: 'sourced' | 'derived' | 'sample'; source?: string; where?: string };

export const provenance: Record<string, Provenance> = {
  'profile.age': { status: 'sourced', source: 'S2', where: 'ص3 — «مثال محسوب (بيانات الشاشات)»' },
  'profile.heightCm': { status: 'sourced', source: 'S2', where: 'ص3' },
  'profile.weightKg': { status: 'sourced', source: 'S2', where: 'ص3' },
  'profile.goalWeightKg': { status: 'sourced', source: 'S2', where: 'ص3' },
  'profile.startWeightKg': { status: 'derived', source: 'S2', where: 'ص3 — محسوب من نسبة الوصول 24%' },
  'targets.kcal': { status: 'sourced', source: 'S2', where: 'ص3' },
  'targets.proteinG': { status: 'sourced', source: 'S2', where: 'ص2–3' },
  'targets.fatG': { status: 'sourced', source: 'S2', where: 'ص2–3' },
  'targets.carbsG': { status: 'sourced', source: 'S2', where: 'ص2–3' },
  'targets.waterMl': { status: 'sourced', source: 'S2', where: 'ص2–3' },
  'targets.bmi': { status: 'sourced', source: 'S2', where: 'ص3' },
  'targets.progressPct': { status: 'sourced', source: 'S2', where: 'ص3' },
  'activity.calories.eaten': { status: 'sample', where: 'سجل المستخدم — مفيش داتا في المصادر' },
  'activity.water.ml': { status: 'sample', where: 'سجل المستخدم' },
  'activity.steps.count': { status: 'sample', where: 'Health Connect' },
  'activity.steps.target': { status: 'sample', where: 'مفيش هدف خطوات في أي مصدر — محتاج قرار' },
  'stepsWeek': { status: 'sample', where: 'Health Connect' },
  'waterWeek': { status: 'sample', where: 'سجل المستخدم' },
  'waterLog': { status: 'sample', where: 'سجل المستخدم' },
  'weight.week': { status: 'sample', where: 'سجل المستخدم' },
  'plan': { status: 'sourced', source: 'S1', where: '§4 — «نموذج تطبيقي لبرنامج علوي / سفلي»' },
  'planDays': { status: 'sourced', source: 'S1', where: '§4 — جدول البرنامج، أيام 1 و2 و4 و5' },
  'planDays.exercises.weight': { status: 'sample', where: 'المصدر مابيديش وزن مطلق — أسبوع معايرة عند 3 RIR' },
  'weeklyVolumeSets': { status: 'sourced', source: 'S1', where: '§4 — الفقرة قبل جدول البرنامج' },
  'meals': { status: 'sourced', source: 'S1', where: '§6 — «نموذج يوم غذائي كامل» (70 كجم)' },
  'homeShake': { status: 'sourced', source: 'S1', where: '§7 — مدى 700–1,300 سعرة' },
  'coachingMessages': { status: 'sourced', source: 'S1 §6 · S2 ص2 · S3', where: 'قواعد التوجيه' },
  'volumeWeeks': { status: 'sample', where: 'مفيش سجل أسابيع — محتاج set_logs' },
};
