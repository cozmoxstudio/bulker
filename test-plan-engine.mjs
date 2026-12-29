/**
 * Plan-engine checks. Run: node --experimental-strip-types test-plan-engine.mjs
 *
 * The grid is the contract: every ordinary profile must produce a plan or a readable refusal,
 * never an internal error, and no session may exceed its cap.
 */
import { readFileSync } from 'node:fs';
import { makeEngine } from './gallery/plan-engine.ts';

const dir = new URL('./gallery/', import.meta.url);
const rules = JSON.parse(readFileSync(new URL('plan-rules.json', dir), 'utf8'));
const pool = JSON.parse(readFileSync(new URL('plan-pool.json', dir), 'utf8'));
const engine = makeEngine(rules, pool);

const base = { sex: 'male', age: 30, height_cm: 178, weight_kg: 80, experience: 'intermediate',
  days_per_week: 4, equipment: 'full_gym', goal: 'hypertrophy', activity_level: 'moderate',
  session_minutes: 70, injuries: [] };
const tiers = ['full_gym', 'rack_barbell_dumbbells', 'dumbbells_only', 'bands_bodyweight'];
const fails = [];
const check = (c, m) => { if (!c) fails.push(m); };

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

// 2. age 60+ rules
const old = engine.generate({ ...base, age: 66 });
check(old.status === 'ok', 'age 66: no plan');
if (old.status === 'ok') {
  const w = 80;
  check(old.nutrition.protein_g >= 1.2 * w && old.nutrition.protein_g <= 1.6 * w, `age 66: protein ${old.nutrition.protein_g} outside 1.2-1.6 g/kg`);
  check(old.power_sets_added === old.days.length, `age 66: power work in ${old.power_sets_added}/${old.days.length}`);
  check(old.days.every((d) => d.exercises[0]?.power === true), 'age 66: power work is not first');
  check(old.days.every((d) => d.exercises.every((x) => x.sets <= 3)), 'age 66: more than 3 sets on an exercise');
  console.log(`age 66: protein ${old.nutrition.protein_g}g, power ${old.power_sets_added}/${old.days.length}`);
}

// 3. nutrition sized by fat mass
for (const weight_kg of [80, 110]) {
  const out = engine.generate({ ...base, weight_kg, goal: 'fat_loss' });
  check(out.status === 'ok', `fat loss ${weight_kg}kg: ${out.status}`);
  if (out.status === 'ok') {
    const n = out.nutrition;
    check(Math.abs(n.surplus_pct) <= 25.01, `${weight_kg}kg: deficit ${n.surplus_pct}% over 25%`);
    check(n.kcal >= n.ree, `${weight_kg}kg: kcal under REE`);
    console.log(`${weight_kg}kg fat loss: bf ${n.body_fat_pct}%, protein ${n.protein_g}g (${(n.protein_g / weight_kg).toFixed(2)} g/kg), deficit ${Math.abs(n.surplus_pct)}%`);
  }
}

// 4. injuries filter instead of refusing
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

// 5. determinism
check(JSON.stringify(engine.generate(base)) === JSON.stringify(engine.generate(base)), 'not deterministic');

console.log(fails.length ? `FAILURES:\n - ${fails.join('\n - ')}` : 'ALL CHECKS PASSED');
process.exit(fails.length ? 1 : 0);
