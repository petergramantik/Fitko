import {
  availableGear,
  compatibleVariants,
  getProfile,
  requiresEquipmentConfirmation,
} from "../../data/exerciseProfiles.ts";
import {
  exerciseDatabase,
  exerciseGuideId,
  getExercise,
} from "../../data/exercises.ts";
import {
  mobilityAreas,
  timedPlans,
  timedStepExerciseId,
} from "../../data/timedRoutines.ts";
import type {
  BodyArea,
  Equipment,
  Ex,
  TimedExerciseReference,
  TimedKind,
  TimedPlan,
  TimedStep,
} from "../../domain/data.ts";

const related: Record<string, string[]> = {
  "incline-push-up": ["floor-push-up"],
  "jumping-jack": ["bodyweight-reverse-lunge"],
  "bodyweight-reverse-lunge": ["lateral-lunge", "reverse-lunge"],
  "kb-squat-press": ["kb-goblet-squat", "db-overhead-press"],
  "seated-hip-90-90": ["half-kneeling-hip-flexor"],
  "half-kneeling-hip-flexor": ["seated-hip-90-90"],
  "bodyweight-hip-hinge": ["floor-glute-bridge"],
  "floor-glute-bridge": ["bodyweight-hip-hinge"],
  "open-book-rotation": ["forearm-wall-slide"],
  "forearm-wall-slide": ["open-book-rotation"],
};

const kettlebellExercises = new Set([
  "kb-swing",
  "kb-snatch",
  "kb-squat-press",
]);
const timedRestrictions: Record<string, BodyArea[]> = {
  "floor-push-up": ["shoulder", "back"],
  "jumping-jack": ["shoulder", "lower"],
  "bodyweight-reverse-lunge": ["lower"],
  "kb-swing": ["back", "lower", "shoulder"],
  "kb-snatch": ["back", "lower", "shoulder"],
  "kb-squat-press": ["back", "lower", "shoulder"],
};

export function planAlternatives(
  id: string | undefined,
  equipment: Equipment[],
  areas: Set<BodyArea>,
  kind: "strength" | TimedKind = "strength",
  familyId?: string,
  originalId?: string,
) {
  const guide = getExercise(id);
  const gear = availableGear(equipment);
  const inventoryKnown = equipment.length > 0;
  const candidates =
    guide && id
      ? [
          ...guide.alternatives,
          ...(getExercise(familyId)?.alternatives ?? []),
          ...(Object.hasOwn(related, id) ? related[id] : []),
          ...compatibleVariants(id, inventoryKnown ? gear : undefined, areas),
        ]
      : Object.keys(exerciseDatabase);
  if (areas.has("other")) return [];
  const choices = originalId ? [originalId, ...candidates] : candidates;
  return [...new Set(choices)].filter((key) => {
    if (key === id || !getExercise(key)?.technique) return false;
    const profile = getProfile(key);
    if (
      requiresEquipmentConfirmation(key, gear) ||
      (inventoryKnown &&
        (profile?.gear.some((need) => !gear.has(need)) ||
          (kettlebellExercises.has(key) && !gear.has("kb"))))
    )
      return false;
    if (kind === "mobility") {
      return (
        Object.hasOwn(mobilityAreas, key) &&
        mobilityAreas[key].every((area) => !areas.has(area))
      );
    }
    const restricted =
      profile?.areas ??
      (Object.hasOwn(timedRestrictions, key)
        ? timedRestrictions[key]
        : undefined) ??
      (Object.hasOwn(mobilityAreas, key) ? mobilityAreas[key] : undefined);
    return (
      !areas.size ||
      (restricted && restricted.every((area) => !areas.has(area)))
    );
  });
}

export function replacePlannedExercise(exercise: Ex, key: string): Ex {
  const replacement = getExercise(key);
  if (!replacement) return exercise;
  const prior = getExercise(exerciseGuideId(exercise));
  const differentGoal =
    prior?.repetitionUnit !== replacement.repetitionUnit ||
    Boolean(prior?.perSide) !== Boolean(replacement.perSide);
  return {
    id: exercise.id,
    exerciseId: key,
    name: replacement.name,
    sets: exercise.sets,
    reps: differentGoal
      ? (getProfile(key)?.reps ?? exercise.reps)
      : exercise.reps,
  };
}

export function replaceTimedExercise(step: TimedStep, key: string): TimedStep {
  const exercise = getExercise(key);
  if (!exercise) return step;
  const side = exercise.perSide
    ? (step.title.match(/ (levou|pravou)$/u)?.[0] ?? "")
    : "";
  return {
    ...step,
    exerciseId: key,
    title: exercise.name + side,
    instruction: exercise.technique?.check ?? "",
  };
}

export function originalTimedExercise(
  plan: TimedPlan,
  index: number,
): TimedExerciseReference | undefined {
  const step = plan.steps[index];
  if (step.originalExercise !== undefined)
    return step.originalExercise ?? undefined;

  // Older model plans can be restored when their interval order still matches.
  const model = timedPlans({}).find(
    (item) => item.id === plan.id && item.kind === plan.kind,
  );
  const base = model?.steps[index];
  const currentId = timedStepExerciseId(step);
  if (
    !model ||
    !base?.exerciseId ||
    !currentId ||
    base.exerciseId === currentId ||
    model.steps.length !== plan.steps.length ||
    model.steps.some(
      (interval, position) =>
        interval.phase !== plan.steps[position].phase ||
        interval.round !== plan.steps[position].round,
    ) ||
    !planAlternatives(base.exerciseId, [], new Set(), plan.kind).includes(
      currentId,
    )
  )
    return undefined;
  return {
    exerciseId: base.exerciseId,
    title: base.title,
    instruction: base.instruction,
  };
}

export function applyTimedAlternative(
  step: TimedStep,
  key: string,
  original?: TimedExerciseReference,
): TimedStep {
  if (original?.exerciseId === key)
    return { ...step, ...original, originalExercise: null };

  const replacement = replaceTimedExercise(step, key);
  if (replacement === step) return step;
  const exerciseId = timedStepExerciseId(step);
  return {
    ...replacement,
    originalExercise:
      original ??
      (exerciseId
        ? { exerciseId, title: step.title, instruction: step.instruction }
        : null),
  };
}
