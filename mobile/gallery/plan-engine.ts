/**
 * The plan engine — a line-for-line port of the Python reference generator.
 *
 * Why a port and not a call: the app is offline-first and has no server, so the
 * rules have to run on the phone. The Python file stays the reference; this file
 * is checked against it on 300 input combinations (3 experience x 5 day counts x
 * 4 equipment tiers x 5 session lengths) cell by cell, and any difference is a
 * bug here, not a rounding detail.
 *
 * What is faithfully reproduced, because the reference depends on it:
 *   - round() is round-half-to-even (Python's), not Math.round;
 *   - dicts are Maps, so iteration order is insertion order and diagnostics come
 *     out in the same sequence;
 *   - numbers inside Arabic diagnostics print the way Python's f-strings print
 *     them ("47.0", not "47"), because those strings reach the user;
 *   - no randomness anywhere: same input, same plan.
 *
 * The data is injected rather than imported so this file is testable outside the
 * bundler: makeEngine(rules, pool).
 */

export type Experience = 'novice' | 'intermediate' | 'advanced';
export type Tier = 'full_gym' | 'rack_barbell_dumbbells' | 'dumbbells_only' | 'bands_bodyweight';
export type Goal = 'hypertrophy' | 'hypertrophy_strength' | 'recomp' | 'fat_loss' | 'general_health';
export type ActivityLevel = 'sedentary' | 'light' | 'moderate' | 'very_active' | 'extra_active';

export type Profile = {
  sex?: 'male' | 'female' | null;
  age?: number | null;
  height_cm?: number | null;
  weight_kg?: number | null;
  experience?: Experience | null;
  days_per_week?: number | null;
  equipment?: Tier | null;
  goal?: Goal | null;
  activity_level?: ActivityLevel | string;
  session_minutes?: number;
  injuries?: string[] | null;
  pregnancy_status?: string | null;
  [key: string]: unknown;
};

export type Exercise = {
  pattern: string;
  name: string;
  illustrated: boolean;
  sets: number;
  reps: string;
  rir: number;
  rest_sec: number;
  mode: 'reps' | 'time';
};

export type PlanDay = { day: string; exercises: Exercise[]; est_minutes: number; template: string[] };

export type Plan = {
  profile: Profile;
  status: 'ok';
  split: string;
  days: PlanDay[];
  progression: Record<string, unknown>;
  deload: Record<string, unknown>;
  guidance: string[];
  weekly_sets: Record<string, number>;
  targets: Record<string, number>;
  mev: Record<string, number>;
  mrv: Record<string, number>;
  floor: Record<string, number>;
  gaps: Record<string, number>;
  warning_basis: string;
  warnable: Record<string, number>;
  volume_budget: { achievable: number; evidence_target_total: number; scale: number };
  library_gaps: string[];
  not_covered: string[];
  /* Names kept out of the plan because of a declared injury; empty when the data has
     no recorded conflict for it. */
  excluded_exercises: string[];
  warnings: string[];
  diagnostics: string[];
  nutrition: Record<string, number | boolean>;
  parameters: Record<string, unknown>;
};

export type Result =
  | Plan
  | { profile: Profile; status: 'no_plan' | 'needs_input'; message: string; referral?: boolean; warnings: string[]; diagnostics: string[] }
  | { profile: Profile; status: 'internal_error'; invariant_errors: string[]; warnings: string[]; diagnostics: string[] };

export const TIERS: Tier[] = ['full_gym', 'rack_barbell_dumbbells', 'dumbbells_only', 'bands_bodyweight'];

const EQ_CLASS: [string, string[]][] = [
  ['band', ['band', 'doorway', 'suspension']],
  ['barbell', ['barbell', 'trap bar', 'ez bar', 'ez-bar']],
  ['machine', ['machine', 'cable', 'smith', 'pulldown', 'pec deck', 'leg press', 'hack', 'sled', 'hyper']],
  ['dumbbell', ['dumbbell', 'kettlebell']],
];
const EQ_ALLOWED: Record<Tier, string[]> = {
  full_gym: ['barbell', 'dumbbell', 'machine', 'band', 'bodyweight'],
  rack_barbell_dumbbells: ['barbell', 'dumbbell', 'bodyweight'],
  dumbbells_only: ['dumbbell', 'bodyweight'],
  bands_bodyweight: ['band', 'bodyweight'],
};

const HOLD_KEYS = ['hold', 'plank', 'dead hang', 'wall sit'];

export const REQUIRED_PATTERNS = ['squat', 'hinge', 'horizontal_push', 'horizontal_pull', 'vertical_push', 'vertical_pull',
  'lunge_single_leg', 'core', 'shoulder_abduction', 'elbow_flexion', 'elbow_extension', 'plantarflexion', 'knee_flexion', 'knee_extension'];
const SECONDARY_PATTERNS = ['carry'];
const ISO_PATTERNS = ['shoulder_abduction', 'elbow_flexion', 'elbow_extension', 'plantarflexion', 'knee_flexion', 'knee_extension', 'core'];

const PAT_AR: Record<string, string> = {
  squat: 'السكوات', hinge: 'الرفعة/الحوض', horizontal_push: 'الدفع الأفقي', horizontal_pull: 'السحب الأفقي',
  vertical_push: 'الدفع الرأسي', vertical_pull: 'السحب الرأسي', lunge_single_leg: 'الرجل الواحدة',
  core: 'الكور', shoulder_abduction: 'الرفرفة الجانبية', elbow_flexion: 'البايسبس', elbow_extension: 'الترايسبس',
  plantarflexion: 'السمانة', knee_flexion: 'ثني الركبة', knee_extension: 'مد الركبة', carry: 'الحمل',
  rear_delt: 'الكتف الخلفي',
};
const INJURY_AR: Record<string, string> = {
  low_back: 'أسفل الظهر', knee_patellofemoral: 'الركبة', shoulder_subacromial: 'الكتف',
  elbow_tendinopathy: 'المرفق', wrist: 'الرسغ', hip: 'الورك', ankle: 'الكاحل',
};

/**
 * Which exercises a declared injury keeps out of the plan.
 *
 * Every list is empty, and that is the honest state of the data, not an oversight.
 * The reference dataset's injury layer (`rules.injury_filters`) is written as prose
 * conditions — "deep barbell bench to the chest", "deep loaded knee flexion if pain
 * >4/10", "in the acute phase" — and the exercise pool carries no injury field at
 * all (name, pattern, level, equipment, category, unilateral, primary only). Matching
 * prose to exercise names is the name-matching the dataset's own `safety_gates`
 * rationale warns is unsafe, so nothing is excluded from data alone.
 *
 * An empty list means "no recorded conflict", and the exercise stays in the plan.
 * Filling a list is a reviewed, per-injury decision: put the exercise names here
 * exactly as they appear in plan-pool.json, and the selection below stops offering
 * them for that injury.
 */
const INJURY_EXCLUSIONS: Record<string, string[]> = {
  low_back: [],
  knee_patellofemoral: [],
  shoulder_subacromial: [],
  elbow_tendinopathy: [],
  wrist: [],
  hip: [],
  ankle: [],
};
const USER_PAT_AR: Record<string, string> = {
  squat: 'السكوات', hinge: 'الرفعة', horizontal_push: 'دفع الصدر', horizontal_pull: 'سحب الظهر',
  vertical_push: 'ضغط الكتف', vertical_pull: 'السحب الرأسي', lunge_single_leg: 'رجل واحدة', core: 'البطن',
  shoulder_abduction: 'الكتف الجانبي', elbow_flexion: 'البايسبس', elbow_extension: 'الترايسبس',
  plantarflexion: 'السمانة', knee_flexion: 'خلفية الفخذ', knee_extension: 'مقدمة الفخذ', carry: 'الحمل',
  rear_delt: 'الكتف الخلفي',
};
const MUSCLE_AR: Record<string, string> = {
  quads: 'الفخذ الأمامي', hamstrings: 'الخلفيات', glutes: 'المؤخرة', chest: 'الصدر', mid_back: 'الظهر',
  lats: 'اللاتس', front_delts: 'الكتف الأمامي', side_delts: 'الكتف الجانبي', rear_delts: 'الكتف الخلفي',
  biceps: 'البايسبس', triceps: 'الترايسبس', calves: 'السمانة', abs: 'البطن', traps: 'الترابيس',
};
const DAYS_AR: Record<number, string> = { 2: 'يومين', 3: 'تلات أيام', 4: 'أربع أيام', 5: 'خمس أيام', 6: 'ست أيام' };

