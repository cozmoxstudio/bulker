/**
 * Why this exercise is in his plan, in one line.
 *
 * Nothing here is invented: each sentence names the exercise's own place in the
 * session (first / middle / last), its own set and rep scheme from the source, and
 * — where it matters — the two numbers he gave that decided the plan (weight and
 * height, so BMI). No personal claim beyond those inputs.
 *
 * The words are plain on purpose. "مركّب" and "عزل" are how a coach talks; a person
 * reading his own plan should read what the exercise does, not what it is called in
 * a training book. The engine's own compound/isolation split is still the thing that
 * picks the sentence - only the sentence is different.
 *
 * It lives in its own file with no imports so the engine test can read every line it
 * can produce and hold it to the same jargon gate as the rest of the copy.
 */

type WhyExercise = { name: string; muscle: string; sets: number; reps: string; rir: string | number; restS: number };
type WhyDay = { exercises: WhyExercise[] };
type WhyProfile = { weightKg: number; heightCm: number };

/** One decimal, and no trailing ".0" - 64.5 kg, 80 kg. */
const one = (v: number) => String(Number(v.toFixed(1)));

export function whyExercise(
  ex: WhyExercise,
  index: number,
  day: WhyDay,
  p: WhyProfile,
): string {
  const first = index === 0;
  const last = index === day.exercises.length - 1;
  const reps = ex.reps;
  const bmi = p.weightKg / Math.pow(p.heightCm / 100, 2);
  /*
   * Compound vs isolation is read off the rep range the source gave: a range that
   * starts at 10 or more is isolation work, anything starting lower is compound.
   * The earlier test matched any '12' anywhere, so 8–12 rows were called isolation.
   */
  const minReps = Number((reps.match(/\d+/) ?? ['0'])[0]);
  const compound = minReps > 0 && minReps < 10;
  const isolation = minReps >= 10;

  if (first) {
    return compound
      ? `أول تمرين في اليوم، وبيحرّك أكتر من عضلة مع بعض، فبياخد أثقل أوزان اليوم — وده اللي بيتبني عليه باقي الجلسة.`
      : `أول تمرين في اليوم على ${ex.muscle}، فبياخد أثقل أوزان اليوم — وده اللي بيتبني عليه باقي الجلسة.`;
  }
  if (last && isolation) {
    return `آخر تمرين: على ${ex.muscle} لوحده بتكرارات عالية (${reps})، بعد ما التمارين اللي بتحرّك أكتر من عضلة خدت طاقتها، فبيضيف مجموعات من غير ما يسرق من اللي قبله.`;
  }
  if (isolation) {
    return `على ${ex.muscle} لوحده بتكرارات ${reps} و${ex.sets} مجموعات: بيشتغل على العضلة نفسها بعد التمارين اللي بتحرّك أكتر من عضلة، وراحته ${Math.round(ex.restS / 60)} د.`;
  }
  if (bmi < 18.5 && (ex.muscle === 'الصدر' || ex.muscle === 'الظهر' || ex.muscle === 'الأرجل')) {
    return `بيحرّك ${ex.muscle} مع عضلات تانية: وزنك ${one(p.weightKg)} كجم على ${one(p.heightCm)} سم (مؤشر كتلة الجسم ${bmi.toFixed(1)}) — بنائك محتاج عضلات كبيرة تشتغل، وهي اللي بتزوّد الوزن.`;
  }
  return `بيحرّك ${ex.muscle} مع عضلات تانية، ${ex.sets} مجموعات × ${reps} قريب من العجز (باقي ${ex.rir} تكرارات) وراحة ${Math.round(ex.restS / 60)} د — ده اللي بيدّي زيادة في القوة.`;
}
