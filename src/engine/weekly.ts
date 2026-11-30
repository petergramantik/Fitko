import { catalogId } from "../data/exercises.ts";
import { projectCalendar, type Occurrence } from "../domain/calendar.ts";
import type { Data, Ex, Workout } from "../domain/data.ts";
import { addDays } from "../domain/date.ts";
import { withEquipment } from "../domain/equipment.ts";
import { lastExerciseSets } from "../domain/training.ts";
import { progression } from "./progression.ts";

import { currentHealth } from "./currentHealth.ts";
import { resolveVariants, weekStart } from "./variants.ts";
import { getProfile } from "../data/exerciseProfiles.ts";

const dateTime = (date: string, time: string) =>
  new Date(date + "T" + time).getTime();
const dayMs = 24 * 60 * 60 * 1000;

export function nearDive(
  entries: Occurrence[],
  date: string,
  time?: string,
  minutes = 0,
) {
  return entries.some((dive) => {
    if (dive.kind !== "dive" || dive.status === "cancelled") return false;
    const duration = dive.actualDurationMin ?? dive.plannedDurationMin ?? 0;
    // Preserve the full civil day when the planner lacks a start time.
    const diveStart = dateTime(dive.date, dive.time ?? "00:00");
    const diveEnd =
      (dive.time ? diveStart : dateTime(addDays(dive.date, 1), "00:00")) +
      duration * 60_000;
    const trainingStart = dateTime(date, time ?? "00:00");
    const trainingEnd = time
      ? trainingStart + minutes * 60_000
      : dateTime(addDays(date, 1), "00:00");
    return trainingStart < diveEnd + dayMs && trainingEnd > diveStart - dayMs;
  });
}

export function strengthWeek(data: Data, date: string) {
  const first = weekStart(date);
  const thursday = addDays(first, 3);
  const friday = addDays(first, 4);
  const entries = projectCalendar(
    data.events,
    data.sessions,
    addDays(first, -3),
    addDays(first, 8),
  );
  const match = entries.some(
    (entry) =>
      entry.kind === "match" &&
      entry.date >= friday &&
      entry.date <= addDays(first, 6) &&
      entry.status !== "cancelled",
  );
  const football = entries.some(
    (entry) =>
      entry.kind === "football" &&
      entry.date >= friday &&
      entry.date <= addDays(first, 6) &&
      entry.status !== "cancelled",
  );
  const active = entries.filter((entry) => entry.status !== "cancelled");

  const wednesday = addDays(first, 2);
  const demandingWednesday = active.some(
    (entry) =>
      entry.date === wednesday &&
      entry.status === "completed" &&
      ((entry.actualRpe ?? 0) >= 7 ||
        entry.actualIntensity === "high" ||
        entry.plannedIntensity === "high"),
  );

  return (["A", "B"] as const).flatMap((slot) => {
    const workout = data.workouts.find(
      (plan) => !plan.archived && plan.slot === slot && plan.exercises.length,
    );
    if (!workout) return [];
    const preferred =
      slot === "A" ? first : match || football ? thursday : friday;
    const fallback =
      slot === "A"
        ? addDays(first, 1)
        : match || football
          ? undefined
          : thursday;
    const blockedDay = (day: string) =>
      currentHealth(data, day).ill || nearDive(active, day);
    const day =
      fallback && blockedDay(preferred) && !blockedDay(fallback)
        ? fallback
        : preferred;
    const assigned = active.find(
      (entry) =>
        entry.kind === "strength" &&
        entry.date >= first &&
        entry.date <= addDays(first, 6) &&
        (entry.event?.workoutId === workout.id ||
          entry.session?.workoutId === workout.id),
    );
    const planned = assigned?.date ?? day;
    const health = currentHealth(data, planned);
    const checkin = health.checkin;
    const aroundDive = nearDive(
      active,
      planned,
      assigned?.time,
      assigned?.plannedDurationMin,
    );
    const strenuous = active.some(
      (entry) =>
        entry.date === addDays(planned, -1) &&
        entry.status === "completed" &&
        ((entry.actualRpe ?? 0) >= 7 || entry.actualIntensity === "high"),
    );
    const light =
      (checkin?.fatigue ?? 0) >= 4 ||
      strenuous ||
      (planned === thursday && demandingWednesday);
    const blocked = health.ill || aroundDive;
    const details =
      slot === "A"
        ? "Plná sestava podle denního stavu."
        : match
          ? "Kratší sestava. Nech rezervu na utkání, uber náročné tlaky a těžké série na nohy."
          : football
            ? "Nech větší rezervu u rumunského tahu. Zkrácená sestava vynechává dřepy ve výpadu."
            : "Plná sestava podle denního stavu.";
    const caution = health.ill
      ? "Nemoc. Silový trénink je pozastavený."
      : aroundDive
        ? "Blízký ponor. Přesuň silový trénink mimo doporučený odstup."
        : health.areas.size
          ? "Sestava je upravená podle aktuální bolesti nebo omezení."
          : light
            ? "Po zvýšené zátěži je sestava zkrácená."
            : undefined;
    return [
      {
        workout,
        day: planned,
        details,
        caution,
        assigned,
        match,
        football,
        light,
        blocked,
        ill: health.ill,
        alternative:
          assigned &&
          assigned.event &&
          !assigned.session &&
          assigned.date !== day &&
          day >= date &&
          (health.ill ||
            (slot === "B" && (match || football)) ||
            nearDive(
              active,
              assigned.date,
              assigned.time,
              assigned.plannedDurationMin,
            )) &&
          !blockedDay(day)
            ? day
            : undefined,
      },
    ];
  });
}