const GUIDANCE: Record<string, string[]> = {
  bands_bodyweight: [
    'الباند بيحمّل أكتر في آخر المدى، وده عكس اللي الأدلة بتحبه — فخلّي الوزن الأساسي جسمك، والباند إضافة مش أساس.',
    'اختار حركات فردية (رجل واحدة، دراع واحدة) عشان تحمّل أكتر بوزن أقل.',
    'التقدم عندك بالتكرارات والجودة مش بالوزن — لو بقيت سهلة، زوّد تكرار أو صعّب الزاوية.',
  ],
  dumbbells_only: [
    'خلّي الأساس حركات فردية: البلغاري سبليت سكوات هو تمرين الرجل الأساسي.',
    'سوبرسِت جوه نفس العضلة (لانجز بعدها جوبلت سكوات) عشان تبدأ التاني وانت متعب.',
    'لو الدمبل بقى خفيف، زوّد التكرارات (١٢–٢٠) أو غيّر الزاوية، مش لازم وزن أكبر.',
  ],
};

/** Canonical picks per pattern, in the order the reference ranks them. */
const CANON: Record<string, string[]> = {
  squat: ['Hack Squat', 'Barbell Back Squat', 'Goblet Squat', 'Bodyweight Squat'],
  hinge: ['Trap Bar Deadlift', 'Deadlift', 'Dumbbell Romanian Deadlift', 'Glute Bridge'],
  horizontal_push: ['Machine Chest Press', 'Barbell Bench Press', 'Dumbbell Chest Press', 'Push-Up'],
  horizontal_pull: ['Seated Cable Row', 'Bent-Over Row', 'Chest-Supported Dumbbell Row', 'Table Inverted Row'],
  vertical_push: ['Machine Shoulder Press', 'Overhead Press', 'Dumbbell Shoulder Press', 'Pike Push-Up'],
  vertical_pull: ['Lat Pulldown', 'Pull-Up', 'Band Lat Pulldown', 'Band Lat Pulldown'],
  lunge_single_leg: ['Bulgarian Split Squat', 'Barbell Reverse Lunge', 'Dumbbell Lunge', 'Reverse Lunge'],
  core: ['Cable Crunch', 'Hanging Leg Raise', 'Cable Woodchopper', 'Band Pallof Press', 'Hollow Body Hold'],
  shoulder_abduction: ['Cable Lateral Raise', 'Lateral Raise', 'Lateral Raise', 'Band Lateral Raise'],
  elbow_flexion: ['Cable Curl', 'Barbell Curl', 'Incline Dumbbell Curl', 'Band Bicep Curl'],
  elbow_extension: ['Cable Overhead Triceps Extension', 'Tricep Pushdown', 'Machine Triceps Extension', 'Dumbbell Skull Crusher', 'Overhead Triceps Extension', 'Band Tricep Pushdown'],
  plantarflexion: ['Leg Press Calf Raise', 'Seated Calf Raise Machine', 'Dumbbell Standing Calf Raise', 'Band Calf Raise'],
  knee_flexion: ['Seated Leg Curl', 'Leg Curl', 'Standing Leg Curl Machine', 'Nordic Hamstring Curl', 'Band Lying Leg Curl'],
  knee_extension: ['Leg Extension', 'Band Leg Extension', 'Band Leg Extension', 'Band Leg Extension'],
  carry: ["Farmer's Walk", "Farmer's Walk", "Farmer's Walk", "Farmer's Walk"],
};

/** Three calf exercises the 415 does not have; always illustrated=false. */
const POOL_EXTENSION = [
  { name: 'Dumbbell Standing Calf Raise', pattern: 'plantarflexion', min_tier: 'dumbbells_only', level: 'beginner', category: 'isolation', equipment: 'Dumbbells', illustrated: false },
  { name: 'Single-Leg Bodyweight Calf Raise', pattern: 'plantarflexion', min_tier: 'bands_bodyweight', level: 'beginner', category: 'isolation', equipment: 'Bodyweight', illustrated: false },
  { name: 'Band Calf Raise', pattern: 'plantarflexion', min_tier: 'bands_bodyweight', level: 'beginner', category: 'isolation', equipment: 'Resistance band', illustrated: false },
];

/** round() the way Python does it: half to even, on the value as stored. */
function rhe(y: number): number {
  const f = Math.floor(y);
  const d = y - f;
  if (d > 0.5) return f + 1;
  if (d < 0.5) return f;
  return f % 2 === 0 ? f : f + 1;
}
export function pyRound(x: number, nd = 0): number {
  if (!Number.isFinite(x)) return x;
  const s = Math.pow(10, nd);
  return rhe(x * s) / s;
}
/** Python's str() of a float, for numbers that reach Arabic text. */
function fnum(x: number): string {
  return Number.isInteger(x) ? x.toFixed(1) : String(x);
}
/** f"{x:.0%}" */
function fpct(x: number): string {
  return String(rhe(x * 100)) + '%';
}
/** f"{x:.2f}" */
function f2(x: number): string {
  return pyRound(x, 2).toFixed(2);
}

const dm0 = (a: string[]): string => a[0];

function cmpNum(a: number, b: number): number {
  return a < b ? -1 : a > b ? 1 : 0;
}
function cmpTuple(a: (number | string)[], b: (number | string)[]): number {
  for (let i = 0; i < a.length; i += 1) {
    const x = a[i];
    const y = b[i];
    if (typeof x === 'number' && typeof y === 'number') {
      const c = cmpNum(x, y);
      if (c !== 0) return c;
    } else {
      const xs = String(x);
      const ys = String(y);
      if (xs < ys) return -1;
      if (xs > ys) return 1;
    }
  }
  return 0;
}

class NeedsInput extends Error {}
class NoPlan extends Error {}

