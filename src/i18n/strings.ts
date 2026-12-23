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
  'nutrition.title': { ar: 'التغذية', en: 'Nutrition' },
  'nutrition.target': { ar: 'الهدف', en: 'Target' },
  'nutrition.remaining': { ar: 'سعرة متبقية', en: 'kcal left' },
  'nutrition.eaten': { ar: 'اتاكلت', en: 'eaten' },
  'nutrition.mealsToday': { ar: 'وجبات النهارده', en: 'Today\'s meals' },
  'nutrition.noMeals': {
    ar: 'لسه مسجلتش وجبة النهارده. ضيف أول وجبة بأسمها وسعراتها، والبروتين لو عارفه — والأرقام فوق هتتغير على طول.',
    en: 'Nothing logged today yet. Add the first meal with its calories, and protein if you know it — the numbers above change with it.',
  },
  'nutrition.addMeal': { ar: 'ضيف وجبة', en: 'Add a meal' },
  'nutrition.addMealHint': { ar: 'تكتب اسمه وسعراته وبروتينه', en: 'Name, calories and protein' },
  'nutrition.editMeal': { ar: 'تعديل الوجبة', en: 'Edit meal' },
  'nutrition.newMeal': { ar: 'وجبة جديدة', en: 'New meal' },
  'nutrition.name': { ar: 'الاسم', en: 'Name' },
  'nutrition.kcal': { ar: 'السعرات', en: 'Calories' },
  'nutrition.protein': { ar: 'البروتين (جم) — سيبه فاضي لو مش عارفه', en: 'Protein (g) — leave it empty if you do not know' },
  'nutrition.noProtein': { ar: 'بروتين —', en: 'protein —' },
  'nutrition.save': { ar: 'احفظ', en: 'Save' },
  'nutrition.add': { ar: 'ضيف', en: 'Add' },
  'unit.kcal': { ar: 'سعرة', en: 'kcal' },
  'unit.meal': { ar: 'وجبة', en: 'meals' },
  'unit.gram': { ar: 'جم', en: 'g' },

  'profile.arabic': { ar: 'عربي', en: 'Arabic' },
  'profile.english': { ar: 'English', en: 'English' },
} satisfies Record<string, Entry>;

export type StringKey = keyof typeof strings;

/** The one call a screen makes: t(lang, 'tab.home'). */
export const t = (lang: Lang, key: StringKey): string => strings[key][lang];
