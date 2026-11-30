import { catalogId } from "../data/exercises.ts";
import { projectCalendar, type Occurrence } from "../domain/calendar.ts";
import type { Data, Ex, Workout } from "../domain/data.ts";
import { addDays, dayNumber } from "../domain/date.ts";
import { withEquipment } from "../domain/equipment.ts";
import { lastExerciseSets } from "../domain/training.ts";
import { progression } from "./progression.ts";

const monday = (date: string) =>
  addDays(date, -(((dayNumber(date) + 3) % 7) + 7) % 7);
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
  const first = monday(date);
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
  const checkin = data.checkins?.find((entry) => entry.date === date);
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
    const day =
      fallback && nearDive(active, preferred) && !nearDive(active, fallback)
        ? fallback
        : preferred;
    const assigned = active.find(
      (entry) =>
        entry.date >= first &&
        entry.date <= addDays(first, 6) &&
        (entry.event?.workoutId === workout.id ||
          entry.session?.workoutId === workout.id),
    );
    const planned = assigned?.date ?? day;
    const details =
      slot === "A"
        ? "Plná sestava podle denního stavu."
        : match
          ? "Kratší sestava. Nech rezervu na utkání, uber náročné tlaky a těžké série na nohy."
          : football
            ? "Nech větší rezervu u rumunského tahu. Zkrácená sestava vynechává dřepy ve výpadu."
            : "Plná sestava podle denního stavu.";
    const caution = nearDive(
      active,
      planned,
      assigned?.time,
      assigned?.plannedDurationMin,
    )
      ? "Blízký ponor. Přesuň náročnou sestavu mimo doporučený odstup."
      : planned === date &&
          (checkin?.illness ||
            checkin?.pain === "worse" ||
            (checkin?.fatigue ?? 0) >= 4)
        ? "Podle dnešního stavu trénink zkrať nebo odlož."
        : planned === thursday && demandingWednesday
          ? "Po středeční zátěži zkontroluj nohy a rameno. Při přetrvávající únavě sestavu vynech."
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
        alternative:
          assigned &&
          assigned.event &&
          !assigned.session &&
          assigned.date !== day &&
          day >= date &&
          ((slot === "B" && (match || football)) ||
            nearDive(
              active,
              assigned.date,
              assigned.time,
              assigned.plannedDurationMin,
            )) &&
          !nearDive(active, day)
            ? day
            : undefined,
      },
    ];
  });
}

export function prepareWorkout(
  workout: Workout,
  data: Data,
  date: string,
): Workout {
  if (!workout.slot) return workout;
  const context = strengthWeek(data, date).find(
    (entry) => entry.workout.id === workout.id,
  );
  const personalIds = new Set(
    data.workouts.filter((plan) => plan.rampUp).map((plan) => plan.id),
  );
  const previous = data.sessions.filter(
    (session) => personalIds.has(session.workoutId) && session.date <= date,
  );
  const ramp =
    workout.rampUp &&
    (previous.length < 2 ||
      !previous.some((session) => session.date <= addDays(date, -14)));
  const shortened =
    workout.slot === "B" && (context?.match || context?.football);
  if (!ramp && !shortened) return workout;
  const exercises = workout.exercises.filter((exercise) => {
    if (!shortened) return true;
    const id = catalogId(exercise);
    return (
      id !== "split-squat" && (!context?.match || id !== "db-incline-press")
    );
  });
  return {
    ...workout,
    exercises: (exercises.length ? exercises : workout.exercises).map(
      (exercise) => ({ ...exercise, sets: Math.min(exercise.sets, 2) }),
    ),
  };
}

export function weeklyProgress(data: Data, date: string) {
  const start = addDays(date, -6);
  // Keep legacy plans available while using explicitly selected personal plans for coaching.
  const plans = data.workouts.filter((plan) => !plan.archived && plan.slot);
  const sessions = data.sessions.filter(
    (session) => session.date >= start && session.date <= date,
  );
  const checkins =
    data.checkins?.filter(
      (entry) => entry.date >= start && entry.date <= date,
    ) ?? [];
  const caution =
    checkins.some((entry) => entry.illness || entry.pain === "worse") ||
    data.health.some(
      (entry) =>
        entry.active &&
        entry.startDate <= date &&
        (!entry.endDate || entry.endDate >= start),
    );
  const suggestions = caution
    ? []
    : plans.flatMap((workout) =>
        workout.exercises.flatMap((exercise) => {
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
  const week = monday(date);
  if (!data.coachAuto || data.draft || data.lastAutoWeek === week) return data;
  const state = data.checkins?.find((entry) => entry.date === date);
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
