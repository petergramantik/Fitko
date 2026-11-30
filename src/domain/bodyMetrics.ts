export const bodyMetrics = {
  weight: { label: "Hmotnost", unit: "kg" },
  fat: { label: "Tělesný tuk", unit: "%" },
  fatKg: { label: "Tuková hmota", unit: "kg" },
  musclePercent: { label: "Svaly", unit: "%" },
  muscleKg: { label: "Svalová hmota", unit: "kg" },
  skeletalMusclePercent: { label: "Kosterní svalstvo", unit: "%" },
  skeletalMuscleKg: { label: "Kosterní svalstvo", unit: "kg" },
  leanMassKg: { label: "Beztuková hmotnost", unit: "kg" },
  water: { label: "Voda", unit: "%" },
  waist: { label: "Pas", unit: "cm" },
  bmi: { label: "BMI", unit: "kg/m²" },
  visceralFatLevel: { label: "Viscerální tuk", unit: "index" },
  subcutaneousFat: { label: "Podkožní tuk", unit: "%" },
  bmr: { label: "Bazální metabolismus", unit: "kcal/den" },
  smi: { label: "Index kosterního svalstva", unit: "kg/m²" },
  protein: { label: "Bílkoviny", unit: "%" },
  minerals: { label: "Anorganické soli", unit: "%" },
} as const;

export type BodyMetric = keyof typeof bodyMetrics;
export type BodyValues = Partial<Record<BodyMetric, number>>;
export const metricKeys = Object.keys(bodyMetrics) as BodyMetric[];

export function validMetric(key: unknown, value: unknown): boolean {
  if (
    typeof key !== "string" ||
    !Object.hasOwn(bodyMetrics, key) ||
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0
  )
    return false;
  if (bodyMetrics[key as BodyMetric].unit === "%") return value <= 100;
  return !["weight", "waist", "bmi", "bmr", "smi"].includes(key) || value > 0;
}
