/**
 * The app's own words, in both languages.
 *
 * Every string the chrome uses lives here, keyed by what it is, so a screen never
 * holds a sentence. Arabic is the source language — the copy was written in it —
 * and English is a translation of the same meaning, not a separate voice.
 *
 * Numbers stay Latin in both languages (see format.ts): a count is a count.
 */

export type Lang = 'ar' | 'en';

type Entry = { ar: string; en: string };

export const strings = {
  'tab.home': { ar: 'الرئيسية', en: 'Home' },
  'tab.plan': { ar: 'الخطة', en: 'Plan' },
  'tab.steps': { ar: 'الخطوات', en: 'Steps' },
  'tab.profile': { ar: 'حسابي', en: 'Account' },
  'fab.start': { ar: 'ابدأ تمرين', en: 'Start workout' },
  'fab.logActivity': { ar: 'سجّل نشاط', en: 'Log activity' },

  'screen.plan': { ar: 'الخطة', en: 'Plan' },
  'screen.profile': { ar: 'حسابي', en: 'Account' },
  'screen.water': { ar: 'المياه', en: 'Water' },
  'screen.steps': { ar: 'الخطوات', en: 'Steps' },
  'screen.workout': { ar: 'التمرين', en: 'Workout' },
  'screen.nutrition': { ar: 'التغذية', en: 'Nutrition' },

  'action.back': { ar: 'رجوع', en: 'Back' },
  'action.save': { ar: 'حفظ', en: 'Save' },
  'action.edit': { ar: 'تعديل', en: 'Edit' },
  'action.cancel': { ar: 'إلغاء', en: 'Cancel' },

  'profile.language': { ar: 'اللغة', en: 'Language' },
  'profile.languageHint': { ar: 'بيتغيّر على طول، ومن غير ما يتسح أي حاجة.', en: 'Changes at once, and nothing you logged is touched.' },
  'profile.arabic': { ar: 'عربي', en: 'Arabic' },
  'profile.english': { ar: 'English', en: 'English' },
} satisfies Record<string, Entry>;

export type StringKey = keyof typeof strings;

/** The one call a screen makes: t(lang, 'tab.home'). */
export const t = (lang: Lang, key: StringKey): string => strings[key][lang];
