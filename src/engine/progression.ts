import type { Ex, LoadUnit, SetLog } from "../domain/data.ts";

function goalUpper(goal: string) {
  const range = /^\s*(\d+)(?:\s*([–-]|\/)\s*(\d+))?\s*$/.exec(
    goal.split("·")[0],
  );
  if (!range || (range[2] === "/" && range[1] !== range[3])) return undefined;
  return Math.max(Number(range[1]), Number(range[3] ?? range[1]));
}

export function progression(
  exercise: Ex,
  sets: SetLog[],
): { weight?: number; unit: LoadUnit; target: number } | undefined {
  const target = goalUpper(exercise.reps);
  const first = sets[0];
  const unit = first?.loadUnit;
  if (
    !target ||
    sets.length < exercise.sets ||
    !unit ||
    !["total", "per-hand", "assistance", "landmine-plates"].includes(unit)
  )
    return undefined;
  if (
    !sets.every(
      (set) =>
        set.loadUnit === unit &&
        set.weight === first.weight &&
        set.reps >= target &&
        set.techniqueStable === true &&
        set.rir !== undefined &&
        set.rir >= 2,
    )
  )
    return undefined;
  const candidates = (
    exercise.availableLoadUnit === unit ? (exercise.availableLoads ?? []) : []
  ).filter((load) =>
    unit === "assistance" ? load < first.weight : load > first.weight,
  );
  const weight = candidates.sort(
    (a, b) => Math.abs(a - first.weight) - Math.abs(b - first.weight),
  )[0];
  return { weight, unit, target };
}
