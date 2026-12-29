/**
 * The weight reminder's words.
 *
 * One question every 14 days when he has not weighed himself, asked the way the
 * rest of the app talks, not as an automated notice. Kept beside the water strings
 * and out of strings.ts, which is shared and edited elsewhere.
 */

export type WeightLang = 'ar' | 'en';

type Entry = { ar: string; en: string };

/** What the notification says: a question, not a task. */
export const weightReminderBodies: Entry[] = [
  { ar: 'آخر مرة وزنت امتى؟', en: 'When did you last weigh yourself?' },
  { ar: 'وزنك اتغير ولا لسه ثابت؟', en: 'Has your weight moved, or is it still the same?' },
];

export const weightReminderTitle: Entry = { ar: 'الوزن', en: 'Weight' };

/** The switch's label in حسابي, until strings.ts carries it. */
export const notifyKindLabel = (lang: WeightLang, kind: string): string | null => {
  if (kind !== 'weight') return null;
  return lang === 'ar' ? 'تذكير الوزن' : 'Weight reminder';
};
