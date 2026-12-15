import type { Data, Draft, Workout } from "./domain/data";

export function validateData(value: unknown, initial: Data): Data;
export function migrateLegacyDraft(
  value: unknown,
  workouts: Workout[],
  date: string,
): Draft;
export function validDate(value: unknown): value is string;

