/**
 * One digit system for the whole app.
 *
 * Bulker renders Latin digits (0-9) everywhere: weights and decimals (62.5),
 * timers (01:30), counters and tabular figures all align cleanly in columns,
 * and Alan Sans' tabular numerals are drawn for them. Arabic-Indic digits
 * break column alignment on counters and mix badly with "62.5".
 *
 * To switch the whole app to Arabic-Indic (0123...), change DIGIT_SYSTEM to
 * 'arabic'. Nothing else needs to change: every number on screen goes through
 * num().
 */
export type DigitSystem = 'latin' | 'arabic';

export const DIGIT_SYSTEM: DigitSystem = 'latin';

const ARABIC = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

/** Format any number or numeric string in the app's digit system. */
export function num(value: number | string): string {
  const s = String(value);
  if (DIGIT_SYSTEM === 'latin') return s;
  return s.replace(/[0-9]/g, (d) => ARABIC[Number(d)]);
}

/** 12480 -> "12,480". Every whole number shown in the UI goes through this. */
export function formatInt(value: number | string): string {
  const n = typeof value === 'string' ? Number(String(value).replace(/[^0-9.-]/g, '')) : value;
  if (Number.isNaN(n)) return num(value);
  return num(n.toLocaleString('en-US', { maximumFractionDigits: 2, useGrouping: true }));
}

/** 90 -> "01:30" */
export function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const s = totalSeconds % 60;
  return num(`${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`);
}

/** "2026-12-29" -> "29/12" in Arabic, "12/29" in English; anything else passes through. */
export function formatDate(iso: string, lang: 'ar' | 'en' = 'ar'): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso));
  if (!m) return num(iso);
  return lang === 'ar' ? `${num(m[3])}/${num(m[2])}` : `${num(m[2])}/${num(m[3])}`;
}

/** 62.5 -> "62.5 كجم" */
export function formatMeasure(value: number | string, unit: string): string {
  return `${num(value)} ${unit}`;
}

/**
 * A counted noun, in the form Arabic actually uses after a number.
 *
 * Arabic has no single plural: 1 is singular, 2 is a dual, 3-10 take the plural, and 11
 * and up go back to a singular. A sentence that says "72 مجموعات" is wrong to anyone who
 * speaks the language, so every counted noun in the app goes through here with the number
 * itself. A noun fixed in the copy can only be right for one band of numbers.
 */
export type CountKind =
  | 'kcal' | 'kcalLeft' | 'kcalEaten'
  | 'sets' | 'reps' | 'days' | 'weeks' | 'minutes' | 'hours' | 'nights'
  | 'meals' | 'glasses' | 'exercises' | 'sessions'
  | 'entries' | 'readings' | 'records' | 'typesBlocked' | 'steps' | 'months';

const COUNT_AR: Record<CountKind, [string, string, string, string]> = {
  //                          one             two                 3-10        11+
  kcal: ['سعرة', 'سعرتين', 'سعرات', 'سعرة'],
  kcalLeft: ['سعرة فاضلة', 'سعرتين فاضلتين', 'سعرات فاضلة', 'سعرة فاضلة'],
  kcalEaten: ['سعرة اتاكلت', 'سعرتين اتاكلت', 'سعرات اتاكلت', 'سعرة اتاكلت'],
  sets: ['مجموعة', 'مجموعتين', 'مجموعات', 'مجموعة'],
  reps: ['تكرار', 'تكرارين', 'تكرارات', 'تكرار'],
  days: ['يوم', 'يومين', 'أيام', 'يوم'],
  weeks: ['أسبوع', 'أسبوعين', 'أسابيع', 'أسبوع'],
  minutes: ['دقيقة', 'دقيقتين', 'دقايق', 'دقيقة'],
  hours: ['ساعة', 'ساعتين', 'ساعات', 'ساعة'],
  nights: ['ليلة', 'ليلتين', 'ليالي', 'ليلة'],
  meals: ['وجبة', 'وجبتين', 'وجبات', 'وجبة'],
  glasses: ['جزء', 'جزئين', 'أجزاء', 'جزء'],
  exercises: ['تمرين', 'تمرينين', 'تمارين', 'تمرين'],
  sessions: ['جلسة', 'جلستين', 'جلسات', 'جلسة'],
  entries: ['تسجيل', 'تسجيلين', 'تسجيلات', 'تسجيل'],
  readings: ['قياس متسجل', 'قياسين متسجلين', 'قياسات متسجلة', 'قياس متسجل'],
  records: ['سجل', 'سجلين', 'سجلات', 'سجل'],
  /* the adjective rides in the noun: «أنواع مش مسموحة» and «نوع مش مسموح» cannot
     share one ending, so the whole phrase is the counted unit */
  typesBlocked: ['نوع مش مسموح', 'نوعين مش مسموحين', 'أنواع مش مسموحة', 'نوع مش مسموح'],
  steps: ['خطوة', 'خطوتين', 'خطوات', 'خطوة'],
  months: ['شهر', 'شهرين', 'شهور', 'شهر'],
};

