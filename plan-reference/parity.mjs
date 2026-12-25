/**
 * The TypeScript engine against the Python reference, cell by cell.
 *
 *   python3 parity.py > python.json
 *   node parity.mjs python.json
 *
 * Numbers are compared by value (6.0 and 6 are the same plan), strings exactly,
 * arrays in order, objects key by key. Any difference is printed with its path.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { makeEngine } from '../gallery/plan-engine.ts';

const here = dirname(fileURLToPath(import.meta.url));
const rules = JSON.parse(readFileSync(join(here, '../gallery/plan-rules.json'), 'utf8'));
const pool = JSON.parse(readFileSync(join(here, '../gallery/plan-pool.json'), 'utf8'));
const py = JSON.parse(readFileSync(process.argv[2] ?? join(here, 'python.json'), 'utf8'));
const engine = makeEngine(rules, pool);

const base = {
  id: 'B_fullgym_intermediate', sex: 'male', age: 23, height_cm: 178, weight_kg: 64.5,
  experience: 'intermediate', days_per_week: 4, equipment: 'full_gym', goal: 'hypertrophy',
  activity_level: 'moderate', session_minutes: 70, injuries: [],
};
const grid = [];
for (const experience of ['novice', 'intermediate', 'advanced'])
  for (const days of [2, 3, 4, 5, 6])
    for (const tier of engine.tiers)
      for (const minutes of [30, 45, 60, 70, 90])
        grid.push({ ...base, experience, days_per_week: days, equipment: tier, session_minutes: minutes });

const ts = {
  profiles: py.profiles.map((p) => engine.generate(p.profile)),
  refusals: py.refusals.map((p) => engine.generate(p.profile)),
  grid: grid.map((p) => engine.generate(p)),
};

const diffs = [];
const walk = (a, b, path) => {
  if (typeof a === 'boolean' || typeof b === 'boolean') {
    if (a !== b) diffs.push([path, a, b]);
    return;
  }
  if (typeof a === 'number' && typeof b === 'number') {
    if (Math.abs(a - b) > 1e-9) diffs.push([path, a, b]);
    return;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) diffs.push([`${path}.length`, a.length, b.length]);
    a.forEach((v, i) => walk(v, b[i], `${path}[${i}]`));
    return;
  }
  if (a && b && typeof a === 'object' && typeof b === 'object') {
    for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) walk(a[k], b[k], `${path}/${k}`);
    return;
  }
  if (a !== b) diffs.push([path, a, b]);
};
for (const section of ['profiles', 'refusals', 'grid']) walk(py[section], ts[section], section);

const ok = ts.grid.filter((r) => r.status === 'ok').length;
console.log(`combinations compared: ${ts.grid.length}`);
console.log(`  ok: ${ok}  no_plan: ${ts.grid.filter((r) => r.status === 'no_plan').length}  needs_input: ${ts.grid.filter((r) => r.status === 'needs_input').length}`);
console.log(`  internal_error: ${ts.grid.filter((r) => r.status === 'internal_error').length}`);
console.log(`differences: ${diffs.length}`);
diffs.slice(0, 25).forEach((d) => console.log('  ', d.join(' | ')));
process.exit(diffs.length ? 1 : 0);
