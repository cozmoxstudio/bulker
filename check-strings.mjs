/**
 * Every key a screen asks for must exist, in both languages.
 *
 * The merge shipped nine keys that only one branch had: the screens asked for
 * them, strings.ts did not have them, and the app died at runtime with
 * "Cannot read properties of undefined (reading 'ar')" on a key nobody had
 * counted. A bundle that compiles is not a bundle that runs, and this is the
 * cheapest possible way to know the difference.
 *
 * What it does: reads the keys defined in mobile/lib/i18n/strings.ts, scans every
 * .ts/.tsx under mobile/ and gallery/ for the ways a key is looked up, and fails
 * on any key that is asked for and not defined, or defined without both ar and en.
 *
 * Keys built at runtime (a template literal, a ternary inside the call) cannot be
 * checked statically; those calls are counted and reported, not guessed at.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const STRINGS = 'mobile/lib/i18n/strings.ts';
const ROOTS = ['mobile', 'gallery'];

/* ---- the keys that exist ---- */
const source = readFileSync(STRINGS, 'utf8');
const defined = new Map();
/* an entry runs from its key to the line that closes it, so a wrapped object with
   ar and en on separate lines is read whole instead of as an empty body */
const sourceLines = source.split('\n');
for (let i = 0; i < sourceLines.length; i += 1) {
  const open = sourceLines[i].match(/^\s*'([a-zA-Z0-9_.]+)':\s*\{(.*)$/);
  if (!open) continue;
  let body = open[2];
  let j = i;
  while (!/\}\s*,?\s*$/.test(sourceLines[j]) && j < sourceLines.length - 1) {
    j += 1;
    body += ' ' + sourceLines[j];
  }
  const arText = (body.match(/\bar:\s*'([^']*)'/) || body.match(/\bar:\s*"([^"]*)"/) || [])[1] ?? '';
  defined.set(open[1], { ar: /\bar:\s*['"`]/.test(body), en: /\ben:\s*['"`]/.test(body), arText });
}

/* ---- the keys that are asked for ---- */
const files = [];
const walk = (dir) => {
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === 'dist' || entry === 'android' || entry === 'ios') continue;
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) walk(full);
    else if (/\.(ts|tsx)$/.test(entry) && full !== STRINGS) files.push(full);
  }
};
for (const root of ROOTS) {
  try {
    walk(root);
  } catch {
    // a tree that is not there has no keys
  }
}

const CALLS = [
  /\btr\(\s*[A-Za-z_$][\w$]*\s*,\s*'([a-zA-Z0-9_.]+)'/g,
  /\bt\(\s*[A-Za-z_$][\w$]*\s*,\s*'([a-zA-Z0-9_.]+)'/g,
  /\bp\.get\(\s*[A-Za-z_$][\w$]*\s*,\s*'([a-zA-Z0-9_.]+)'/g,
];

const used = new Map(); // key -> first file:line that asks for it
let dynamic = 0;
for (const file of files) {
  const text = readFileSync(file, 'utf8');
  const lines = text.split('\n');
  lines.forEach((line, i) => {
    for (const re of CALLS) {
      re.lastIndex = 0;
      for (const m of line.matchAll(re)) {
        if (!used.has(m[1])) used.set(m[1], `${file}:${i + 1}`);
      }
    }
    /* a lookup whose key is not a plain literal: counted, never guessed */
    if (/\btr\(\s*[A-Za-z_$][\w$]*\s*,\s*[^')\s]/.test(line) || /\bp\.get\(\s*[A-Za-z_$][\w$]*\s*,\s*[^')\s]/.test(line)) dynamic += 1;
  });
}

/* ---- the verdict ---- */
const missing = [...used.keys()].filter((k) => !defined.has(k)).sort();
const half = [...defined.entries()].filter(([, v]) => !v.ar || !v.en).map(([k]) => k).sort();

const lines = [];
lines.push(`strings: ${defined.size} keys defined in ${STRINGS}`);
lines.push(`strings: ${used.size} keys asked for across ${files.length} files (${dynamic} call sites with a computed key, not checked)`);
if (missing.length) {
  lines.push(`strings: ${missing.length} MISSING`);
  for (const key of missing) lines.push(`  MISSING ${key}  <- ${used.get(key)}`);
}
if (half.length) {
  lines.push(`strings: ${half.length} defined without both languages`);
  for (const key of half) lines.push(`  HALF ${key}`);
}
/*
 * A number glued to a fixed noun.
 *
 * «6 تمرين» was on the workout chip while the language has a dual and a plural:
 * 3-10 take تمارين, 11 and up go back to تمرين. A noun written into the copy can
 * only be right for one band of numbers, so any sentence that counts something
 * must take its noun from countUnit() as {unit}. This flags the ones that do not.
 */
const COUNTED = ['تمرين', 'مجموع', 'يوم', 'أسبوع', 'ساعة', 'دقيقة', 'وجبة', 'كوب', 'جزء',
  'قياس', 'سجل', 'نوع', 'تسجيل', 'خطوة', 'شهر', 'ليلة', 'جلسة', 'تكرار', 'سعرة'];
const glued = [];
for (const [key, v] of defined) {
  const text = v.arText ?? '';
  if (!text.includes('{n}') || text.includes('{unit}')) continue;
  const m = text.match(/\{n\}\s+([^\s{،.,)]+)/);
  if (!m) continue;
  if (COUNTED.some((noun) => m[1].startsWith(noun))) glued.push(`${key}  «${m[1]}»`);
}
if (glued.length) {
  lines.push(`strings: ${glued.length} counts with a fixed noun (use {unit} + countUnit)`);
  for (const g of glued.sort()) lines.push(`  PLURAL ${g}`);
}

const ok = missing.length === 0 && half.length === 0 && glued.length === 0;
lines.push(ok ? 'STRINGS GATE: PASSED' : 'STRINGS GATE: FAILED');
console.log(lines.join('\n'));
process.exit(ok ? 0 : 1);
