/**
 * The English name of each exercise in the plan.
 *
 * Generated from the same dataset the pictures come from
 * (github.com/hasaneyldrm/exercises-dataset), so the English is the record's own
 * name rather than a translation of the Arabic line in the programme document.
 * Only the ids the plan uses are here; the app falls back to the document's
 * Arabic name if an id is ever missing.
 */
export const exerciseEnglish: Record<string, { name: string; muscle: string }> = {
  '0047': { name: "Barbell incline bench press", muscle: "Chest" },
  '0085': { name: "Barbell romanian deadlift", muscle: "Upper legs" },
  '0150': { name: "Cable bar lateral pulldown", muscle: "Back" },
  '0175': { name: "Cable kneeling crunch", muscle: "Waist" },
  '0178': { name: "Cable lateral raise", muscle: "Shoulders" },
  '0180': { name: "Cable low seated row", muscle: "Back" },
  '0194': { name: "Cable overhead triceps extension (rope attachment)", muscle: "Upper arms" },
  '0227': { name: "Cable standing fly", muscle: "Chest" },
  '0318': { name: "Dumbbell incline curl", muscle: "Upper arms" },
  '0327': { name: "Dumbbell incline row", muscle: "Back" },
  '0410': { name: "Dumbbell single leg split squat", muscle: "Upper legs" },
  '0472': { name: "Hanging leg raise", muscle: "Waist" },
  '0577': { name: "Lever chest press", muscle: "Chest" },
  '0585': { name: "Lever leg extension", muscle: "Upper legs" },
  '0586': { name: "Lever lying leg curl", muscle: "Upper legs" },
  '0599': { name: "Lever seated leg curl", muscle: "Upper legs" },
  '0602': { name: "Lever seated reverse fly", muscle: "Shoulders" },
  '0603': { name: "Lever shoulder press", muscle: "Shoulders" },
  '0652': { name: "Pull-up", muscle: "Back" },
  '0739': { name: "Sled 45\u0432\u00b0 leg press", muscle: "Upper legs" },
  '0743': { name: "Sled hack squat", muscle: "Upper legs" },
  '0773': { name: "Smith standing leg calf raise", muscle: "Lower legs" },
  '0811': { name: "Trap bar deadlift", muscle: "Upper legs" },
  '1372': { name: "Barbell standing calf raise", muscle: "Lower legs" },
};
