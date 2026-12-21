/**
 * One digit system for the whole app.
 *
 * Bulker renders Latin digits (0-9) everywhere: weights and decimals (62.5),
 * timers (01:30), counters and tabular figures all align cleanly in columns,
 * and Alan Sans' tabular numerals are drawn for them. Arabic-Indic digits
 * break column alignment on counters and mix badly with "62.5".
 *
 * To switch the whole app to Arabic-Indic (٠١٢٣...), change DIGIT_SYSTEM to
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

/** 62.5 -> "62.5 كجم" */
export function formatMeasure(value: number | string, unit: string): string {
  return `${num(value)} ${unit}`;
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
  return `\u2066${num(lo)}-${num(hi)}\u2069`;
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
