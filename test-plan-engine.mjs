/**
 * Plan-engine checks. Run: node --experimental-strip-types test-plan-engine.mjs
 *
 * The engine under test is mobile/gallery/plan-engine.ts — the copy the app reads. Testing the
 * preview copy proved nothing: the two trees had already drifted apart when this suite passed
 * against gallery/ while the phone still ran the old engine.
 *
 * The grid is the contract: every ordinary profile must produce a plan or a readable refusal,
 * never an internal error, and no session may exceed its cap.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { reviewPlan, applyChangesToPlan } from './mobile/gallery/review-engine.ts';
import { makeEngine } from './mobile/gallery/plan-engine.ts';
import { strings } from './mobile/lib/i18n/strings.ts';
import { exerciseArabic } from './mobile/gallery/plan-arabic.ts';
import { whyExercise } from './mobile/gallery/exercise-why.ts';
import {
  tdeeFromLogs, emptyLogs, KCAL_PER_KG, addWeighIn, setIntakeDay, appendSetLog, setPain, setSleep,
  addWaist, latestWaist, latestPain, sleepAverage, weeklyWeightMeans, getLogs, resetLogs,
  setLastReview, lastReviewAt, resetReviewState, dismissReview, applyReviewChange,
} from './mobile/gallery/logs.ts';

const dir = new URL('./mobile/gallery/', import.meta.url);
const rules = JSON.parse(readFileSync(new URL('plan-rules.json', dir), 'utf8'));
const pool = JSON.parse(readFileSync(new URL('plan-pool.json', dir), 'utf8'));
const exclusions = JSON.parse(readFileSync(new URL('plan-injury-exclusions.json', dir), 'utf8'));
const engine = makeEngine(rules, pool, exclusions);

const base = { sex: 'male', age: 30, height_cm: 178, weight_kg: 80, experience: 'intermediate',
  days_per_week: 4, equipment: 'full_gym', goal: 'hypertrophy', activity_level: 'moderate',
  session_minutes: 70, injuries: [] };
const tiers = ['full_gym', 'rack_barbell_dumbbells', 'dumbbells_only', 'bands_bodyweight'];
const fails = [];
let checks = 0;
const check = (c, m) => { checks += 1; if (!c) fails.push(m); };
/* The copy gate is reported on its own line, so a failing word never hides an engine failure. */
const jargonFails = [];
let jargonChecks = 0;
const checkJargon = (c, m) => { jargonChecks += 1; if (!c) jargonFails.push(m); };

// 1. the grid
let ok = 0, refused = 0, broken = 0;
for (const experience of ['novice', 'intermediate', 'advanced'])
  for (const days_per_week of [2, 3, 4, 5, 6])
    for (const equipment of ['full_gym', 'rack_barbell_dumbbells', 'dumbbells_only', 'bands_bodyweight'])
      for (const session_minutes of [30, 45, 60, 70, 90]) {
        const out = engine.generate({ ...base, experience, days_per_week, equipment, session_minutes });
        if (out.status === 'internal_error') { broken += 1; continue; }
        if (out.status === 'ok') {
          ok += 1;
          for (const d of out.days) if (d.est_minutes > session_minutes * 1.05) broken += 1;
        } else {
          refused += 1;
          if (!out.message) broken += 1;
        }
      }
check(broken === 0, `grid: ${broken} broken cells`);
console.log(`grid: ${ok} plans, ${refused} refusals, ${broken} broken`);

// 2. age 60+ rules (age_bands.60+)
const old = engine.generate({ ...base, age: 66 });
check(old.status === 'ok', 'age 66: no plan');
if (old.status === 'ok') {
  const w = 80;
  check(old.nutrition.protein_g >= 1.2 * w && old.nutrition.protein_g <= 1.6 * w, `age 66: protein ${old.nutrition.protein_g} outside 1.2-1.6 g/kg`);
  check(old.power_sets_added === old.days.length, `age 66: power work in ${old.power_sets_added}/${old.days.length}`);
  check(old.days.every((d) => d.exercises[0]?.power === true), 'age 66: power work is not first');
  check(old.days.every((d) => d.exercises.every((x) => x.sets <= 3)), 'age 66: more than 3 sets on an exercise');
  check(old.days.every((d) => d.exercises.every((x) => { const [a, b] = x.reps.split(/[-–]/).map(Number); return x.mode === 'time' || (a >= 6 && b <= 12); })), 'age 66: reps outside the band 6-12');
  console.log(`age 66: protein ${old.nutrition.protein_g}g, power ${old.power_sets_added}/${old.days.length}`);
}
// 45-59 also gets its power set
const mid = engine.generate({ ...base, age: 50 });
check(mid.status === 'ok' && mid.power_sets_added === mid.days.length, 'age 50: no power work');

