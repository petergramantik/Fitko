import type { LoadUnit, SetLog } from "./data.ts";

export const loadLabels: Record<LoadUnit, string> = {
  total: "kg celkem",
  "per-hand": "kg na ruku",
  bodyweight: "Vlastní váha",
  assistance: "kg asistence",
  unmeasured: "Neměřený odpor",
};

export function describeSet(set: SetLog) {
  const load = set.loadUnit
    ? ["unmeasured", "bodyweight"].includes(set.loadUnit)
      ? loadLabels[set.loadUnit]
      : `${set.weight} ${loadLabels[set.loadUnit]}`
    : `${set.weight} kg (dříve bez jednotky zátěže)`;
  return `${load} × ${set.reps}${set.rir === undefined ? "" : ` · RIR ${set.rir}`}`;
}

export function completeSet(set: SetLog) {
  return (
    Number.isSafeInteger(set.reps) &&
    set.reps > 0 &&
    Number.isFinite(set.weight) &&
    set.weight >= 0
  );
}

export function confirmed(set: SetLog) {
  return set.confirmed !== false && completeSet(set);
}

export function entered(set: SetLog) {
  return (
    set.reps !== 0 ||
    set.weight !== 0 ||
    set.rir !== undefined ||
    Boolean(set.weightEntered) ||
    set.techniqueStable !== undefined
  );
}