export function makeEngine(rulesInput: any, poolRaw: any) {
  const R: any = rulesInput;
  const LM: Record<string, any> = R.volume_landmarks_by_muscle.muscles;
  const WARM: number = R.session_capacity.warm_up_minutes;
  const WORK_MIN: number = R.session_capacity.work_seconds_per_set / 60;
  const TRANS: number = R.session_capacity.transition_minutes;
  const REGION: Record<string, string> = R.pattern_region.map;

  const PARAMS: Record<string, any> = {};
  for (const k of Object.keys(R.generation_parameters)) PARAMS[k] = R.generation_parameters[k].default;

  function eqClass(e: any): string {
    const name = String(e.equipment || '').toLowerCase();
    for (const [cls, keys] of EQ_CLASS) {
      if (keys.some((k) => name.includes(k))) return cls;
    }
    return 'bodyweight';
  }

  function isHold(name: string): boolean {
    const n = name.toLowerCase();
    return HOLD_KEYS.some((k) => n.includes(k));
  }

  function holdReps(experience: Experience): string {
    return experience === 'novice' ? '20-40s' : '30-45s';
  }

  function dayRegions(patterns: string[]): Set<string> {
    return new Set(patterns.map((p) => REGION[p] ?? 'any'));
  }

  function ageBand(age: number): string {
    if (age <= 17) return '16_17';
    if (age <= 29) return '18_29';
    if (age <= 44) return '30_44';
    if (age <= 59) return '45_59';
    return '60+';
  }

  const POOL: any[] = (() => {
    const rows: any[] = [];
    for (const pat of Object.keys(poolRaw)) {
      const tiers = poolRaw[pat];
      for (const tier of Object.keys(tiers)) {
        for (const e of tiers[tier]) {
          rows.push({
            name: e.name, pattern: pat, min_tier: tier, level: e.level ?? 'beginner',
            category: e.category ?? 'compound', equipment: e.equipment ?? '', illustrated: true,
          });
        }
      }
    }
    if (PARAMS.assume_calf_added) rows.push(...POOL_EXTENSION);
    return rows;
  })();
  const POOL_NAMES = new Set(POOL.map((e) => e.name));

  const FIELD_AR: Record<string, string> = {
    sex: 'النوع (رجل/أنثى)', age: 'السن', height_cm: 'الطول', weight_kg: 'الوزن',
    experience: 'خبرتك في التمرين', days_per_week: 'عدد أيام التمرين', equipment: 'الأدوات المتاحة', goal: 'هدفك',
  };

  function validate(profile: Profile): void {
    for (const k of ['sex', 'age', 'height_cm', 'weight_kg', 'experience', 'days_per_week', 'equipment', 'goal']) {
      const v = (profile as any)[k];
      if (v === undefined || v === null || v === '') {
        throw new NeedsInput(`محتاجين نعرف ${FIELD_AR[k]} قبل ما نبني الخطة.`);
      }
    }
    if (profile.sex !== 'male' && profile.sex !== 'female') {
      throw new NeedsInput('محتاجين نعرف النوع: رجل ولا أنثى؟ من غيرها مينفعش نحسب سعراتك.');
    }
    if (!Number.isInteger(profile.age) || (profile.age as number) < 10 || (profile.age as number) > 90) {
      throw new NeedsInput('محتاجين نعرف سنك بالأرقام.');
    }
    if ((profile.age as number) < R.safety_gates.age_refusal_below) {
      throw new NoPlan('السن أقل من ١٤. مش هنبني خطة أوتوماتيك للسن ده — التدريب بالأثقال في السن ده لازم يكون '
        + 'بإشراف حد متخصص. كلم مدرب مؤهل أو دكتور، وبعدها نقدر نساعد.');
    }
    if (!['novice', 'intermediate', 'advanced'].includes(String(profile.experience))) {
      throw new NeedsInput('محتاجين نعرف خبرتك: مبتدئ، متوسط، ولا متقدم؟');
    }
    if (!TIERS.includes(profile.equipment as Tier)) {
      throw new NeedsInput('محتاجين نعرف الأدوات اللي عندك: جيم كامل، بار ودمبل، دمبل بس، ولا وزن الجسم ومقاومة؟');
    }
    if (!Number.isInteger(profile.days_per_week) || (profile.days_per_week as number) < 2 || (profile.days_per_week as number) > 6) {
      throw new NeedsInput('عدد أيام التمرين لازم يكون من ٢ لـ٦ في الأسبوع.');
    }
    if (!['hypertrophy', 'hypertrophy_strength', 'recomp', 'fat_loss', 'general_health'].includes(String(profile.goal))) {
      throw new NeedsInput('محتاجين نعرف هدفك: تضخيم، قوة، تنشيف، ولا صحة عامة؟');
    }
    if (profile.injuries === undefined || profile.injuries === null) {
      throw new NeedsInput('محتاجين نعرف لو عندك أي إصابة قبل ما نبني الخطة.');
    }
    for (const f of R.safety_gates.screening.fields) {
      if ((profile as any)[f]) {
        throw new NoPlan('في حالة صحية محتاجة إشراف طبي (قلب أو ضغط أو سكر). مش هنبني خطة أوتوماتيك — '
          + 'كلم دكتورك الأول، ولو وافق على نوع التدريب وشدته نقدر نساعد.');
      }
    }
    if ((profile.age as number) < R.safety_gates.min_age_for_generated_plan) {
      throw new NoPlan('السن أقل من ١٨. مش هنبني خطة أوتوماتيك للسن ده — التدريب بالأثقال في السن ده لازم يكون بإشراف حد متخصص '
        + 'يشوف وضعك وجسمك. كلم مدرب مؤهل أو دكتور، وبعدها نقدر نساعد.');
    }
    const preg = String(profile.pregnancy_status ?? '').trim().toLowerCase();
    if (['pregnant', 'postpartum', 'حامل', 'نفاس'].includes(preg)) {
      throw new NoPlan('في حمل أو نفاس. مش هنبني خطة أوتوماتيك قبل ما الدكتور يوافق على نوع التدريب وشدته.');
    }
  }

  /* Set at the start of every build from the declared injuries; empty when nothing is
     excluded, which is the case while INJURY_EXCLUSIONS has no names in it. */
  let excludedNames: Set<string> = new Set();

  function candidates(pattern: string, tier: Tier, experience: Experience): { cands: any[]; relaxed: boolean } {
    const allowEq = EQ_ALLOWED[tier];
    const pool = POOL.filter((e) => e.pattern === pattern && allowEq.includes(eqClass(e)) && !excludedNames.has(e.name));
    const allow = experience === 'novice' ? ['beginner']
      : experience === 'intermediate' ? ['beginner', 'intermediate']
        : ['beginner', 'intermediate', 'advanced'];
    let strict = pool.filter((e) => allow.includes(e.level));
    let relaxed = false;
    if (!strict.length && pool.length) { strict = pool; relaxed = true; }
    const can = CANON[pattern] ?? [];
    const lvlOf: Record<string, number> = { beginner: 0, intermediate: 1, advanced: 2 };
    const score = (e: any): (number | string)[] => {
      const c = can.indexOf(e.name) >= 0 ? can.indexOf(e.name) : 99;
      const lvl = lvlOf[e.level] ?? 3;
      return [c, lvl, e.category === 'compound' ? 0 : 1, e.name];
    };
    const sorted = [...strict].sort((a, b) => cmpTuple(score(a), score(b)));
    return { cands: sorted, relaxed };
  }

  function setsFor(pattern: string, experience: Experience, isFirst: boolean): number {
    if (experience === 'novice') return isFirst ? 3 : 2;
    if (ISO_PATTERNS.includes(pattern) || pattern === 'carry') return 3;
    return isFirst ? 4 : 3;
  }

  function prescription(pattern: string, experience: Experience, goal: Goal, isFirst: boolean, equipment = ''): { reps: string; rir: number; rest: number } {
    const t = R.rep_rir_rest_by_pattern[pattern];
    let reps: number[] = [...t.reps];
    let rir: number = t.rir;
    let rest: number = t.rest_sec;
    if (experience === 'novice') {
      reps = [reps[0], reps[1] - 2];
      rir += 1;
    }
    if (goal === 'hypertrophy_strength' && isFirst && ['squat', 'hinge', 'horizontal_push', 'vertical_push'].includes(pattern)) {
      const o = R.rep_rir_rest_by_pattern.goal_overrides.hypertrophy_strength;
      reps = [...o.main_compound_reps];
      rir = o.main_compound_rir;
    }
    const eq = String(equipment || '').toLowerCase();
    if (eq.includes('bodyweight') || eq.includes('band')) rest = Math.min(rest, 120);
    return { reps: `${reps[0]}-${reps[1]}`, rir, rest };
  }

  function warmMinutes(cap: number): number {
    return Math.min(WARM, Math.max(5, pyRound(cap * 0.2)));
  }

  const UNILATERAL = ['bulgarian', 'split squat', 'single-leg', 'single leg', 'one-arm', 'one arm', 'step-up', 'step up', 'lunge'];

  function estimate(xs: Exercise[], cap = 60): number {
    if (!xs.length) return pyRound(warmMinutes(cap));
    let work = 0;
    let rest = 0;
    for (let i = 0; i < xs.length; i += 1) {
      const x = xs[i];
      const sets = x.sets * (UNILATERAL.some((k) => x.name.toLowerCase().includes(k)) ? 2 : 1);
      work += sets * WORK_MIN;
      rest += Math.max(0, sets - 1) * x.rest_sec / 60;
      if (i === 0 && x.mode !== 'time' && cap >= 40) rest += 2 * (x.rest_sec / 60);
    }
    const trans = TRANS * (xs.length - 1);
    return pyRound(warmMinutes(cap) + work + rest + trans);
  }

  function creditOf(x: Exercise): Record<string, number> {
    const ov = (R.exercise_overrides ?? {})[x.name];
    if (ov && ov.primary) return { [ov.primary]: 1.0 };
    return R.pattern_muscle_credit[x.pattern];
  }

  function sessionMuscleSets(exs: Exercise[]): Map<string, number> {
    const w = new Map<string, number>();
    for (const x of exs) {
      for (const [m, f] of Object.entries(creditOf(x))) {
        w.set(m, (w.get(m) ?? 0) + x.sets * (f as number));
      }
    }
    return w;
  }

  function weeklyFrom(planDays: PlanDay[]): Record<string, number> {
    const w = new Map<string, number>();
    for (const d of planDays) {
      for (const x of d.exercises) {
        for (const [m, f] of Object.entries(creditOf(x))) {
          w.set(m, (w.get(m) ?? 0) + x.sets * (f as number));
        }
      }
    }
    const out: Record<string, number> = {};
    for (const [k, v] of w) out[k] = pyRound(v, 1);
    return out;
  }

  function nutrition(profile: Profile): Record<string, number | boolean> {
    const w = profile.weight_kg as number;
    const h = profile.height_cm as number;
    const a = profile.age as number;
    const sex = profile.sex;
    const ree = 10 * w + 6.25 * h - 5 * a + (sex === 'male' ? 5 : -161);
    const multTable: Record<string, number> = { sedentary: 1.2, light: 1.375, moderate: 1.55, very_active: 1.725, extra_active: 1.9 };
    const mult = multTable[String(profile.activity_level ?? 'moderate')];
    const tdee = ree * mult;
    const goal = profile.goal;
    let pct: number;
    if (goal === 'recomp' || goal === 'general_health') pct = 0.0;
    else if (goal === 'fat_loss') pct = -0.15;
    else {
      const band = R.nutrition.surplus.by_experience[profile.experience as string];
      pct = (band.surplus_pct[0] + band.surplus_pct[1]) / 200;
    }
    const bmi = w / Math.pow(h / 100, 2);
    const underweight = bmi < R.safety_gates.underweight.bmi_threshold;
    if (underweight && pct < 0) pct = 0.0;
    let kcal = pyRound(tdee * (1 + pct) / 10) * 10;
    kcal = Math.max(kcal, pyRound(ree / 10) * 10);
    const pGkg = goal === 'fat_loss' ? 2.2 : 1.9;
    const protein = pyRound(Math.min(Math.max(w * pGkg, w * 1.6), w * 2.2));
    let fat = pyRound(Math.min(Math.max(w * 0.9, w * 0.6), w * 1.2));
    if (fat * 9 > kcal * 0.35) fat = pyRound(kcal * 0.30 / 9);
    const carbs = pyRound(Math.max(0, (kcal - protein * 4 - fat * 9) / 4));
    return {
      ree: pyRound(ree), tdee: pyRound(tdee), surplus_pct: pyRound(pct * 100), kcal, bmi: pyRound(bmi, 1),
      underweight, protein_g: protein, fat_g: fat, carbs_g: carbs,
    };
  }

  type Refusal = { profile: Profile; status: 'no_plan'; referral: boolean; warnings: string[]; diagnostics: string[]; message: string };

  function build(profile: Profile): Plan | Refusal {
    /* A declared injury removes the exercises recorded against it instead of stopping
       the plan: he asked for a plan, and the exclusion is the part the data can answer. */
    excludedNames = new Set();
    for (const injury of (profile.injuries ?? []).filter((i) => i)) {
      for (const name of (INJURY_EXCLUSIONS[injury] ?? [])) excludedNames.add(name);
    }
    const exp = profile.experience as Experience;
    const goal = profile.goal as Goal;
    const bmi0 = (profile.weight_kg as number) / Math.pow((profile.height_cm as number) / 100, 2);
    if (bmi0 < R.safety_gates.underweight.bmi_threshold && goal === 'fat_loss') {
      return {
        profile, status: 'no_plan', referral: true, warnings: [], diagnostics: [],
        message: 'وزنك أقل من الطبيعي، وخطة التنشيف مش مناسبة دلوقتي. مش هنبني خطة عجز — '
          + 'كلم دكتور أو أخصائي تغذية يشوف وضعك، وبعدها نقدر نبني خطة تبني وزن.',
      };
    }
    const band = ageBand(profile.age as number);
    const mult: number = R.age_bands[band].volume_multiplier ?? 1.0;
    let days = profile.days_per_week as number;
    if (band === '60+' && days > 3) days = 3;
    const split = R.split_templates[String(days)];
    const cap = (profile.session_minutes ?? 60) as number;

    let mrv: Record<string, number> = {};
    for (const m of Object.keys(LM)) mrv[m] = days <= 3 ? LM[m].mrv_2_sessions : LM[m].mrv_4_sessions;
    const mev: Record<string, number> = {};
    for (const m of Object.keys(LM)) mev[m] = Math.max(0, pyRound(LM[m].mev * mult));
    let targets: Record<string, number> = {};
    for (const m of Object.keys(LM)) {
      const v = LM[m];
      let t: number;
      if (exp === 'novice') t = pyRound(v.mev * 0.75);
      else if (exp === 'intermediate') t = v.mev;
      else t = pyRound(v.mev + 0.35 * (mrv[m] - v.mev));
      targets[m] = Math.max(0, pyRound(t * mult));
    }
    const floor: Record<string, number> = {};
    for (const m of Object.keys(targets)) {
      floor[m] = exp === 'novice' ? pyRound(LM[m].mev * 0.75 * mult) : pyRound(LM[m].mev * mult);
    }

    const used = new Map<string, number>();
    const planDays: PlanDay[] = [];
    const diagnostics: string[] = [];

    const bumpUsed = (name: string) => used.set(name, (used.get(name) ?? 0) + 1);
    const pickFrom = (cands: any[]) => cands.find((e) => (used.get(e.name) ?? 0) === 0)
      ?? cands.find((e) => (used.get(e.name) ?? 0) < 2)
      ?? cands[0];

    const patternCounts = (exs: Exercise[]) => {
      const counts = new Map<string, number>();
      for (const x of exs) counts.set(x.pattern, (counts.get(x.pattern) ?? 0) + 1);
      return counts;
    };
    const maxPair = (items: [number, number][]): [number, number] => {
      let best = items[0];
      for (const it of items) {
        if (it[0] > best[0] || (it[0] === best[0] && it[1] > best[1])) best = it;
      }
      return best;
    };

    for (const day of split.days as { label: string; patterns: string[] }[]) {
      const exs: Exercise[] = [];
      const chosen: string[] = [];
      let running = warmMinutes(cap);
      for (const pat of day.patterns) {
        const t = R.rep_rir_rest_by_pattern[pat];
        const n = setsFor(pat, exp, chosen.length === 0);
        const cost = n * WORK_MIN + (n - 1) * t.rest_sec / 60 + TRANS;
        if (chosen.length >= R.session_limits.exercises_per_session[1]) break;
        if (chosen.length > 0 && running + cost > cap * 1.02 && chosen.length >= 4 && pat !== 'core') continue;
        chosen.push(pat);
        running += cost;
      }
      for (let idx = 0; idx < chosen.length; idx += 1) {
        const pat = chosen[idx];
        const { cands, relaxed } = candidates(pat, profile.equipment as Tier, exp);
        if (!cands.length) continue;
        if (relaxed) diagnostics.push(`${day.label}: ${PAT_AR[pat] ?? pat} — مفيش تمرين بمستوى خبرتك، اتوسّعنا مستوى واحد`);
        const pick = pickFrom(cands);
        bumpUsed(pick.name);
        const p = prescription(pat, exp, goal, idx === 0, pick.equipment ?? '');
        const hold = isHold(pick.name);
        exs.push({
          pattern: pat, name: pick.name, illustrated: pick.illustrated,
          sets: setsFor(pat, exp, idx === 0), reps: hold ? holdReps(exp) : p.reps,
          rir: p.rir, rest_sec: p.rest, mode: hold ? 'time' : 'reps',
        });
      }
      const orig = new Map<string, number>();
      for (const x of exs) orig.set(x.name, x.sets);
      const deleted: string[] = [];
      while (estimate(exs, cap) > cap * 1.05) {
        const counts = patternCounts(exs);
        const big: [number, number][] = [];
        exs.forEach((x, j) => { if (x.sets > 3) big.push([x.sets, j]); });
        if (big.length) { const [, j] = maxPair(big); exs[j].sets -= 1; continue; }
        const dup: [number, number][] = [];
        exs.forEach((x, j) => { if ((counts.get(x.pattern) as number) > 1) dup.push([counts.get(x.pattern) as number, j]); });
        if (dup.length) { const [, j] = maxPair(dup); deleted.push(exs[j].name); exs.splice(j, 1); continue; }
        const small: [number, number][] = [];
        exs.forEach((x, j) => { if (x.sets > 2) small.push([x.sets, j]); });
        if (small.length) { const [, j] = maxPair(small); exs[j].sets -= 1; continue; }
        break;
      }
      for (const x of exs) {
        const before = orig.get(x.name) ?? x.sets;
        if (x.sets < before) diagnostics.push(`${day.label}: ${x.name} ${x.sets} مجموعات بدل ${before} (وقت)`);
      }
      for (const n of deleted) diagnostics.push(`${day.label}: ${n} اتشال (نمط مكرر في نفس الجلسة)`);
      while (estimate(exs, cap) > cap * 1.05 && exs.length > 4) {
        const counts = patternCounts(exs);
        let drop = exs[0];
        for (const x of exs) {
          const ax = (counts.get(x.pattern) as number) > 1 ? 1 : 0;
          const ad = (counts.get(drop.pattern) as number) > 1 ? 1 : 0;
          if (ax > ad || (ax === ad && x.sets > drop.sets)) drop = x;
        }
        deleted.push(drop.name);
        exs.splice(exs.indexOf(drop), 1);
        diagnostics.push(`${day.label}: ${drop.name} اتشال عشان الجلسة متعديش ${cap} دقيقة`);
      }
      const est = estimate(exs, cap);
      if (est > cap * 1.05) {
        diagnostics.push(`${day.label}: التقدير ${est} دقيقة مقابل ${cap} — أطول بـ${est - cap} دقيقة (الجلسة أقصر من الشغل المطلوب)`);
      }
      planDays.push({ day: day.label, exercises: exs, est_minutes: est, template: day.patterns });
    }

    // top-up: lagging muscles get sets added on an existing exercise, capped at 4
    const credit: Record<string, Record<string, number>> = R.pattern_muscle_credit;
    for (let round = 0; round < 2; round += 1) {
      const weekly = weeklyFrom(planDays);
      for (const muscle of Object.keys(mev)) {
        const tgt = mev[muscle];
        const deficit = tgt - (weekly[muscle] ?? 0);
        if (deficit < 2) continue;
        const pats = Object.keys(credit).filter((p) => muscle in credit[p]);
        for (const d of planDays) {
          const hit = d.exercises.find((x) => pats.includes(x.pattern) && x.sets < 4);
          if (hit) {
            const add = Math.min(2, Math.ceil(deficit), 4 - hit.sets);
            hit.sets += add;
            break;
          }
        }
      }
    }
    // second time pass: the top-up may have pushed a session over its budget
    for (const d of planDays) {
      const exs = d.exercises;
      while (estimate(exs, cap) > cap * 1.05) {
        const counts = patternCounts(exs);
        const big: [number, number][] = [];
        exs.forEach((x, j) => { if (x.sets > 3) big.push([x.sets, j]); });
        if (big.length) {
          const [, j] = maxPair(big);
          exs[j].sets -= 1;
          diagnostics.push(`${d.day}: ${exs[j].name} ${exs[j].sets} مجموعات (وقت، بعد الملء)`);
          continue;
        }
        const small: [number, number][] = [];
        exs.forEach((x, j) => { if (x.sets > 2 && (counts.get(x.pattern) as number) > 1) small.push([x.sets, j]); });
        if (small.length) {
          const [, j] = maxPair(small);
          exs[j].sets -= 1;
          diagnostics.push(`${d.day}: ${exs[j].name} ${exs[j].sets} مجموعات (وقت، بعد الملء)`);
          continue;
        }
        break;
      }
      d.est_minutes = estimate(exs, cap);
      if (d.est_minutes > cap * 1.05) {
        diagnostics.push(`${d.day}: التقدير ${d.est_minutes} دقيقة مقابل ${cap} — أطول بـ${d.est_minutes - cap} دقيقة`);
      }
    }

    // coverage pass: a required pattern cut for time is put back with 2 sets
    const requiredList = REQUIRED_PATTERNS.concat(PARAMS.carry_required ? SECONDARY_PATTERNS : []);
    for (const pat of requiredList) {
      if (planDays.some((d) => d.exercises.some((x) => x.pattern === pat))) continue;
      const { cands } = candidates(pat, profile.equipment as Tier, exp);
      if (!cands.length) continue;
      const cost = 2 * WORK_MIN + R.rep_rir_rest_by_pattern[pat].rest_sec / 60 + TRANS;
      const reg = REGION[pat] ?? 'any';
      const eligible: number[] = [];
      planDays.forEach((_, i) => {
        if (reg === 'any' || dayRegions((split.days[i] as any).patterns).has(reg)) eligible.push(i);
      });
      if (!eligible.length) {
        diagnostics.push(`نمط غايب: ${pat} — مفيش جلسة بتدرّب منطقته، مش هينفع نحطه في جلسة غلط`);
        continue;
      }
      const order = [...eligible].sort((a, b) => {
        const ka = [(split.days[a] as any).patterns.includes(pat) ? 1 : 0, cap * 1.05 - estimate(planDays[a].exercises, cap)];
        const kb = [(split.days[b] as any).patterns.includes(pat) ? 1 : 0, cap * 1.05 - estimate(planDays[b].exercises, cap)];
        return -cmpTuple(ka, kb);
      });
      for (const i of order) {
        if (cap * 1.05 - estimate(planDays[i].exercises, cap) < cost) continue;
        const pick = pickFrom(cands);
        bumpUsed(pick.name);
        const p = prescription(pat, exp, goal, false, pick.equipment ?? '');
        const hold = isHold(pick.name);
        if (planDays[i].exercises.length >= R.session_limits.exercises_per_session[1]) continue;
        planDays[i].exercises.push({
          pattern: pat, name: pick.name, illustrated: pick.illustrated, sets: 2,
          reps: hold ? holdReps(exp) : p.reps, rir: p.rir, rest_sec: p.rest, mode: hold ? 'time' : 'reps',
        });
        diagnostics.push(`${planDays[i].day}: ${pick.name} اتضاف بمجموعتين عشان النمط ميتشالش بالكامل`);
        break;
      }
    }

    const creditMap: Record<string, Record<string, number>> = R.pattern_muscle_credit;
    const floorPass = (rounds = 3) => {
      for (let round = 0; round < rounds; round += 1) {
        const wk = weeklyFrom(planDays);
        const deficit = Object.keys(targets)
          .filter((m) => (wk[m] ?? 0) < targets[m])
          .map((m) => [m, targets[m] - (wk[m] ?? 0)] as [string, number]);
        if (!deficit.length) break;
        deficit.sort((a, b) => -cmpNum(a[1], b[1]));
        let moved = false;
        for (const [m] of deficit) {
          const pats = Object.keys(creditMap).filter((p) => m in creditMap[p]);
          for (const d of planDays) {
            const hit = d.exercises.find((x) => pats.includes(x.pattern) && x.sets < 4);
            if (!hit) continue;
            if (estimate(d.exercises, cap) + WORK_MIN + hit.rest_sec / 60 > cap * 1.02) continue;
            hit.sets += 1;
            moved = true;
            diagnostics.push(`${d.day}: ${hit.name} +مجموعة لرفع ${m} للهدف (${hit.sets} مجموعات)`);
            break;
          }
          if (moved) break;
        }
        if (moved) continue;
        const wk2 = weeklyFrom(planDays);
        for (const [m] of deficit) {
          const pats = Object.keys(creditMap).filter((p) => m in creditMap[p]);
          for (const d of planDays) {
            const hit = d.exercises.find((x) => pats.includes(x.pattern) && x.sets < 4);
            if (!hit) continue;
            const donors = d.exercises.filter((x) => x.sets > 2 && x !== hit);
            donors.sort((a, b) => -cmpNum(a.sets, b.sets));
            for (const dn of donors) {
              const dmus = Object.keys(creditMap[dn.pattern]);
              if (dmus.some((mm) => (wk2[mm] ?? 0) - 1 < (targets[mm] ?? 0))) continue;
              dn.sets -= 1;
              hit.sets += 1;
              if (estimate(d.exercises, cap) > cap * 1.02) {
                dn.sets += 1;
                hit.sets -= 1;
                continue;
              }
              moved = true;
              diagnostics.push(`${d.day}: مجموعة انتقلت من ${dn.name} لـ${hit.name} عشان ${m}`);
              break;
            }
            if (moved) break;
          }
          if (moved) break;
        }
        if (!moved) break;
      }
    };
    floorPass(3);

    // muscle coverage: a muscle still under its target gets a second exercise
    for (let round = 0; round < 4; round += 1) {
      const wk = weeklyFrom(planDays);
      const short = Object.keys(targets)
        .filter((m) => (wk[m] ?? 0) < targets[m])
        .map((m) => [m, targets[m] - (wk[m] ?? 0)] as [string, number]);
      short.sort((a, b) => -cmpNum(a[1], b[1]));
      if (!short.length) break;
      let added = false;
      for (const [m] of short) {
        const pats = Object.keys(creditMap)
          .filter((p) => m in creditMap[p])
          .sort((a, b) => -cmpNum(creditMap[a][m] ?? 0, creditMap[b][m] ?? 0));
        for (const pat of pats) {
          const { cands } = candidates(pat, profile.equipment as Tier, exp);
          if (!cands.length) continue;
          const reg = REGION[pat] ?? 'any';
          const rooms = planDays.map((_, i) => i)
            .sort((a, b) => -cmpNum(cap * 1.05 - estimate(planDays[a].exercises, cap), cap * 1.05 - estimate(planDays[b].exercises, cap)));
          for (const i of rooms) {
            if (reg !== 'any' && !dayRegions((split.days[i] as any).patterns).has(reg)) continue;
            const exs = planDays[i].exercises;
            if (exs.some((x) => x.pattern === pat)) continue;
            let swapped = false;
            const roomNow = () => cap * 1.05 - estimate(exs, cap);
            const need = () => 2 * WORK_MIN + R.rep_rir_rest_by_pattern[pat].rest_sec / 60 + TRANS;
            if (roomNow() < need()) {
              const wk3 = weeklyFrom(planDays);
              for (const donor of [...exs].filter((x) => x.sets > 2).sort((a, b) => -cmpNum(a.sets, b.sets))) {
                const dmus = Object.keys(creditMap[donor.pattern]);
                if (dmus.some((mm) => (wk3[mm] ?? 0) - 1 < (targets[mm] ?? 0))) continue;
                donor.sets -= 1;
                wk3[dm0(dmus)] = (wk3[dm0(dmus)] ?? 0) - 1;
                diagnostics.push(`${planDays[i].day}: ${donor.name} ${donor.sets} مجموعات (وقت، عشان ${m})`);
                if (roomNow() >= need()) break;
              }
              if (roomNow() < need()) {
                const wks = weeklyFrom(planDays);
                let swap: Exercise | null = null;
                for (const donor of [...exs].sort((a, b) => -cmpNum(a.sets, b.sets))) {
                  const dmus = Object.keys(creditMap[donor.pattern]);
                  if (dmus.every((mm) => (wks[mm] ?? 0) - donor.sets >= (targets[mm] ?? 0) + 1)) { swap = donor; break; }
                }
                if (swap === null) continue;
                exs.splice(exs.indexOf(swap), 1);
                swapped = true;
                diagnostics.push(`${planDays[i].day}: ${swap.name} اتشال عشان ${m} ياخد مكانه`);
              }
            }
            if (exs.length >= R.session_limits.exercises_per_session[1] && !swapped) continue;
            const pick = pickFrom(cands);
            const p = prescription(pat, exp, goal, false, pick.equipment ?? '');
            const hold = isHold(pick.name);
            bumpUsed(pick.name);
            exs.push({
              pattern: pat, name: pick.name, illustrated: pick.illustrated, sets: 2,
              reps: hold ? holdReps(exp) : p.reps, rir: p.rir, rest_sec: p.rest, mode: hold ? 'time' : 'reps',
            });
            if ((sessionMuscleSets(exs).get(m) ?? 0) > R.session_limits.sets_per_muscle_per_session_hard_stop) {
              exs.pop();
              continue;
            }
            diagnostics.push(`${planDays[i].day}: ${pick.name} اتضاف بمجموعتين لرفع ${m} للهدف`);
            added = true;
            break;
          }
          if (added) break;
        }
        if (added) break;
      }
      if (!added) break;
    }
    floorPass(3);

    // final fit pass: whatever the passes added, the session must still fit its cap
    for (const d of planDays) {
      const exs = d.exercises;
      while (estimate(exs, cap) > cap * 1.02) {
        const big = exs.filter((x) => x.sets > 2);
        if (big.length) {
          big.sort((a, b) => -cmpNum(a.sets, b.sets));
          big[0].sets -= 1;
          diagnostics.push(`${d.day}: ${big[0].name} ${big[0].sets} مجموعات (الجلسة لازم تدخل في الوقت)`);
          continue;
        }
        if (exs.length > 4) {
          let drop = exs[0];
          for (const x of exs) if (x.sets > drop.sets) drop = x;
          exs.splice(exs.indexOf(drop), 1);
          diagnostics.push(`${d.day}: ${drop.name} اتشال (الجلسة لازم تدخل في الوقت)`);
          continue;
        }
        break;
      }
      d.est_minutes = estimate(exs, cap);
    }

    for (const d of planDays) {
      if (estimate(d.exercises, cap) > cap * 1.05) {
        throw new NoPlan(`الجلسة ${cap} دقيقة أقصر من إنها تشيل أربع تمارين. محتاجين وقت أطول شوية عشان نبني خطة متوازنة.`);
      }
    }
    const weekly = weeklyFrom(planDays);
    const sessionsPerMuscle: Record<string, number> = {};
    for (const d of planDays) {
      const muscles = new Set<string>();
      for (const x of d.exercises) for (const mm of Object.keys(creditOf(x))) muscles.add(mm);
      for (const m of muscles) sessionsPerMuscle[m] = (sessionsPerMuscle[m] ?? 0) + 1;
    }
    const mrvFinal: Record<string, number> = {};
    for (const m of Object.keys(LM)) mrvFinal[m] = (sessionsPerMuscle[m] ?? 0) <= 2 ? LM[m].mrv_2_sessions : LM[m].mrv_4_sessions;
    mrv = mrvFinal;

    const sumValues = (o: Record<string, number>) => Object.keys(o).reduce((s, k) => s + o[k], 0);
    const budget = pyRound(sumValues(weekly), 1);
    const evTotal = sumValues(targets);
    const scale = evTotal ? Math.min(1.0, budget / evTotal) : 1.0;
    let scaleOut = scale;
    if (scale < 1.0) {
      const floorTotal = sumValues(floor);
      const extra: Record<string, number> = {};
      for (const m of Object.keys(targets)) extra[m] = Math.max(0, targets[m] - floor[m]);
      const room = Math.max(0.0, budget - floorTotal);
      const extraTotal = sumValues(extra);
      const sx = extraTotal ? Math.min(1.0, room / extraTotal) : 0.0;
      const scaled: Record<string, number> = {};
      for (const m of Object.keys(targets)) scaled[m] = floor[m] + pyRound(extra[m] * sx);
      targets = scaled;
      diagnostics.push(`ميزانية الحجم: ${fnum(budget)} مجموعة متاحة، الهدف الخام ${pyRound(evTotal)} → اللي فوق الأرضية اتظبط بمعامل ${f2(sx)}`);
    } else {
      diagnostics.push(`ميزانية الحجم: ${fnum(budget)} مجموعة متاحة، الهدف ${pyRound(evTotal)} — من غير تصغير`);
    }
    /* wkStr is read by the MRV line below and by the shortfall lines after it, so it
       is declared before the first of them: below, the MRV branch would hit the
       temporal dead zone and throw instead of writing a diagnostic. */
    const wkStr = (m: string) => (m in weekly ? fnum(weekly[m]) : '0');
    for (const m of Object.keys(targets)) {
      if ((weekly[m] ?? 0) > mrv[m]) diagnostics.push(`فوق سقف MRV: ${m} ${wkStr(m)} مقابل سقف ${mrv[m]}`);
    }
    const gaps: Record<string, number> = {};
    for (const m of Object.keys(targets)) {
      if ((weekly[m] ?? 0) < targets[m] - 1) gaps[m] = pyRound(targets[m] - (weekly[m] ?? 0));
    }
    const basis: Record<string, number> = {};
    if (exp === 'novice') {
      for (const m of Object.keys(targets)) basis[m] = floor[m];
    } else {
      for (const m of Object.keys(targets)) basis[m] = mev[m];
    }
    const underFloor: Record<string, number> = {};
    for (const m of Object.keys(targets)) {
      if (basis[m] >= 3 && (weekly[m] ?? 0) < basis[m]) underFloor[m] = pyRound(basis[m] - (weekly[m] ?? 0));
    }
    const below: Record<string, number> = {};
    for (const m of Object.keys(underFloor)) if (underFloor[m] >= 2) below[m] = underFloor[m];
    const absent: string[] = [];
    const weekPats = new Set<string>();
    for (const d of planDays) for (const x of d.exercises) weekPats.add(x.pattern);
    for (const pat of requiredList) if (!weekPats.has(pat)) absent.push(pat);
    const underSorted = Object.keys(underFloor).sort((a, b) => -cmpNum(underFloor[a], underFloor[b]));
    for (const m of underSorted) {
      diagnostics.push(`تحت ${exp === 'novice' ? 'الهدف' : 'الحد الأدنى'}: ${m} ${wkStr(m)} من ${basis[m]} (ناقص ${underFloor[m]})`);
    }
    for (const pat of absent) {
      const { cands } = candidates(pat, profile.equipment as Tier, exp);
      const inTpl = (split.days as any[]).some((d) => d.patterns.includes(pat));
      const why = !cands.length ? 'مفيش تمرين عند مستوى الأدوات' : (!inTpl ? 'التقسيمة مش حاطّاه' : 'الوقت مش سامح');
      diagnostics.push(`نمط غايب: ${pat} — ${why}`);
    }

    const warnings: string[] = [];
    const fixable: [string, string][] = [];
    const blocked: string[] = [];
    const libraryGaps: string[] = [];
    for (const m of Object.keys(below)) {
      const pats = Object.keys(credit).filter((p) => m in credit[p]);
      if (pats.some((p) => candidates(p, profile.equipment as Tier, exp).cands.length)) fixable.push(['muscle', m]);
      else if (pats.some((p) => candidates(p, 'full_gym', exp).cands.length)) {
        blocked.push(m);
        diagnostics.push(`مش هيتغطى بالأدوات الحالية: ${m} — التمرين موجود في مستوى أعلى بس`);
      } else {
        libraryGaps.push(m);
        diagnostics.push(`نقص في المكتبة: مفيش تمرين لـ${m} على أي مستوى`);
      }
    }
    const patName = (pat: string) => {
      const mm = Object.keys(credit[pat] ?? {});
      return mm.length ? (MUSCLE_AR[mm[0]] ?? USER_PAT_AR[pat] ?? pat) : (USER_PAT_AR[pat] ?? pat);
    };
    for (const pat of absent) {
      const inTpl = (split.days as any[]).some((d) => d.patterns.includes(pat));
      const primary = credit[pat] && Object.keys(credit[pat]).length ? Object.keys(credit[pat])[0] : null;
      if (!inTpl || !primary || !(primary in below)) continue;
      if (candidates(pat, profile.equipment as Tier, exp).cands.length) fixable.push(['pattern', pat]);
      else if (candidates(pat, 'full_gym', exp).cands.length) blocked.push(pat);
      else libraryGaps.push(pat);
    }
    const FEM = new Set(['السمانة', 'المؤخرة', 'خلفية الفخذ', 'مقدمة الفخذ']);
    let cause: string;
    if (blocked.length) cause = 'equipment';
    else if (days <= 3) cause = 'days';
    else cause = 'time';
    let names = fixable.map(([k, v]) => (k === 'muscle' ? (MUSCLE_AR[v] ?? v) : patName(v)));
    names = names.concat(blocked.map((m) => MUSCLE_AR[m] ?? m));
    names = names.filter((n, i) => names.indexOf(n) === i);
    if (names.length) {
      const who = names.length === 1 ? names[0]
        : names.length === 2 ? `${names[0]} و${names[1]}`
          : names.slice(0, 4).join('، ') + (names.length > 4 ? ' وغيرهم' : '');
      let opener: string;
      let lever: string;
      if (cause === 'equipment') {
        opener = 'التمارين اللي محتاجها مش متوفرة بالأدوات اللي عندك';
        lever = 'لو تقدر تضيف أدوات، ده هيساعد.';
      } else if (cause === 'days') {
        opener = `${DAYS_AR[days] ?? String(days)} في الأسبوع مش هتكفي تغطي كل العضلات`;
        lever = 'لو تقدر تزود يوم في الأسبوع، ده هيساعد.';
      } else {
        opener = 'الجلسة مش هتكفي تشيل كل الشغل';
        lever = 'لو تقدر تطوّل الجلسة شوية، ده هيساعد.';
      }
      if (names.length <= 2 && cause !== 'equipment') {
        const verb = names.length === 1 && FEM.has(names[0]) ? 'هي اللي هتتأخر'
          : names.length === 1 ? 'هو اللي هيتأخر' : 'هما اللي هيتأخروا';
        warnings.push(`${who} ${verb} عندك. ${lever}`);
      } else {
        warnings.push(`${opener}. اللي هيتأخر: ${who}. ${lever}`);
      }
    }
    for (const d of planDays) {
      for (const x of d.exercises) {
        if (!x.illustrated) diagnostics.push(`${x.name}: تمرين مش في الـ415 ومالوش صورة (illustrated=false)`);
      }
    }
    if (profile.equipment === 'bands_bodyweight') {
      for (const d of planDays) {
        for (const x of d.exercises) {
          if (x.mode !== 'time') {
            const [lo, hi] = x.reps.split('-').map((v) => parseInt(v, 10));
            x.reps = `${lo + 2}-${Math.min(30, hi + 2)}`;
          }
          x.rest_sec = Math.max(45, x.rest_sec - 15);
        }
      }
      diagnostics.push('باند/وزن الجسم: التكرارات +٢ والراحة −١٥ ثانية، والتقدم بالتكرارات مش بالوزن');
    }

    const prog = R.progression_practice;
    const model = exp === 'novice' ? 'linear' : 'dynamic_double_progression';
    const bands = profile.equipment === 'bands_bodyweight';
    let how: string;
    let start: string;
    if (bands) {
      how = 'التقدم عندك بالتكرارات والجودة مش بالوزن: زوّد تكرار في كل مجموعة لحد آخر النطاق، '
        + 'وبعدها صعّب الزاوية أو ابطّأ النزول أو قرّب من نقطة التثبيت. مفيش أوزان تتزوّد.';
      start = 'اختار مقاومة تقدر تخلّص بيها آخر مجموعة عند الـRIR المكتوب — لو خلّصتها وأنت مرتاح، الباند خفيف.';
    } else if (model === 'linear') {
      how = 'زوّد ١–٢٫٥ كجم في تمارين الجزء العلوي و٢٫٥–٥ كجم في السفلي كل جلسة، لما توصل آخر النطاق في كل '
        + 'المجموعات. آخر مجموعة سيب عدة أو اتنين في التانك. لو نزلت تحت أول النطاق جلستين ورا بعض، نزّل الوزن ١٠٪.';
      start = 'اختار وزن تقدر تخلّص بيه آخر مجموعة عند الـRIR المكتوب — مفيش نسبة من أقصى وزن لأننا مش عارفينه.';
    } else {
      how = 'أول مجموعة هي المقياس: أول ما توصل آخر النطاق فيها، زوّد الوزن ٢٫٥–٥ كجم (أو ٢–٥٪) الجلسة الجاية '
        + 'وارجع لأول النطاق، ونزّل الوزن في المجموعات اللي بعدها لو احتجت.';
      start = 'اختار وزن يقع في نص النطاق أو تحت شوية عند أعلى RIR تقدر عليه.';
    }
    const dw = R.deload_practice.schedule_weeks;
    const vf = R.deload_practice.volume_factor;
    const deloadSets: Record<string, number> = {};
    for (const d of planDays) for (const x of d.exercises) deloadSets[x.name] = Math.max(2, pyRound(x.sets * vf));

    const plan: Plan = {
      profile,
      status: 'ok',
      split: split.name,
      days: planDays,
      progression: {
        model: bands ? 'reps_and_quality' : model,
        how_ar: how,
        rir: exp === 'novice' ? { compound: [2, 3], isolation: [1, 2] } : prog.rir,
        start_load_ar: start,
        unit: 'kg',
        evidence: 'practice: r/Fitness beginner routine for linear, Nalewanyj/Nippard for double progression',
      },
      deload: {
        schedule_weeks: exp !== 'novice' ? dw : [],
        volume_factor: vf,
        sets_by_exercise: exp !== 'novice' ? deloadSets : {},
        how_ar: `في أسابيع الديلود كل تمرين ينزل لـ${fpct(vf)} من مجموعاته (بحد أدنى مجموعتين) والجهد RPE ٦–٨`,
        reactive_ar: 'أو لما الأداء يقف جلستين ورا بعض، أو الـRIR المطلوب بقى مش قابل للتحقيق، أو وجع مفاصل فوق ٣/١٠ أسبوع',
        skip_for_novice: true,
        disagreement: 'Menno بيقول مفيش دليل على الديلود المجدول؛ الأغلبية بتعمل مجدول للمتوسط والمتقدم',
      },
      guidance: GUIDANCE[profile.equipment as string] ?? [],
      weekly_sets: weekly,
      targets,
      mev,
      mrv,
      floor,
      gaps,
      warning_basis: exp === 'novice' ? 'target' : 'mev',
      warnable: Object.keys(below).filter((m) => !libraryGaps.includes(m)).reduce<Record<string, number>>((acc, m) => {
        acc[m] = below[m];
        return acc;
      }, {}),
      volume_budget: { achievable: budget, evidence_target_total: pyRound(evTotal), scale: pyRound(scaleOut, 2) },
      library_gaps: libraryGaps,
      not_covered: blocked,
      excluded_exercises: [...excludedNames],
      warnings,
      diagnostics,
      nutrition: nutrition(profile),
      parameters: { ...PARAMS },
    };
    const errs = checkInvariants(plan);
    if (errs.length) {
      return {
        profile, status: 'internal_error' as any, invariant_errors: errs, warnings: [], diagnostics,
      } as any;
    }
    return plan;
  }

  function checkInvariants(plan: Plan): string[] {
    const errs: string[] = [];
    if ((plan as any).status !== 'ok') return errs;
    const recomputed = weeklyFrom(plan.days);
    for (const m of Object.keys(recomputed)) {
      if (Math.abs((plan.weekly_sets[m] ?? 0) - recomputed[m]) > 0.05) {
        errs.push(`weekly_sets[${m}]=${plan.weekly_sets[m]} != plan ${recomputed[m]}`);
      }
    }
    for (const m of Object.keys(plan.weekly_sets)) {
      if (!(m in recomputed)) errs.push(`weekly_sets has ${m} that the plan does not train`);
    }
    const diagText = plan.diagnostics.join(' ');
    const exp = plan.profile.experience as Experience;
    const basis: Record<string, number> = {};
    if (exp === 'novice') {
      for (const m of Object.keys(plan.targets)) basis[m] = plan.floor[m];
    } else {
      for (const m of Object.keys(plan.targets)) basis[m] = plan.mev[m];
    }
    const underFloor: Record<string, number> = {};
    for (const m of Object.keys(basis)) {
      if (basis[m] >= 3 && (recomputed[m] ?? 0) < basis[m]) underFloor[m] = basis[m] - (recomputed[m] ?? 0);
    }
    const warnable = plan.warnable ?? {};
    const hasWarnable = Object.keys(warnable).length > 0;
    if (hasWarnable !== (plan.warnings.length > 0)) {
      errs.push(`${Object.keys(warnable).length} muscles at the warning threshold but ${plan.warnings.length} user warnings`);
    }
    for (const m of Object.keys(underFloor)) {
      if (!diagText.includes(m)) errs.push(`${m} under the floor not recorded in diagnostics`);
    }
    const vb = plan.volume_budget;
    const sumValues = (o: Record<string, number>) => Object.keys(o).reduce((s, k) => s + o[k], 0);
    const capTotal = Math.max(vb.achievable, sumValues(plan.floor ?? plan.mev));
    if (sumValues(plan.targets) > capTotal * 1.05) {
      errs.push(`target total ${sumValues(plan.targets)} over the achievable ceiling ${capTotal}`);
    }
    for (const m of Object.keys(plan.targets)) if (plan.targets[m] < 0) errs.push(`negative target ${m}`);
    for (const m of Object.keys(recomputed)) {
      const capMrv = plan.mrv[m];
      if (capMrv !== undefined && recomputed[m] > capMrv) errs.push(`${m} weekly ${recomputed[m]} over its MRV ceiling ${capMrv}`);
    }
    const lim = R.session_limits;
    for (const d of plan.days) {
      const per = sessionMuscleSets(d.exercises);
      for (const [m, v] of per) {
        if (v > lim.sets_per_muscle_per_session_hard_stop) {
          errs.push(`${d.day}: ${m} gets ${v} sets in one session (hard stop ${lim.sets_per_muscle_per_session_hard_stop})`);
        }
      }
      if (!(lim.exercises_per_session[0] <= d.exercises.length && d.exercises.length <= lim.exercises_per_session[1])) {
        errs.push(`${d.day}: ${d.exercises.length} exercises, outside ${lim.exercises_per_session}`);
      }
      for (const x of d.exercises) {
        if (!(lim.sets_per_exercise[0] <= x.sets && x.sets <= lim.sets_per_exercise[1])) {
          errs.push(`${d.day}: ${x.name} has ${x.sets} sets, outside ${lim.sets_per_exercise}`);
        }
      }
    }
    for (const d of plan.days) {
      const names = d.exercises.map((x) => x.name);
      if (names.length !== new Set(names).size) errs.push(`${d.day}: duplicate exercise`);
      for (const n of names) if (!POOL_NAMES.has(n)) errs.push(`${d.day}: ${n} not in the pool`);
      const cap = plan.profile.session_minutes ?? 60;
      if (d.est_minutes > cap * 1.05 && !plan.diagnostics.some((x) => x.includes(d.day))) {
        errs.push(`${d.day}: over time with no diagnostic`);
      }
    }
    for (const pat of REQUIRED_PATTERNS) {
      if (!plan.days.some((d) => d.exercises.some((x) => x.pattern === pat))) {
        if (!diagText.includes(pat)) errs.push(`pattern ${pat} absent with nothing recorded`);
      }
    }
    return errs;
  }

  function generate(profile: Profile): Result {
    try {
      validate(profile);
    } catch (e) {
      if (e instanceof NeedsInput) {
        return { profile, status: 'needs_input', message: e.message, warnings: [], diagnostics: [] };
      }
      if (e instanceof NoPlan) {
        return { profile, status: 'no_plan', message: e.message, referral: true, warnings: [], diagnostics: [] };
      }
      throw e;
    }
    try {
      return build(profile);
    } catch (e) {
      if (e instanceof NoPlan) {
        return { profile, status: 'no_plan', referral: false, warnings: [], diagnostics: [], message: e.message };
      }
      throw e;
    }
  }

  return { generate, checkInvariants, pool: POOL, poolNames: POOL_NAMES, tiers: TIERS, params: PARAMS };
}