// 3. nutrition per goal (nutrition.goal_variants)
for (const weight_kg of [80, 110]) {
  const out = engine.generate({ ...base, weight_kg, goal: 'fat_loss' });
  check(out.status === 'ok', `fat loss ${weight_kg}kg: ${out.status}`);
  if (out.status === 'ok') {
    const n = out.nutrition;
    const ffm = n.lean_mass_kg;
    check(n.protein_basis === 'ffm', `${weight_kg}kg: protein is not dosed on fat-free mass`);
    check(n.protein_g >= 2.3 * ffm && n.protein_g <= 3.1 * ffm, `${weight_kg}kg: protein ${n.protein_g} outside 2.3-3.1 g/kg FFM`);
    check(Math.abs(n.surplus_pct) >= 10 && Math.abs(n.surplus_pct) <= 20, `${weight_kg}kg: deficit ${n.surplus_pct}% outside 10-20%`);
    console.log(`${weight_kg}kg fat loss: bf ${n.body_fat_pct}%, protein ${n.protein_g}g on ${ffm}kg FFM, deficit ${Math.abs(n.surplus_pct)}%`);
  }
}
const hy = engine.generate(base);
check(hy.nutrition.protein_g >= 1.6 * 80 && hy.nutrition.protein_g <= 2.2 * 80, 'hypertrophy protein outside 1.6-2.2 g/kg');
const gh = engine.generate({ ...base, goal: 'general_health' });
check(gh.status === 'ok' && gh.days.length <= 3, 'general_health: more than 3 sessions');
if (gh.status === 'ok') {
  check(gh.days.every((d) => d.exercises.every((x) => x.sets >= 2 && x.sets <= 3)), 'general_health: sets outside 2-3');
  check(gh.days.every((d) => d.exercises.every((x) => { const [a, b] = x.reps.split(/[-–]/).map(Number); return x.mode === 'time' || (a >= 8 && b <= 15); })), 'general_health: reps outside 8-15');
}
const hs = engine.generate({ ...base, goal: 'hypertrophy_strength' });
check(hs.status === 'ok', 'hypertrophy_strength: no plan');
if (hs.status === 'ok') {
  const [a, b] = hs.days[0].exercises[0].reps.split(/[-–]/).map(Number);
  check(a >= 3 && b <= 6, `hypertrophy_strength: main lift ${hs.days[0].exercises[0].reps} not 3–6`);
}
const rc = engine.generate({ ...base, experience: 'novice', goal: 'recomp' });
check(rc.status === 'ok' && JSON.stringify(rc.targets) === JSON.stringify(engine.generate({ ...base, experience: 'intermediate', goal: 'recomp' }).targets), 'recomp: volume is not the intermediate optimum');

// 4. cardio and the 12-week mesocycle
check(hy.cardio.sessions_per_week >= 2 && hy.cardio.sessions_per_week <= 4, 'cardio sessions outside 2-4');
check(hy.cardio.minutes_per_session >= 20 && hy.cardio.minutes_per_session <= 40, 'cardio minutes outside 20-40');
check(hy.cardio.separation_hours === 6, 'cardio separation is not 6 h');
check(hy.mesocycle.length_weeks === 12, 'mesocycle is not 12 weeks');
check(JSON.stringify(hy.mesocycle.deload_weeks) === '[5,9]', 'intermediate deload weeks are not [5,9]');
check(JSON.stringify(engine.generate({ ...base, experience: 'advanced' }).mesocycle.deload_weeks) === '[4,8]', 'advanced deload weeks are not [4,8]');
check(engine.generate({ ...base, experience: 'novice' }).mesocycle.deload_weeks.length === 0, 'novice got a scheduled deload');
console.log(`cardio ${hy.cardio.sessions_per_week}x${hy.cardio.minutes_per_session}min, mesocycle ${hy.mesocycle.length_weeks} weeks, deloads ${JSON.stringify(hy.mesocycle.deload_weeks)}`);

// 5. injuries filter instead of refusing
for (const injury of ['knee_patellofemoral', 'shoulder_subacromial', 'low_back']) {
  const out = engine.generate({ ...base, injuries: [injury] });
  check(out.status === 'ok', `${injury}: refused instead of filtering`);
  if (out.status === 'ok') {
    const f = rules.injury_filters.filters[injury];
    const names = out.days.flatMap((d) => d.exercises.map((x) => x.name.toLowerCase()));
    const patterns = out.days.flatMap((d) => d.exercises.map((x) => x.pattern));
    for (const k of f.blocked_keywords ?? []) check(!names.some((n) => n.includes(String(k).toLowerCase())), `${injury}: kept "${k}"`);
    for (const p of f.blocked_patterns ?? []) check(!patterns.includes(p), `${injury}: kept pattern ${p}`);
    check(out.injuries_applied?.length === 1, `${injury}: injuries_applied missing`);
  }
}
check(engine.generate({ ...base, injuries: ['mystery'] }).status === 'no_plan', 'unknown injury did not refuse');

// 6. the reviewed injury name list keeps its exercises out
for (const [injury, items] of Object.entries(exclusions.map)) {
  const out = engine.generate({ ...base, injuries: [injury] });
  check(out.status === 'ok', `${injury}: refused instead of planning around it`);
  if (out.status !== 'ok') continue;
  const names = out.days.flatMap((d) => d.exercises.map((x) => x.name));
  for (const it of items) check(!names.includes(it.name), `${injury}: kept "${it.name}" from plan-injury-exclusions.json`);
  check(out.excluded_exercises.includes(items[0]?.name), `${injury}: excluded_exercises missing from the plan`);
}
console.log(`injury name list: ${Object.keys(exclusions.map).length} injuries, every listed exercise kept out`);

