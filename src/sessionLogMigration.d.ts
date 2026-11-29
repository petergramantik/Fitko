import type { SetLog, Workout } from "./types";
export function migrateSessionLogs(workout: Workout | undefined, sourceLogs: Record<string, SetLog[]>): Record<string, SetLog[]>;
