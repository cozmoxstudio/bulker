/**
 * Why this exercise is in his plan, in one line.
 *
 * Nothing here is invented: each sentence names the exercise's own place in the
 * session (first / middle / last), its own set and rep scheme from the source, and
 * — where it matters — the two numbers he gave that decided the plan (his weight and
 * height, said as they are). No personal claim beyond those inputs.
 *
 * The words are plain on purpose. "مركّب" and "عزل" are how a coach talks; a person
 * reading his own plan should read what the exercise does, not what it is called in
 * a training book. The engine's own compound/isolation split is still the thing that
 * picks the sentence - only the sentence is different. For the same reason the line
 * never names an index like BMI: it says the weight and the height and stops there.
 *
 * It lives in its own file with no imports so the engine test can read every line it
 * can produce and hold it to the same jargon gate as the rest of the copy. The one
 * table below is the price of that rule: a muscle name in English without an import.
 */

type WhyExercise = { name: string; muscle: string; sets: number; reps: string; rir: string | number; restS: number };
type WhyDay = { exercises: WhyExercise[] };
type WhyProfile = { weightKg: number; heightCm: number };
type Lang = 'ar' | 'en';

/** One decimal, and no trailing ".0" - 64.5 kg, 80 kg. */
const one = (v: number) => String(Number(v.toFixed(1)));

/**
 * A number range inside an Arabic sentence, held together.
 *
 * "8–12" between two Arabic words is a bidi run of its own, and the dash flips it:
 * the screen showed «12–8» while the row above it said «8–12». The isolate marks say
 * "this whole run reads left to right", so both read the same way.
 */
const iso = (v: string | number) => `\u2066${v}\u2069`;

/** The muscle groups this plan uses, in English. Anything else keeps its own name. */
const muscleEn: Record<string, string> = {
  الصدر: 'chest',
  الظهر: 'back',
  الكتف: 'shoulders',
  الذراع: 'arms',
  'الفخذ الأمامي': 'quads',
  الخلفيات: 'hamstrings',
  السمانة: 'calves',
  البطن: 'abs',
  الأرجل: 'legs',
};

export function whyExercise(
  ex: WhyExercise,
  index: number,
  day: WhyDay,
  p: WhyProfile,
  lang: Lang = 'ar',
): string {
  const first = index === 0;
  const last = index === day.exercises.length - 1;
  const reps = ex.reps;
  const muscle = lang === 'en' ? muscleEn[ex.muscle] ?? ex.muscle : ex.muscle;
  /*
   * Compound vs isolation is read off the rep range the source gave: a range that
   * starts at 10 or more is isolation work, anything starting lower is compound.
   * The earlier test matched any '12' anywhere, so 8–12 rows were called isolation.
   */
  const minReps = Number((reps.match(/\d+/) ?? ['0'])[0]);
  const compound = minReps > 0 && minReps < 10;
  const isolation = minReps >= 10;
  /* his own two numbers, for the one sentence that needs them; the ratio is never
     shown and never named - the sentence gives the numbers, not a label for them */
  const slender = p.weightKg / Math.pow(p.heightCm / 100, 2) < 18.5;

  if (first) {
    if (lang === 'en') {
      return compound
        ? `First in the session, and it moves more than one muscle, so it takes the day's heaviest weights — everything after it is built on that.`
        : `First in the session on the ${muscle}, so it takes the day's heaviest weights — everything after it is built on that.`;
    }
    return compound
      ? `أول تمرين في اليوم، وبيحرّك أكتر من عضلة مع بعض، فبياخد أثقل أوزان اليوم — وده اللي بيتبني عليه باقي الجلسة.`
      : `أول تمرين في اليوم على ${ex.muscle}، فبياخد أثقل أوزان اليوم — وده اللي بيتبني عليه باقي الجلسة.`;
  }
  if (last && isolation) {
    if (lang === 'en') {
      return `Last of the day: the ${muscle} on its own for high reps (${reps}), after the multi-muscle work has spent its energy, so it adds sets without taking from what came before.`;
    }
    return `آخر تمرين: على ${ex.muscle} لوحده بتكرارات عالية (${iso(reps)})، بعد ما التمارين اللي بتحرّك أكتر من عضلة خدت طاقتها، فبيضيف مجموعات من غير ما يسرق من اللي قبله.`;
  }
  if (isolation) {
    if (lang === 'en') {
      return `The ${muscle} on its own, ${reps} for ${ex.sets} sets: it works the muscle itself after the multi-muscle work, with ${ex.restS} s rest.`;
    }
    return `على ${ex.muscle} لوحده بتكرارات ${iso(reps)} و${ex.sets} مجموعات: بيشتغل على العضلة نفسها بعد التمارين اللي بتحرّك أكتر من عضلة، وراحته ${ex.restS} ث.`;
  }
  if (slender && (ex.muscle === 'الصدر' || ex.muscle === 'الظهر' || ex.muscle === 'الأرجل')) {
    if (lang === 'en') {
      return `It moves the ${muscle} with other muscles: you are ${one(p.weightKg)} kg at ${one(p.heightCm)} cm — your build needs big muscles working, and those are what add weight.`;
    }
    return `بيحرّك ${ex.muscle} مع عضلات تانية: وزنك ${one(p.weightKg)} كجم على ${one(p.heightCm)} سم — بنائك محتاج عضلات كبيرة تشتغل، وهي اللي بتزوّد الوزن.`;
  }
  if (lang === 'en') {
    return `It moves the ${muscle} with other muscles, ${ex.sets} sets × ${reps} close to failure (${ex.rir} reps left) and ${ex.restS} s rest — that is what drives strength gains.`;
  }
  return `بيحرّك ${ex.muscle} مع عضلات تانية، ${ex.sets} مجموعات × ${iso(reps)} قريب من العجز (باقي ${iso(ex.rir)} تكرارات) وراحة ${ex.restS} ث — ده اللي بيدّي زيادة في القوة.`;
}
