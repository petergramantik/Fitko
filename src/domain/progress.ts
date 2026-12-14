import { catalogId, getExercise } from "../data/exercises.ts";
import type { Data, LoadUnit, NutritionDay, Session, SetLog } from "./data.ts";
import { addDays, dayNumber } from "./date.ts";
import { projectCalendar,type Occurrence } from "./calendar.ts";

export type Point = { label: string; date: string; value: number };
type LoggedUnit = LoadUnit | "legacy";
export type ExerciseMetric = "weight" | "reps" | "volume";
type ExerciseSample = {
  id: string;
  date: string;
  label: string;
  unit: LoggedUnit;
  sets: SetLog[];
};

export function collectExerciseLogs(sessions: Session[]) {
  const result = new Map<string, { name: string; samples: ExerciseSample[] }>();
  for (const session of sessions) {
    for (const [logKey, entries] of Object.entries(session.logs)) {
      const recorded = session.workoutSnapshot?.exercises.find(
        (exercise) => exercise.id === logKey,
      );
      const stableId = recorded && catalogId(recorded);
      const key =
        stableId ?? JSON.stringify([session.workoutId, logKey, recorded?.name]);
      const name = getExercise(stableId)?.name ?? recorded?.name ?? logKey;
      const groups = new Map<LoggedUnit, SetLog[]>();
      for (const entry of entries) {
        if (entry.reps <= 0) continue;
        const unit = entry.loadUnit ?? "legacy";
        const group = groups.get(unit) ?? [];
        group.push(entry);
        groups.set(unit, group);
      }
      if (!groups.size) continue;
      const record = result.get(key) ?? { name, samples: [] };
      for (const [unit, sets] of groups)
        record.samples.push({
          id: JSON.stringify([session.id, logKey, unit]),
          date: session.date,
          label: session.workoutSnapshot?.name ?? session.workoutId,
          unit,
          sets,
        });
      result.set(key, record);
    }
  }
  return result;
}

export function exercisePoints(
  samples: ExerciseSample[],
  unit: LoggedUnit,
  metric: ExerciseMetric,
): Point[] {
  return samples
    .filter((sample) => sample.unit === unit)
    .map((sample) => {
      const sets = sample.sets;
      const value =
        metric === "reps"
          ? Math.max(...sets.map((set) => set.reps))
          : metric === "volume"
            ? sets.reduce((total, set) => total + set.reps * set.weight, 0)
            : unit === "assistance"
              ? Math.min(...sets.map((set) => set.weight))
              : Math.max(...sets.map((set) => set.weight));
      return {
        value,
        date: sample.date,
        label: sample.date + " · " + sample.label,
      };
    });
}

export function energyBalance(day: NutritionDay) {
  return day.intakeKcal === undefined || day.expenditureKcal === undefined
    ? undefined
    : day.intakeKcal - day.expenditureKcal;
}

export function recentWeeks(data: Data, today: string, portable:Occurrence[] = []) {
  const weekday = (((dayNumber(today) + 3) % 7) + 7) % 7;
  const current = addDays(today, -weekday);
  const entries = [...projectCalendar(data.events,data.sessions,addDays(current,-35),today),...portable.filter(e=>e.date>=addDays(current,-35)&&e.date<=today)].filter(entry=>entry.status==="completed");
  return Array.from({ length: 6 }, (_, index) => {
    const start = addDays(current, -7 * index);
    const end = addDays(start, 6);
    const week = entries.filter(
      (entry) => entry.date >= start && entry.date <= end,
    );
    const durations = week.flatMap((entry) =>
      entry.actualDurationMin === undefined ? [] : [entry.actualDurationMin],
    );
    return {
      start,
      end,
      count: week.length,
      strength: week.filter((entry) => entry.kind === "strength").length,
      totalMinutes: durations.length
        ? durations.reduce((sum, value) => sum + value, 0)
        : undefined,
      measured: durations.length,
    };
  });
}