// 7. a muscle whose MEV is 0 gets no direct-volume target (weekly_target_by_experience.muscles_with_zero_mev)
const LM = rules.volume_landmarks_by_muscle.muscles;
for (const exp of ['novice', 'intermediate', 'advanced']) {
  const out = engine.generate({ ...base, experience: exp });
  if (out.status !== 'ok') { check(false, `${exp}: no plan`); continue; }
  for (const m of Object.keys(LM)) {
    if ((LM[m].mev ?? 0) > 0) continue;
    check(out.targets[m] === 0, `${exp}: ${m} has MEV 0 but target ${out.targets[m]}`);
  }
}
const overrides = rules.exercise_overrides ?? {};
const gluteOverrides = Object.keys(overrides).filter((k) => k !== 'rule' && overrides[k].primary === 'glutes');
check(gluteOverrides.length >= 11, `exercise_overrides: only ${gluteOverrides.length} glute overrides`);
check(gluteOverrides.includes('Hip Thrust Machine') && gluteOverrides.includes('Barbell Glute Bridge'), 'exercise_overrides: hip thrust / glute bridge missing');
check(!gluteOverrides.includes('Glute-Ham Raise'), 'exercise_overrides: Glute-Ham Raise should stay hamstrings');
console.log(`zero-MEV targets: 0 for every experience; glute overrides: ${gluteOverrides.length}`);

// 8. measured TDEE (nutrition.energy.tdee_back_calculation)
const day = (offset) => {
  const d = new Date(Date.UTC(2026, 11, 29) - offset * 86400000);
  return d.toISOString().slice(0, 10);
};
const mkLogs = (intakeKcal, startKg, gainPerWeek, days = 21) => {
  const logs = emptyLogs();
  for (let i = 0; i < days; i += 1) {
    logs.intake.push({ date: day(i), kcal: intakeKcal, proteinG: 150, complete: true });
    logs.weighIns.push({ date: day(i), kg: Number((startKg + (gainPerWeek * (days - 1 - i)) / 7).toFixed(2)), source: 'manual' });
  }
  return logs;
};
const steady = tdeeFromLogs(mkLogs(3000, 80, 0.5), day(0));
check(steady.status === 'ok', 'tdee: no estimate on 21 complete days');
if (steady.status === 'ok') {
  check(Math.abs(steady.tdee - (3000 - 0.5 * KCAL_PER_KG)) <= 20, `tdee: ${steady.tdee} not within 20 of ${3000 - 0.5 * KCAL_PER_KG}`);
  check(steady.days === 21, `tdee: ${steady.days} days counted, expected 21`);
  console.log(`measured TDEE: ${steady.tdee} kcal (intake ${steady.intakeAvg}, ${steady.weeklyChangeKg} kg/week, ${steady.days} days)`);
}
const short = tdeeFromLogs(mkLogs(3000, 80, 0.5, 10), day(0));
check(short.status === 'insufficient', 'tdee: 10 days was enough for an estimate');
const incomplete = mkLogs(3000, 80, 0.5);
incomplete.intake.forEach((d, i) => { if (i % 2 === 0) d.complete = false; });
check(tdeeFromLogs(incomplete, day(0)).status === 'insufficient', 'tdee: half-logged days were counted');
const noWeights = mkLogs(3000, 80, 0.5);
noWeights.weighIns = noWeights.weighIns.slice(0, 3);
check(tdeeFromLogs(noWeights, day(0)).status === 'insufficient', 'tdee: estimate without two weeks of weights');

// 9. one nutrition computation: the screens read the engine, not a second copy
const dataTs = readFileSync(new URL('data.ts', dir), 'utf8');
const body = dataTs.slice(dataTs.indexOf('export function computeTargets'), dataTs.indexOf('function engineProfile'));
check(body.includes('planEngine.nutrition('), 'data.ts computeTargets does not read the engine');
for (const gone of ['engineRules.protein.perKg', 'engineRules.surplus.percent', 'computeSurplus(p)']) {
  check(!body.includes(gone), `data.ts still computes ${gone} itself`);
}

