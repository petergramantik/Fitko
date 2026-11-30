import { catalogId, getExercise } from "../data/exercises.ts";
import {
  availableGear,
  compatibleVariants,
  getProfile,
  requiresEquipmentConfirmation,
} from "../data/exerciseProfiles.ts";
import type { Data, Ex, Workout } from "../domain/data.ts";
import { addDays, dayNumber } from "../domain/date.ts";
import { currentHealth } from "./currentHealth.ts";

export const weekStart = (date: string) =>
  addDays(date, -(((dayNumber(date) + 3) % 7) + 7) % 7);

export function variantPreference(
  data: Data,
  planId: string,
  position: string,
  date: string,
) {
  const picks = data.variantPicks
    ?.filter((pick) => pick.planId === planId && pick.position === position)
    .reverse();
  const pinned = picks?.find((pick) => !pick.week);
  return {
    pinned,
    current: picks?.find((pick) => pick.week === weekStart(date)) ?? pinned,
  };
}

function assignVariant(exercise: Ex, key: string): Ex {
  const definition = getExercise(key);
  const profile = getProfile(key);
  if (!definition || !profile || key === catalogId(exercise)) return exercise;
  return {
    id: exercise.id,
    name: definition.name,
    exerciseId: key,
    sets: exercise.sets,
    reps: profile.reps,
    plannedName: exercise.name,
  };
}

type Context = { match?: boolean; football?: boolean; light?: boolean };

export function resolveVariants(
  data: Data,
  plan: Workout,
  date: string,
  context: Context,
) {
  const { ill, areas } = currentHealth(data, date);
  const gear = availableGear(data.equipment ?? []);
  const shortened =
    plan.slot === "B" && Boolean(context.match || context.football);
  const week = weekStart(date);
  const counts = new Map<string, number>();
  for (const session of data.sessions) {
    if (session.date >= week || session.date < addDays(week, -28)) continue;
    for (const exercise of session.workoutSnapshot?.exercises ?? []) {
      const key = catalogId(exercise);
      if (
        key &&
        session.logs[exercise.id]?.some(
          (entry) => entry.reps > 0 && entry.confirmed !== false,
        )
      )
        counts.set(key, (counts.get(key) ?? 0) + 1);
    }
  }
  // Keep the same rotation across all openings of the same calendar week.
  const rotation = Math.floor(dayNumber(week) / 7);
  const used = new Set<string>();
  let rotated = 0;
  const options =
    ill || areas.has("other")
      ? []
      : plan.exercises.flatMap((exercise, index) => {
          const id = catalogId(exercise);
          const profile = getProfile(id);
          if (
            shortened &&
            (profile?.role === "single-leg" ||
              id === "split-squat" ||
              (context.match &&
                (id === "db-incline-press" ||
                  profile?.role === "press" ||
                  profile?.role === "overhead" ||
                  (index >= 3 && profile?.role !== "rotator"))))
          )
            return [];
          if (areas.size && !profile) return [];
          const candidates = id ? compatibleVariants(id, gear, areas) : [];
          const originalEligible =
            !profile?.areas.some((area) => areas.has(area)) &&
            (!id || !requiresEquipmentConfirmation(id, gear));
          const allowed = [
            ...new Set([
              ...(id && originalEligible ? [id] : []),
              ...candidates,
            ]),
          ].filter((key) => !used.has(key));
          // Other manually authored exercises keep their normal entry point.
          if (!id || !profile)
            return [
              { original: exercise, exercise, keys: [], pinned: undefined },
            ];
          if (!allowed.length) return [];
          const preference = variantPreference(
            data,
            plan.id,
            exercise.id,
            date,
          );
          let selected =
            preference.current && allowed.includes(preference.current.key)
              ? preference.current.key
              : allowed.includes(id)
                ? id
                : allowed[0];
          if (
            !preference.current &&
            plan.varied &&
            !shortened &&
            !context.light &&
            index >= 3 &&
            profile.preferred &&
            id !== "glute-roller-curl" &&
            profile.role !== "rotator" &&
            allowed.length > 1 &&
            rotated < 2
          ) {
            const alternatives = allowed.filter(
              (key) => key !== id && getProfile(key)?.preferred,
            );
            if (alternatives.length) {
              const minimum = Math.min(
                ...alternatives.map((key) => counts.get(key) ?? 0),
              );
              const candidates = alternatives.filter(
                (key) => (counts.get(key) ?? 0) === minimum,
              );
              const pool =
                counts.get(id) === undefined
                  ? [id, ...candidates].filter((key) => allowed.includes(key))
                  : candidates;
              selected =
                pool[
                  (((rotation + index) % pool.length) + pool.length) %
                    pool.length
                ];
              if (id !== selected) rotated++;
            }
          }
          used.add(selected);
          const resolved = assignVariant(exercise, selected);
          return [
            {
              original: exercise,
              exercise: resolved,
              keys: allowed,
              pinned: preference.pinned?.key,
            },
          ];
        });
  return options;
}

export function chooseVariant(
  data: Data,
  planId: string,
  position: string,
  key: string,
  day: string,
  permanent: boolean,
) {
  const plan = data.workouts.find(
    (item) => item.id === planId && !item.archived,
  );
  if (
    !plan ||
    !resolveVariants(data, plan, day, {}).some(
      (item) => item.original.id === position && item.keys.includes(key),
    )
  )
    return data;
  const week = permanent ? undefined : weekStart(day);
  const remaining = (data.variantPicks ?? []).filter(
    (pick) =>
      (pick.week === undefined || pick.week >= addDays(weekStart(day), -56)) &&
      (pick.planId !== planId ||
        pick.position !== position ||
        (pick.week !== week && (!permanent || pick.week !== weekStart(day)))),
  );
  return {
    ...data,
    variantPicks: [...remaining, { planId, position, key, week }],
  };
}

export function forgetPinnedVariant(
  data: Data,
  planId: string,
  position: string,
) {
  const picks = data.variantPicks ?? [];
  const remaining = picks.filter(
    (pick) =>
      pick.week !== undefined ||
      pick.planId !== planId ||
      pick.position !== position,
  );
  return remaining.length === picks.length
    ? data
    : { ...data, variantPicks: remaining };
}