const COUNT_EN: Record<CountKind, [string, string]> = {
  kcal: ['kcal', 'kcal'], kcalLeft: ['kcal left', 'kcal left'], kcalEaten: ['kcal eaten', 'kcal eaten'],
  sets: ['set', 'sets'], reps: ['rep', 'reps'], days: ['day', 'days'], weeks: ['week', 'weeks'],
  minutes: ['min', 'min'], hours: ['hour', 'hours'], nights: ['night', 'nights'],
  meals: ['meal', 'meals'], glasses: ['glass', 'glasses'], exercises: ['exercise', 'exercises'],
  sessions: ['session', 'sessions'],
  entries: ['entry', 'entries'],
  readings: ['reading logged', 'readings logged'],
  records: ['record', 'records'],
  typesBlocked: ['type not allowed', 'types not allowed'],
  steps: ['step', 'steps'],
  months: ['month', 'months'],
};

/** countUnit('ar', 72, 'sets') -> "مجموعة"; countUnit('ar', 6, 'sets') -> "مجموعات". */
export function countUnit(lang: 'ar' | 'en', value: number, kind: CountKind): string {
  const n = Math.abs(value);
  if (lang === 'en') return COUNT_EN[kind][n === 1 ? 0 : 1];
  const forms = COUNT_AR[kind];
  if (!Number.isInteger(n)) return forms[3];
  if (n === 1) return forms[0];
  if (n === 2) return forms[1];
  if (n >= 3 && n <= 10) return forms[2];
  return forms[3];
}

/** 0.72 -> "72%" */
export function formatPercent(ratio: number): string {
  return `${num(Math.round(ratio * 100))}%`;
}

/** 4 -> "4 من 7" */
export function formatRatio(done: number, total: number): string {
  return `${num(done)} من ${num(total)}`;
}

// A ratio reads left-to-right even inside an RTL sentence: the numbers are a
// math expression, not Arabic words. The isolates stop the bidi algorithm
// reordering it, so every ratio in the library reads the same way.
export function ratioIsolate(done: string, total: string, unit?: string): string {
  return `\u2066${done} / ${total}\u2069${unit ? ' ' + unit : ''}`;
}

// A rep range is one LTR run for the same reason: inside an Arabic sentence the
// bidi algorithm splits "8-10" at the hyphen and prints it as "10-8".
export function rangeIsolate(lo: string | number, hi: string | number): string {
  return `\u2066${num(lo)}\u2013${num(hi)}\u2069`;
}

/** "8-10" or "10" as one LTR run, so a rep range never flips or loses its top end. */
export function repsIsolate(reps: string): string {
  const parts = String(reps).split(/[-–—]/);
  return parts.length > 1 ? rangeIsolate(parts[0].trim(), parts[1].trim()) : `\u2066${num(parts[0].trim())}\u2069`;
}

/** Any short latin/digit run as one isolated unit, e.g. a RIR range "1–2". */
export function ltrRun(value: string | number): string {
  return `\u2066${num(String(value))}\u2069`;
}