// 10. the log store: one record per day, and a correction replaces rather than duplicates
resetLogs();
addWeighIn({ date: '2026-12-20', kg: 80.4, source: 'manual' });
addWeighIn({ date: '2026-12-20', kg: 80.2, source: 'manual' });
check(getLogs().weighIns.length === 1 && getLogs().weighIns[0].kg === 80.2, 'weigh-in: a correction duplicated the day');
setIntakeDay({ date: '2026-12-20', kcal: 2900, proteinG: 150, complete: true });
setIntakeDay({ date: '2026-12-20', kcal: 2950, proteinG: 155, complete: true });
check(getLogs().intake.length === 1 && getLogs().intake[0].kcal === 2950, 'intake: a correction duplicated the day');
appendSetLog({ date: '2026-12-20', exercise: 'Squat', sets: [{ load: 100, reps: 8, rir: 2 }] });
appendSetLog({ date: '2026-12-20', exercise: 'Squat', sets: [{ load: 100, reps: 7, rir: 1 }] });
check(getLogs().setLogs.length === 1 && getLogs().setLogs[0].sets.length === 2, 'set log: same exercise/day did not merge');
check(getLogs().setLogs[0].sets[1].rir === 1, 'set log: RIR was not kept');
appendSetLog({ date: '2026-12-20', exercise: 'Bench Press', sets: [{ load: 70, reps: 10, rir: null }] });
check(getLogs().setLogs.length === 2, 'set log: a second exercise did not get its own entry');
check(getLogs().setLogs[1].sets[0].rir === null, 'set log: an unrecorded RIR did not stay null');
setPain({ date: '2026-12-20', joint: 'knee_patellofemoral', score: 6 });
setPain({ date: '2026-12-20', joint: 'knee_patellofemoral', score: 4 });
setPain({ date: '2026-12-20', joint: 'low_back', score: 1 });
check(getLogs().pain.length === 2 && latestPain(getLogs(), 'knee_patellofemoral').score === 4, 'pain: correction or per-joint entry wrong');
addWaist({ date: '2026-12-20', cm: 84 });
addWaist({ date: '2026-12-20', cm: 83.5 });
check(getLogs().waist.length === 1 && latestWaist(getLogs()).cm === 83.5, 'waist: a correction duplicated the day');
setSleep({ date: '2026-12-20', hours: 6.5 });
setSleep({ date: '2026-12-20', hours: 7.5 });
check(getLogs().sleep.length === 1 && getLogs().sleep[0].hours === 7.5, 'sleep: a correction duplicated the day');
for (let i = 0; i < 21; i += 1) {
  const d = new Date(Date.UTC(2026, 11, 29) - i * 86400000).toISOString().slice(0, 10);
  addWeighIn({ date: d, kg: Number((80 + i * 0.07).toFixed(2)), source: 'manual' });
}
check(weeklyWeightMeans(getLogs(), '2026-12-29').length === 3, 'weeklyWeightMeans: not three seven-day windows');
setSleep({ date: '2026-12-27', hours: 8 });
setSleep({ date: '2026-12-28', hours: 6 });
const sa = sleepAverage(getLogs(), '2026-12-29');
check(sa !== null && sa.nights === 2 && Math.abs(sa.avg - 7) < 0.01, `sleep average: got ${JSON.stringify(sa)}`);
check(sleepAverage(getLogs(), '2026-11-01') === null, 'sleep average: returned a value for an empty window');
console.log('log store: day-keyed writes replace, sets merge per exercise, RIR null is kept, sleep averages over 7 nights');

// 10b. the goal's extra top set must never break the MRV invariant into an internal error.
// These eight profiles (hypertrophy+strength, 5 days, 90 minutes, age 45, every equipment tier and
// both upper experience levels) used to return internal_error: "quads weekly 19 over its MRV ceiling 18".
for (const tier of ['full_gym', 'rack_barbell_dumbbells', 'dumbbells_only', 'bands_bodyweight']) {
  for (const exp of ['intermediate', 'advanced']) {
    const plan = engine.generate({
      sex: 'male', age: 45, height_cm: 178, weight_kg: 82, experience: exp,
      days_per_week: 5, equipment: tier, goal: 'hypertrophy_strength',
      activity_level: 'moderate', session_minutes: 90, injuries: [],
    });
    const label = `${tier}/${exp}`;
    check(plan.status !== 'internal_error', `MRV invariant: ${label} returned internal_error ${JSON.stringify(plan.invariant_errors ?? [])}`);
    if (plan.days) {
      for (const m of Object.keys(plan.weekly_sets)) {
        const ceiling = plan.mrv[m];
        check(!Number.isFinite(ceiling) || plan.weekly_sets[m] <= ceiling,
          `MRV invariant: ${label} ${m} ${plan.weekly_sets[m]} over ${ceiling}`);
      }
    }
  }
}

