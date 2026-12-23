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
  'plan.name.upperLower': { ar: 'علوي / سفلي', en: 'Upper / Lower' },
  'plan.name.fullBody': { ar: 'جسم كامل', en: 'Full body' },
  'plan.name.ppl': { ar: 'دفع / سحب / أرجل', en: 'Push / Pull / Legs' },
  'plan.title': { ar: 'الخطة', en: 'Plan' },
  'plan.builtOn': { ar: 'الخطة دي مبنية على', en: 'This plan is built on' },
  'plan.otherChosen': { ar: 'انت اخترت خطة غير المقترحة', en: 'You chose a plan other than the suggested one' },
  'plan.otherChosenLine': { ar: 'شغّال على «{chosen}» — والمقترح على أرقامك كان «{suggested}»:', en: 'You are on "{chosen}" — the suggestion for your numbers was "{suggested}":' },
  'plan.daysPerWeek': { ar: 'أيام في الأسبوع', en: 'days a week' },
  'plan.weeks': { ar: '{n} أسبوع', en: '{n} weeks' },
  'plan.setsInCycle': { ar: '{n} مجموعة في الدورة', en: '{n} sets in the cycle' },
  'plan.deload': { ar: 'ديلود كل {n} أسابيع', en: 'Deload every {n} weeks' },
  'plan.dayLine': { ar: 'اليوم {day} · {ex} تمرين · {sets} مجموعة', en: 'Day {day} · {ex} exercises · {sets} sets' },
  'plan.rest': { ar: 'راحة {t}', en: 'Rest {t}' },
  'plan.restSec': { ar: '{n} ث', en: '{n} s' },
  'plan.restMin': { ar: '{n} د', en: '{n} min' },
  'plan.noLoadNote': { ar: 'الوزن مش محدد في الخطة عن قصد: الأسبوع الأول معايرة، والوزن بيتسجل من اللي بترفعه فعلًا.', en: 'Load is deliberately not set in the plan: week one is calibration, and the weight comes from what you actually lift.' },
  'plan.source': { ar: 'المصدر', en: 'Source' },
  'plan.sourceValue': { ar: 'نموذج علوي/سفلي 4 أيام', en: 'Upper/lower 4-day template' },
  'plan.commitment': { ar: 'مدة الالتزام', en: 'Commitment length' },
  'pick.title': { ar: 'اختار خطة', en: 'Choose a plan' },
  'pick.subtitle': { ar: 'على حسب مستواك والأيام اللي اخترتها', en: 'Based on your level and the days you picked' },
  'pick.basedOn': { ar: 'على أساس:', en: 'Based on:' },
  'pick.answers': { ar: '{days} أيام في الأسبوع · {exp}', en: '{days} days a week · {exp}' },
  'pick.recommended': { ar: 'مقترحة', en: 'Suggested' },
  'pick.draft': { ar: 'مسودة', en: 'Draft' },
  'pick.choose': { ar: 'اختار الخطة دي', en: 'Choose this plan' },
  'pick.chooseToo': { ar: 'اختار الخطة دي كمان', en: 'Choose this one instead' },
  'pick.footer': { ar: 'الخطة اللي تختارها بتتثبت، وتقدر تغيّرها بعدين من حسابك من غير ما يتسح السجل.', en: 'The plan you choose is set. You can change it later from your account and nothing you logged is lost.' },
  'pick.level.beginner': { ar: 'مبتدئ', en: 'Beginner' },
  'pick.level.mid': { ar: 'متوسط', en: 'Intermediate' },
  'pick.forWhom.upperLower': { ar: 'من أول تمرين لسنتين', en: 'First session up to two years' },
  'pick.forWhom.fullBody': { ar: 'أقل من سنة تمرين', en: 'Under a year of training' },
  'pick.forWhom.ppl': { ar: 'عايز حجم أكبر للذراعين والجزء العلوي', en: 'More size for arms and upper body' },
  'pick.reason.upperLower': { ar: 'بتدي كل عضلة مرتين في الأسبوع، و4 أيام مناسبة للوقت اللي اخترته.', en: 'Every muscle twice a week, and 4 days fits the time you picked.' },
  'pick.exp.none': { ar: 'مبتدئ تمامًا', en: 'Complete beginner' },
  'pick.exp.lt6': { ar: 'أقل من ٦ شهور', en: 'Under 6 months' },
  'pick.exp.6to12': { ar: '٦–١٢ شهر', en: '6–12 months' },
  'pick.exp.gt1y': { ar: 'أكتر من سنة', en: 'Over a year' },

  'home.rest': { ar: 'راحة', en: 'Rest' },
  'home.noPlanShort': { ar: 'مفيش خطة', en: 'No plan' },
  'home.kcalShort': { ar: 'سعرات', en: 'Calories' },
  'home.waterShort': { ar: 'مياه', en: 'Water' },
  'home.targetsNote': { ar: 'السعرات والمياه محسوبين من وزنك وطولك وسنك ومستوى نشاطك', en: 'Calories and water are computed from your weight, height, age and activity' },
  'home.added': { ar: 'اتضاف', en: 'Added' },
  'home.todayPending': { ar: 'النهارده لسه', en: 'Nothing today yet' },
  'home.stepsToday': { ar: 'خطوة النهارده', en: 'steps today' },
  'home.weekStartsSaturday': { ar: 'الأسبوع · يبدأ السبت', en: 'Week · starts Saturday' },
  'home.restSuffix': { ar: 'راحة', en: 'rest' },
  'home.weightFirstRun': { ar: 'الوزن ده من أول تشغيل · محتاج قياسين في يومين مختلفين عشان المنحنى يبدأ', en: 'This is your first-run weight. Two readings on different days and the curve starts.' },
  'home.weightNeedSecond': { ar: 'محتاج قياس تاني في يوم مختلف عشان المنحنى يبدأ', en: 'One more reading on another day and the curve starts.' },
  'home.readingsLogged': { ar: '{n} قياس متسجل', en: '{n} readings logged' },
  'home.sinceFirst': { ar: 'من أول قياس', en: 'since the first reading' },
  'home.planOpensWhenChosen': { ar: 'الخطة بتتفتح لما تختار واحدة من تبويب الخطة', en: 'Pick one from the Plan tab and this opens' },
  'home.lightWalk': { ar: 'مشي خفيف', en: 'Light walk' },
  'home.dayOffPlan': { ar: 'يوم مش في الخطة', en: 'a day off the plan' },
  'home.exercisesWord': { ar: 'تمارين', en: 'exercises' },
  'home.logLightActivity': { ar: 'سجّل نشاط خفيف', en: 'Log light activity' },
  'home.continueWorkout': { ar: 'كمّل التمرين', en: 'Continue workout' },
  'home.sessionNamed': { ar: 'تمرين {name}', en: '{name} session' },
  'home.coachNoPlan': { ar: 'اختار خطة من تبويب الخطة، وبعدها الصفحة دي هتقولك تعمل إيه النهارده.', en: 'Pick a plan from the Plan tab, and this page will tell you what today looks like.' },
  'home.coachRest': { ar: 'يوم راحة في خطتك. مشي خفيف ونوم بدري، وبكرة تمرين.', en: 'A rest day in your plan. Light walk, early night, training tomorrow.' },
  'home.coachNoSets': { ar: 'النهارده تمرين ولسه مفيش مجموعة متسجلة. افتح التمرين وابدأ.', en: 'Training day and no sets logged yet. Open the workout and start.' },
  'home.coachNoWater': { ar: 'سجلت مجموعات النهارده ولسه مسجلتش مية.', en: 'Sets are logged today, water is not.' },
  'home.coachNoSteps': { ar: 'مفيش قياس خطوات النهارده، فمش هقولك مشيت قد إيه.', en: 'No step reading today, so I will not tell you how far you walked.' },
  'home.coachDone': { ar: 'النهارده ماشي: مجموعات ومية متسجلين.', en: 'Today is going: sets and water are logged.' },
  'home.chartSource': { ar: 'الرسم بيتغذى على خطوات اليوم من Health Connect', en: 'The chart is fed by today\'s steps from Health Connect' },
  'home.noSourceNoChart': { ar: 'من غير مصدر مش بنرسم أرقام', en: 'No source, no chart' },
  'home.daysMeasured': { ar: '{n} من 7 أيام فيها قياس', en: '{n} of 7 days have a reading' },
  'home.weekNote': { ar: 'آخر 7 أيام · من Health Connect · الشرطة القصيرة معناها اليوم ده مفيش له سجل، مش صفر خطوة', en: 'Last 7 days · from Health Connect · a short bar means no record that day, not zero steps' },
  'steps.reading': { ar: 'بنجيب قياساتك', en: 'Reading your data' },
  'steps.noWeek': { ar: 'مفيش قياسات لآخر 7 أيام', en: 'No readings in the last 7 days' },
  'steps.unsupported': { ar: 'Health Connect مش متاح', en: 'Health Connect is not available' },
  'unit.kg': { ar: 'كجم', en: 'kg' },
  'unit.kgSpaced': { ar: ' كجم', en: ' kg' },
  'unit.of': { ar: 'من', en: 'of' },
  'unit.sets': { ar: 'مجموعة', en: 'sets' },
  'unit.ml': { ar: 'م', en: 'ml' },
  'unit.cup': { ar: 'كوب', en: 'cup' },
  'home.goodMorning': { ar: 'صباح الخير', en: 'Good morning' },
  'home.goodEvening': { ar: 'مساء الخير', en: 'Good evening' },
  'home.withName': { ar: 'يا', en: '' },
  'home.kcalToday': { ar: 'سعرات النهارده', en: 'Calories today' },
  'home.kcalLeft': { ar: 'سعرات متبقية', en: 'kcal left' },
  'home.waterLeft': { ar: 'مياه متبقية', en: 'water left' },
  'home.weight': { ar: 'الوزن', en: 'Weight' },
  'home.steps': { ar: 'خطوات', en: 'Steps' },
  'home.training': { ar: 'تمرين', en: 'Training' },
  'home.todaysSession': { ar: 'تمرين النهارده', en: "Today's session" },
  'home.today': { ar: 'النهارده', en: 'Today' },
  'home.restDay': { ar: 'يوم راحة', en: 'Rest day' },
  'home.noPlan': { ar: 'مفيش خطة مختارة', en: 'No plan chosen' },
  'home.noMeasurement': { ar: 'مفيش قياس', en: 'No reading' },
  'unit.liter': { ar: 'لتر', en: 'L' },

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

/**
 * The one call a screen makes: t(lang, 'tab.home').
 *
 * A value in braces is filled from `vars`, so a sentence with a number in it stays
 * one sentence in both languages and the number keeps its own formatting:
 * t(lang, 'x', { n: formatInt(3) }).
 */
export const t = (lang: Lang, key: StringKey, vars?: Record<string, string | number>): string => {
  const raw = strings[key][lang];
  if (!vars) return raw;
  return raw.replace(/\{(\w+)\}/g, (_, name: string) => String(vars[name] ?? `{${name}}`));
};
