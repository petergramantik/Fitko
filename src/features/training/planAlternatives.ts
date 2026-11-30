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
import { mobilityAreas } from "../../data/timedRoutines.ts";
import type {
  BodyArea,
  Equipment,
  Ex,
  TimedKind,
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
  return [...new Set(candidates)].filter((key) => {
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