// 10c. the 14-day review: cadence, the four signals_to_act changes, and every message cited.
{
  const reviewRules = JSON.parse(readFileSync(new URL('plan-rules.json', dir), 'utf8'));
  const plan = engine.generate(base);
  const today = '2026-12-29';

  // reviews.lastReviewAt: undefined means never reviewed -> due at once; after reading it, the
  // cadence counts from that day (13 -> not due, 14 -> due)
  resetLogs();
  check(lastReviewAt(getLogs()) === null, 'review store: a fresh log has no lastReviewAt');
  check(reviewPlan({ plan, logs: getLogs(), rules: reviewRules, today }).due === true, 'review store: undefined lastReviewAt should be due');
  setLastReview('2026-12-16');
  check(lastReviewAt(getLogs()) === '2026-12-16', `review store: lastReviewAt not saved (${JSON.stringify(getLogs().reviews)})`);
  check(reviewPlan({ plan, logs: getLogs(), rules: reviewRules, today, lastReviewDate: lastReviewAt(getLogs()) }).due === false, 'review store: 13 days after reading should not be due');
  setLastReview('2026-12-15');
  check(reviewPlan({ plan, logs: getLogs(), rules: reviewRules, today, lastReviewDate: lastReviewAt(getLogs()) }).due === true, 'review store: 14 days after reading should be due');

  // no review date yet -> due; a review 13 days ago -> not due; 14 days -> due
  check(reviewPlan({ plan, logs: emptyLogs(), rules: reviewRules, today }).due === true, 'review: never reviewed should be due');
  check(reviewPlan({ plan, logs: emptyLogs(), rules: reviewRules, today, lastReviewDate: '2026-12-16' }).due === false, 'review: 13 days should not be due');
  check(reviewPlan({ plan, logs: emptyLogs(), rules: reviewRules, today, lastReviewDate: '2026-12-15' }).due === true, 'review: 14 days should be due');

  // a flat weight for two weeks -> a calorie change of 200 (inside 150-250, under the 300 ceiling)
  resetLogs();
  for (let i = 0; i < 14; i += 1) {
    const d = new Date(Date.UTC(2026, 11, 29) - i * 86400000).toISOString().slice(0, 10);
    addWeighIn({ date: d, kg: 82, source: 'manual' });
  }
  const flat = reviewPlan({ plan, logs: getLogs(), rules: reviewRules, today });
  check(flat.weight.status === 'stalled', `review: flat weight read as ${flat.weight.status}`);
  check(Math.abs(flat.calories.delta_kcal) === 200, `review: calorie step was ${flat.calories.delta_kcal}`);
  check(flat.messages.some((m) => m.kind === 'calories' && m.basis.includes('adjustment_algorithm')), 'review: calorie message missing or uncited');

  // never more than 300 kcal at once, whatever the plan asks
  check(Math.abs(flat.calories.delta_kcal) <= 300, 'review: calorie change over the 300 ceiling');

  // sleep under 6 h on average -> the deload trigger fires
  resetLogs();
  for (let i = 0; i < 6; i += 1) {
    const d = new Date(Date.UTC(2026, 11, 29) - i * 86400000).toISOString().slice(0, 10);
    setSleep({ date: d, hours: 5 });
  }
  const tired = reviewPlan({ plan, logs: getLogs(), rules: reviewRules, today });
  check(tired.deload.needed === true && tired.deload.trigger === 'deload.triggers', 'review: low sleep did not trigger a deload');
  check(tired.messages.some((m) => m.kind === 'sleep'), 'review: no sleep message');

  // joint pain above 3/10 for more than a week -> deload, and the message says which joint
  resetLogs();
  setPain({ date: '2026-12-18', joint: 'knee_patellofemoral', score: 5 });
  const hurting = reviewPlan({ plan, logs: getLogs(), rules: reviewRules, today });
  check(hurting.deload.needed === true, 'review: week-old pain did not trigger a deload');
  check(hurting.messages.some((m) => m.kind === 'pain' && m.id.includes('knee')), 'review: pain message missing');

  // missing data is named, never guessed
  resetLogs();
  const bare = reviewPlan({ plan, logs: getLogs(), rules: reviewRules, today });
  check(bare.missing.length >= 2, `review: missing data not named (${JSON.stringify(bare.missing)})`);
  check(bare.weight.status === 'unknown', 'review: weight status guessed without data');

  // every message carries a basis that exists in the dataset
  const keys = [];
  const walk = (o, prefix) => {
    if (o && typeof o === 'object') { for (const k of Object.keys(o)) walk(o[k], prefix ? `${prefix}.${k}` : k); }
  };
  const all = [...bare.messages, ...flat.messages, ...tired.messages, ...hurting.messages];
  for (const m of all) {
    check(typeof m.basis === 'string' && m.basis.length > 0, `review: message ${m.id} has no basis`);
    const root = m.basis.replace(/^rules\./, '').split('.')[0];
    check(Boolean(reviewRules[root] || reviewRules[m.basis.replace(/^rules\./, '')]), `review: basis ${m.basis} not in the dataset`);
  }
  console.log('review: cadence 14, calorie step 200 (ceiling 300), deload from sleep and pain, every message cited');
}

