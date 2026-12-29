/**
 * The water reminders' own words.
 *
 * Kept out of strings.ts on purpose: that file is shared by every screen and is
 * being edited elsewhere. These are the seven bodies محمد wrote for the water
 * reminders, used as they are, one per reminder in turn, so a day's reminders do
 * not repeat the same sentence seven times.
 *
 * Arabic is the source (his wording); the English is a translation of the same
 * meaning, like the rest of the app.
 */

export type WaterLang = 'ar' | 'en';

type Entry = { ar: string; en: string };

/** The seven bodies, in the order he wrote them. */
export const waterReminderBodies: Entry[] = [
  { ar: 'خدلك رشفة — انت مش عطشان؟ جسمك برضه محتاج مياه.', en: 'Take a sip — not thirsty? Your body still needs water.' },
  { ar: 'استراحة مياه — إيه رأيك تفصل شوية وتشرب مياه؟', en: 'Water break — how about stepping away for a moment and drinking some water?' },
  { ar: 'روق على نفسك — خلي كوباية المياه جنبك وافتكر تشرب منها.', en: 'Ease up — keep a glass of water next to you and remember to drink from it.' },
  { ar: 'رشفة كده — حتى لو مش حاسس بالعطش، اشرب شوية مياه.', en: 'Just a sip — even when you do not feel thirsty, drink some water.' },
  { ar: 'وقت الترطيب — خدلك بريك صغير مع كوباية مياه.', en: 'Hydration time — take a short break with a glass of water.' },
  { ar: 'لسه في وقت — خلي شرب المياه جزء من يومك.', en: 'Still time — make drinking water part of your day.' },
  { ar: 'بينا رشفة — إيه رأيك تاخد رشفات مياه دلوقتي؟', en: 'A sip together — how about a few sips of water right now?' },
];

/** The title on the notification itself. */
export const waterReminderTitle: Entry = { ar: 'مية', en: 'Water' };

/** The one line under the water switch in حسابي, so the day's times are visible. */
/** «من 8:00 لـ22:00», and whether that came from his own sleep or is the default. */
export const waterWindowLine = (lang: WaterLang, window: { startMinute: number; endMinute: number; source: 'sleep' | 'default' }, clock: (minute: number) => string): string => {
  const from = clock(window.startMinute);
  const to = clock(window.endMinute);
  if (lang === 'ar') {
    return window.source === 'sleep' ? `من ${from} لـ${to}، حسب نومك` : `من ${from} لـ${to}`;
  }
  return window.source === 'sleep' ? `${from} to ${to}, around your sleep` : `${from} to ${to}`;
};

export const waterPlanLine = (lang: WaterLang, state: { reachedGoal: boolean; times: Date[] }, clock: (at: Date) => string, max = 6): string => {
  if (state.reachedGoal) {
    return lang === 'ar'
      ? 'مواعيد النهاردة: خلصت احتياجك من المياه، والتذكيرات وقفت لحد بكرة.'
      : "Today's times: you hit your water goal, so reminders are off until tomorrow.";
  }
  if (state.times.length === 0) {
    return lang === 'ar' ? 'مواعيد النهاردة: مفيش تذكيرات باقية النهاردة.' : "Today's times: no reminders left today.";
  }
  const shown = state.times.slice(0, max).map(clock);
  const more = state.times.length - shown.length;
  const list = more > 0 ? `${shown.join(' · ')} ${lang === 'ar' ? `و${more} كمان` : `+${more}`}` : shown.join(' · ');
  return lang === 'ar' ? `مواعيد النهاردة (${state.times.length}): ${list}` : `Today (${state.times.length}): ${list}`;
};
