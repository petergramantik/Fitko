import { catalogId } from "../data/exercises.ts";
import type {
  Data,
  Draft,
  Ex,
  LoadUnit,
  Session,
  SetLog,
  Workout,
} from "./data.ts";

export function isModelPlan(plan: Workout) {
  return plan.id === "A" || plan.id === "B";
}

export function archiveModelPlan(
  data: Data,
  id: string,
  archived: boolean,
): Data {
  const plan = data.workouts.find((workout) => workout.id === id);
  if (!plan || !isModelPlan(plan) || Boolean(plan.archived) === archived)
    return data;
  return {
    ...data,
    workouts: data.workouts.map((workout) =>
      workout.id === id
        ? { ...workout, archived: archived || undefined }
        : workout,
    ),
  };
}

export const loadLabels: Record<LoadUnit, string> = {
  total: "kg celkem",
  "landmine-plates": "kg kotoučů na konci osy",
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
  return `${load} × ${set.reps}${set.repetitionUnit === "seconds" ? " s" : set.repetitionUnit === "steps" ? " kroků" : ""}${set.rir === undefined ? "" : ` · RIR ${set.rir}`}`;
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

export function lastExerciseSets(sessions: Session[], exercise: Ex) {
  const id = catalogId(exercise);
  for (const session of sessions
    .slice()
    .reverse()
    .sort((a, b) => b.date.localeCompare(a.date))) {
    const options = session.workoutSnapshot?.exercises.filter((ex) =>
      id ? catalogId(ex) === id : ex.name === exercise.name && !catalogId(ex),
    );
    const same =
      options?.find((ex) => ex.id === exercise.id) ??
      (options?.length === 1 ? options[0] : undefined);
    const entries = same && session.logs[same.id]?.filter(confirmed);
    if (entries?.length) return { date: session.date, entries, session };
  }
}

export function draftElapsed(draft: Draft, now: number) {
  if (draft.startedAt === undefined && draft.elapsedMs === undefined)
    return undefined;
  return (
    (draft.elapsedMs ?? 0) +
    (draft.startedAt === undefined ? 0 : Math.max(0, now - draft.startedAt))
  );
}

export function draftMinutes(draft: Draft, now: number) {
  const elapsed = draftElapsed(draft, now);
  return elapsed === undefined
    ? undefined
    : Math.max(0.1, Math.round(elapsed / 6000) / 10);
}