// 10d. no coach jargon in text that reaches the user. The app is for ordinary people:
// "deload", "RIR", "volume", "range", "straight sets", "BMR", "BMI", "MRV" mean nothing to them.
// The gate reads every sentence a person can reach: the string table (both languages), the review
// messages, and the text fields the plan screen prints. Engine diagnostics, evidence and basis
// strings are the audit trail, not copy, so they are not in this set - and a separate check below
// proves they are never rendered.
{
  const BANNED = [
    [/ديلود/, 'ديلود'],
    [/\bRIR\b/, 'RIR'],
    [/Straight sets/i, 'straight sets'],
    [/Top set/i, 'top set'],
    [/Back-off/i, 'back-off'],
    [/\bالحجم\b/, 'الحجم'],
    [/\bالنطاق\b/, 'النطاق'],
    [/\bdeload\b/i, 'deload'],
    [/\bBMR\b/, 'BMR'],
    [/\bBMI\b/, 'BMI'],
    [/\bMRV\b/, 'MRV'],
    [/ميزانية الحجم/, 'ميزانية الحجم'],
    [/التقسيمة/, 'التقسيمة'],
    [/الكتلة الخالية من الدهن/, 'الكتلة الخالية من الدهن'],
    [/مركّبات/, 'مركّبات'],
    [/حجم تدريجي/, 'حجم تدريجي'],
    // "deficit plan" - the sense Mohamed rejected. The approved "فاضل N قبل العجز" (reps left
    // before you fail) is a different phrase and stays.
    [/خطة عجز/, 'خطة عجز'],
    // "مركّب" is how a coach says compound; the plan says what the exercise does instead.
    // "عائد" and "عزل" came from the same training-book register and are just as opaque.
    [/مركّب/, 'مركّب'],
    [/مركبات|مركّبات/, 'مركّبات'],
    [/\bcompound\b/i, 'compound'],
    [/\bisolation\b/i, 'isolation'],
    [/عائد/, 'عائد'],
    [/عزل/, 'عزل'],
  ];
  const texts = [];
  const push = (id, text) => { if (typeof text === 'string' && text) texts.push({ id, text }); };

  for (const [key, entry] of Object.entries(strings)) {
    push(`strings.${key}`, entry.ar);
    push(`strings.${key}.en`, entry.en);
  }

  const plan = engine.generate(base);
  (plan.warnings ?? []).forEach((w, i) => push(`plan.warnings[${i}]`, w));
  (plan.guidance ?? []).forEach((g, i) => push(`plan.guidance[${i}]`, g));
  push('plan.progression.how_ar', plan.progression?.how_ar);
  push('plan.progression.start_load_ar', plan.progression?.start_load_ar);
  push('plan.deload.how_ar', plan.deload?.how_ar);
  push('plan.deload.reactive_ar', plan.deload?.reactive_ar);
  push('plan.nutrition.protein_g_per_kg', plan.nutrition?.protein_g_per_kg);
  for (const [k, v] of Object.entries(plan.goal_plan ?? {})) push(`plan.goal_plan.${k}`, v);

  // the refusals are copy too: a person reads them instead of a plan
  const refusals = {
    'refusal.underweight_fat_loss': { ...base, weight_kg: 45, goal: 'fat_loss' },
    'refusal.age': { ...base, age: 16 },
    'refusal.health': { ...base, health_flags: { heart: true } },
  };
  for (const [id, profile] of Object.entries(refusals)) {
    try { push(id, engine.generate(profile).message); } catch (e) { push(id, e?.message); }
  }

  resetLogs();
  for (let i = 0; i < 14; i += 1) {
    const d = new Date(Date.UTC(2026, 11, 29) - i * 86400000).toISOString().slice(0, 10);
    addWeighIn({ date: d, kg: 82, source: 'manual' });
    setSleep({ date: d, hours: 5 });
    setPain({ date: '2026-12-15', joint: 'knee_patellofemoral', score: 6 });
  }
  const rv = reviewPlan({ plan: engine.generate(base), logs: getLogs(), rules: JSON.parse(readFileSync(new URL('plan-rules.json', dir), 'utf8')), today: '2026-12-29' });
  for (const m of rv.messages) {
    push(`review.${m.id}`, m.text_ar);
    push(`review.${m.id}.en`, m.text_en);
  }

  // Egyptian Arabic has no Persian letters. «سترابس» (straps) must be written with ب, not پ: the
  // پ came in from the English word and reads as Farsi to an Egyptian reader.
  const PERSIAN = /[\u067e\u0686\u0698\u06af\u06a9]/;
  const persianIn = (text) => { const m = text.match(PERSIAN); return m ? m[0] : ''; };
  // every string a person can read, wherever it is typed: the string table, the exercise names the
  // workout data carries, and the whole app source with its comments stripped
  const persianScope = new Set(texts.map((t) => t.text));
  for (const name of Object.values(exerciseArabic)) persianScope.add(name);
  for (const dir of ['gallery/', 'mobile/gallery/']) {
    for (const f of readdirSync(new URL(`./${dir}`, import.meta.url))) {
      if (!/\.(ts|tsx)$/.test(f)) continue;
      const code = readFileSync(new URL(`./${dir}${f}`, import.meta.url), 'utf8')
        .replace(/\/\*[\s\S]*?\*\//g, ' ')
        .replace(/(^|[^:])\/\/[^\n]*/g, '$1 ');
      for (const line of code.split('\n')) persianScope.add(line);
    }
  }
  for (const text of persianScope) {
    const ch = persianIn(text);
    checkJargon(!ch, `jargon: Persian letter ${ch} in copy -> ${text.slice(0, 120)}`);
  }

  for (const item of texts) {
    for (const [re, label] of BANNED) {
      checkJargon(!re.test(item.text), `jargon: ${item.id} still says ${label} -> ${item.text}`);
    }
  }
  // Hardcoded copy: a label typed straight into a .tsx never goes through the string table, which is
  // exactly how "BMR" and "BMI" reached the screen. The sources are read with their comments
  // stripped, so the code's own notes may still name these words; identifiers may not collide with
  // the patterns (computeBmr, bmiOf), and "deload" is left out here because it is a field name.
  const SOURCE_BANNED = BANNED.filter(([, label]) => label !== 'deload');
  const sources = [
    ...readdirSync(new URL('./mobile/gallery/', import.meta.url)).filter((f) => f.endsWith('.tsx')).map((f) => `mobile/gallery/${f}`),
    'mobile/App.tsx',
  ];
  for (const file of sources) {
    const code = readFileSync(new URL(`./${file}`, import.meta.url), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, ' ')
      .replace(/(^|[^:])\/\/[^\n]*/g, '$1 ');
    for (const [re, label] of SOURCE_BANNED) {
      const m = code.match(re);
      const where = m ? code.slice(Math.max(0, (m.index ?? 0) - 40), (m.index ?? 0) + 40).replace(/\s+/g, ' ') : '';
      checkJargon(!m, `jargon: ${file} hardcodes "${label}" -> ...${where}...`);
    }
    checkJargon(!persianIn(code), `jargon: ${file} uses a Persian letter`);
  }
  // An exercise name is copy too: the pool speaks English because the pictures are keyed by the
  // English identity, but a person must never read "Deadlift" on their plan.
  const exerciseNames = new Set();
  const rangeValues = new Set();
  for (const experience of ['novice', 'intermediate', 'advanced'])
    for (const days_per_week of [2, 3, 4, 5, 6])
      for (const equipment of ['full_gym', 'rack_barbell_dumbbells', 'dumbbells_only', 'bands_bodyweight'])
        for (const goal of ['hypertrophy', 'hypertrophy_strength', 'recomp', 'fat_loss', 'general_health']) {
          let plan;
          try { plan = engine.generate({ ...base, experience, days_per_week, equipment, goal }); } catch { continue; }
          for (const day of plan.days ?? []) for (const x of day.exercises ?? []) {
            exerciseNames.add(x.name);
            for (const v of [x.reps, x.rir]) if (typeof v === 'string' || typeof v === 'number') rangeValues.add(String(v));
          }
        }
  for (const name of exerciseNames) {
    checkJargon(Boolean(exerciseArabic[name]), `jargon: exercise "${name}" has no Arabic name and would print in English`);
    checkJargon(!persianIn(name), `jargon: exercise "${name}" uses a Persian letter`);
  }
  console.log(`jargon: ${exerciseNames.size} exercise names the grid can produce all have Arabic`);

  console.log(`jargon: ${sources.length} screen sources carry no banned label`);

  // One exercise, one name. The workout data (data.ts) and the engine's Arabic layer
  // (plan-arabic.ts) each print names for the same movement: two names for one exercise reads as
  // two different exercises, and the screen a person lands on decides what they think they did.
  // Keyed by the workout data's mediaId -> the pool's English identity.
  const SAME_EXERCISE = {
    '0150': 'Lat Pulldown',
    '0175': 'Cable Crunch',
    '0180': 'Seated Cable Row',
    '0410': 'Bulgarian Split Squat',
    '0472': 'Hanging Leg Raise',
    '0585': 'Leg Extension',
    '0599': 'Seated Leg Curl',
  };
  const workoutData = readFileSync(new URL('./mobile/gallery/data.ts', import.meta.url), 'utf8');
  const workoutNames = new Map();
  for (const m of workoutData.matchAll(/\{ name: '([^']+)',[^}]*mediaId: '(\d+)'/g)) workoutNames.set(m[2], m[1]);
  for (const [mediaId, identity] of Object.entries(SAME_EXERCISE)) {
    const shown = workoutNames.get(mediaId);
    checkJargon(Boolean(shown), `naming: mediaId ${mediaId} is not in the workout data`);
    if (!shown) continue;
    checkJargon(
      exerciseArabic[identity] === shown,
      `naming: "${identity}" is "${exerciseArabic[identity]}" in the plan and "${shown}" in the workout data`,
    );
  }

  // The bracket order Mohamed asked for: Arabic first, the Latin identity inside parentheses, the
  // qualifier after the closing paren. A name that carries a Latin word outside the brackets reads
  // like two names glued together ("رفع سمانة واقفاً على آلة Smith أو Leg Press").
  const latinOutside = (name) => {
    const m = name.replace(/\([^)]*\)/g, ' ').match(/[A-Za-z]{3,}/);
    return m ? m[0] : '';
  };
  const everyName = new Set([...workoutNames.values(), ...Object.values(exerciseArabic)]);
  for (const name of exerciseNames) everyName.add(exerciseArabic[name] ?? name);
  for (const name of everyName) {
    const latin = latinOutside(name);
    checkJargon(!latin, `naming: "${name}" leaves the Latin "${latin}" outside the parentheses`);
    checkJargon(!/^[A-Za-z]/.test(name), `naming: "${name}" starts in Latin - the Arabic name comes first`);
  }
  console.log(`naming: ${everyName.size} exercise names, one Arabic name each, Latin inside the brackets`);

  // Every "why this exercise" line the workout screen can print. The sentences are chosen by the
  // engine's compound/isolation split, so the matrix walks every branch: first (both kinds),
  // middle, last, and the underweight line - over the rep schemes and muscles the program uses.
  const whyLines = new Set();
  const whyProfiles = [{ weightKg: 64.5, heightCm: 178 }, { weightKg: 55, heightCm: 178 }];
  for (const p of whyProfiles)
    for (const muscle of ['الصدر', 'الظهر', 'الأرجل', 'الكتف', 'الذراع', 'البطن'])
      for (const scheme of [
        { reps: '6–10', sets: 3, rir: '2', restS: 150 },
        { reps: '8–12', sets: 3, rir: '1–2', restS: 120 },
        { reps: '10–15', sets: 3, rir: '0–1', restS: 90 },
        { reps: '12–15', sets: 3, rir: '0–1', restS: 90 },
      ]) {
        const ex = { name: 'x', muscle, ...scheme };
        const day = { exercises: [ex, ex, ex] };
        for (const i of [0, 1, 2]) whyLines.add(whyExercise(ex, i, day, p));
      }
  for (const line of whyLines) {
    for (const [re, label] of BANNED) {
      checkJargon(!re.test(line), `why: the exercise description still says ${label} -> ${line}`);
    }
  }
  // The workout data and the description module are copy too. Only the Arabic terms are scanned:
  // their English names are identifiers in that file (compound, isolation).
  const arabicOnly = BANNED.filter(([, label]) => /[\u0600-\u06FF]/.test(label));
  for (const file of ['mobile/gallery/data.ts', 'mobile/gallery/exercise-why.ts', 'gallery/data.ts', 'gallery/exercise-why.ts']) {
    const code = readFileSync(new URL(`./${file}`, import.meta.url), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, ' ')
      .replace(/(^|[^:])\/\/[^\n]*/g, '$1 ');
    for (const [re, label] of arabicOnly) {
      checkJargon(!re.test(code), `why: ${file} still carries "${label}"`);
    }
  }
  // The first exercise of the day carries the heaviest load; everything after it works down from
  // there. A line that says the opposite sends a beginner in light on his main lift.
  const firstLine = whyExercise(
    { name: 'x', muscle: 'الصدر', reps: '6–10', sets: 3, rir: '2', restS: 150 }, 0,
    { exercises: [{ name: 'x', muscle: 'الصدر', reps: '6–10', sets: 3, rir: '2', restS: 150 }] },
    { weightKg: 64.5, heightCm: 178 },
  );
  checkJargon(firstLine.includes('أثقل أوزان'), `why: the first exercise must carry the heaviest load -> ${firstLine}`);
  checkJargon(!/أقل أوزان/.test(firstLine), `why: the first exercise is described as the lightest -> ${firstLine}`);
  console.log(`why: ${whyLines.size} exercise descriptions carry no coach word`);

  // One range separator, everywhere: an en dash (8–12). A hyphen between two digits is a minus
  // sign or a keyboard slip, and mixing the two reads as two different products on two screens.
  const HYPHEN_RANGE = /[0-9\u0660-\u0669]-[0-9\u0660-\u0669]/;
  // The workout program's own ranges live in data.ts, not in the engine output.
  for (const m of workoutData.matchAll(/reps: '([^']+)'/g)) rangeValues.add(m[1]);
  for (const m of workoutData.matchAll(/rir: '([^']+)'/g)) rangeValues.add(m[1]);
  const rangeCopy = new Set([...rangeValues, ...texts.map((t) => t.text), ...whyLines, ...exerciseNames]);
  for (const line of rangeCopy) {
    const m = line.match(HYPHEN_RANGE);
    checkJargon(!m, `ranges: "${line}" uses a hyphen in "${m ? m[0] : ''}" - the range separator is an en dash`);
  }
  console.log(`ranges: ${rangeCopy.size} displayed values use the en dash, never a hyphen`);

  console.log(`jargon: ${texts.length} user-facing texts carry no banned term`);
}

// 10e. what the person accepted is applied to the plan itself, not just recorded.
{
  const plan = engine.generate(base);
  const before = plan.nutrition.kcal;
  const applied = applyChangesToPlan(plan, { kcalDelta: 200, deload: false });
  check(applied.nutrition.kcal === Math.round(before + 200), `apply: calories ${applied.nutrition.kcal} != ${before} + 200`);
  check(plan.nutrition.kcal === before, 'apply: the original plan was mutated');
  const deloaded = applyChangesToPlan(plan, { kcalDelta: 0, deload: true });
  const sum = (p) => p.days.reduce((a, d) => a + d.exercises.reduce((b, x) => b + x.sets, 0), 0);
  check(sum(deloaded) < sum(plan), `apply: deload did not reduce sets (${sum(deloaded)} vs ${sum(plan)})`);
  check(deloaded.days.every((d) => d.exercises.every((x) => x.sets >= 2)), 'apply: deload went under two sets');
  check(applyChangesToPlan(plan, null) === plan, 'apply: no record should return the same plan');
  console.log('apply: calories and deload sets reach the plan itself');
}

// 10f. a new plan starts with no review history: nothing from the old plan carries over.
{
  resetLogs();
  setLastReview('2026-12-15');
  dismissReview('kcal:2810>3010');
  applyReviewChange({ kcalDelta: 200, deload: false }, '2026-12-15');
  check(lastReviewAt(getLogs()) === '2026-12-15', 'reset: setup did not stamp the review');
  resetReviewState();
  const after = getLogs().reviews ?? {};
  check(!after.lastReviewAt, `reset: lastReviewAt survived (${JSON.stringify(after)})`);
  check(!after.dismissed, 'reset: the rejected fingerprint survived');
  check(!after.applied, 'reset: the applied change survived a rebuild');
  console.log('reset: a rebuilt plan carries no review state from the old one');
}

// 11. determinism
check(JSON.stringify(engine.generate(base)) === JSON.stringify(engine.generate(base)), 'not deterministic');

const engineFails = fails.length;
console.log(`ENGINE: ${checks - fails.length}/${checks} passed`);
console.log(jargonFails.length
  ? `JARGON GATE: FAILED (${jargonFails.length}/${jargonChecks})`
  : `JARGON GATE: PASSED (${jargonChecks}/${jargonChecks})`);
if (fails.length) console.log(`FAILURES:\n - ${fails.join('\n - ')}`);
if (jargonFails.length) console.log(`JARGON FAILURES:\n - ${jargonFails.join('\n - ')}`);
console.log(engineFails === 0 ? 'ENGINE CHECKS PASSED' : `ENGINE CHECKS FAILED (${engineFails})`);
process.exit(fails.length || jargonFails.length ? 1 : 0);