export function plannedExercises(plan: Workout, data: Data, date: string) {
  const context = plan.slot
    ? strengthWeek(data, date).find((entry) => entry.workout.id === plan.id)
    : undefined;
  const health = currentHealth(data, date);
  const previous = data.sessions.filter(
    (session) =>
      !session.timedActivity &&
      session.date <= date &&
      data.workouts.some(
        (workout) => workout.rampUp && workout.id === session.workoutId,
      ),
  );
  const ramp =
    plan.rampUp &&
    (previous.length < 2 ||
      !previous.some((session) => session.date <= addDays(date, -14)));
  const shortened = plan.slot === "B" && (context?.match || context?.football);
  const light =
    (health.checkin?.fatigue ?? 0) >= 4 ||
    (context?.day === date && context.light);
  const cap = ramp || shortened || light || health.areas.size > 0;
  return resolveVariants(data, plan, date, { ...context, light }).map(
    (entry) => {
      if (!cap) return entry;
      const hinge = getProfile(catalogId(entry.exercise))?.role === "hinge";
      const limit = shortened && context?.football && hinge ? 1 : 2;
      return {
        ...entry,
        exercise: {
          ...entry.exercise,
          sets: Math.min(entry.exercise.sets, limit),
        },
      };
    },
  );
}

export function prepareWorkout(
  workout: Workout,
  data: Data,
  date: string,
): Workout {
  return {
    ...workout,
    exercises: plannedExercises(workout, data, date).map(
      (entry) => entry.exercise,
    ),
  };
}

export function weeklyProgress(data: Data, date: string) {
  const start = addDays(date, -6);
  // Keep legacy plans available while using explicitly selected personal plans for coaching.
  const plans = data.workouts.filter((plan) => !plan.archived && plan.slot);
  const sessions = data.sessions.filter(
    (session) =>
      !session.timedActivity && session.date >= start && session.date <= date,
  );
  const checkins =
    data.checkins?.filter(
      (entry) => entry.date >= start && entry.date <= date,
    ) ?? [];
  const { ill, areas } = currentHealth(data, date);
  const caution = ill || areas.size > 0;
  const suggestions = caution
    ? []
    : plans.flatMap((workout) =>
        workout.exercises.flatMap((exercise) => {
          if (getProfile(catalogId(exercise))?.role === "rotator") return [];
          const history = lastExerciseSets(sessions, exercise);
          if (!history || history.session.snapshotInferred) return [];
          const suggestion = progression(
            withEquipment(
              { ...exercise, exerciseId: catalogId(exercise) },
              data.equipment ?? [],
            ),
            history.entries,
          );
          if (
            suggestion?.weight === undefined ||
            suggestion.unit === "bodyweight" ||
            suggestion.unit === "unmeasured"
          )
            return [];
          const { weight, unit } = suggestion;
          if (
            exercise.targetUnit === unit &&
            exercise.targetWeight !== undefined &&
            (unit === "assistance"
              ? exercise.targetWeight <= weight
              : exercise.targetWeight >= weight)
          )
            return [];
          return [
            {
              workout,
              exercise,
              weight,
              unit,
              target: suggestion.target,
              previousWeight: history.entries[0].weight,
            },
          ];
        }),
      );
  return { start, sessions, checkins, caution, suggestions };
}

export function automaticWeeklyProgress(data: Data, date: string): Data {
  const week = weekStart(date);
  if (
    !data.coachAuto ||
    data.draft ||
    data.timedDraft ||
    data.lastAutoWeek === week
  )
    return data;
  const state = currentHealth(data, date).checkin;
  if (
    state?.pain !== "none" ||
    state.illness !== false ||
    state.fatigue === undefined ||
    state.fatigue >= 4
  )
    return data;
  const entries = projectCalendar(
    data.events,
    data.sessions,
    addDays(date, -3),
    addDays(date, 2),
  );
  if (nearDive(entries, date)) return data;
  const suggestion = weeklyProgress(data, date).suggestions.find(
    ({ previousWeight, weight }) =>
      previousWeight > 0 &&
      Math.abs(weight - previousWeight) / previousWeight <= 0.1,
  );
  if (!suggestion) return data;
  const next = changeTrainingTarget(
    data,
    suggestion.workout,
    suggestion.exercise,
    suggestion.weight,
    suggestion.unit,
  );
  return next === data ? data : { ...next, lastAutoWeek: week };
}

export function changeTrainingTarget(
  data: Data,
  plan: Workout,
  exercise: Ex,
  weight: number,
  unit: Ex["targetUnit"],
): Data {
  const previous = data.workouts.find((known) => known.id === plan.id);
  if (!previous || JSON.stringify(previous) !== JSON.stringify(plan))
    return data;
  const next = {
    ...plan,
    exercises: plan.exercises.map((known) =>
      known.id === exercise.id
        ? { ...known, targetWeight: weight, targetUnit: unit }
        : known,
    ),
  };
  return {
    ...data,
    workouts: data.workouts.map((known) =>
      known.id === plan.id ? next : known,
    ),
    planRevisions: [
      ...(data.planRevisions ?? []).slice(-29),
      { previous, next },
    ],
  };
}

export function undoTrainingTarget(data: Data): Data {
  const history = data.planRevisions ?? [];
  const last = history.at(-1);
  if (!last) return data;
  const current = data.workouts.find((known) => known.id === last.next.id);
  if (JSON.stringify(current) !== JSON.stringify(last.next)) return data;
  return {
    ...data,
    planRevisions: history.slice(0, -1),
    workouts: data.workouts.map((known) =>
      known.id === last.previous.id ? last.previous : known,
    ),
  };
}
