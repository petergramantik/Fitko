type MigrationExercise = { id: string; name: string };
type MigrationWorkout = { exercises: MigrationExercise[] };
type MigrationSet = { weight: number; reps: number };
export function migrateSessionLogs(workout: MigrationWorkout | undefined, sourceLogs: Record<string, MigrationSet[]>): Record<string, MigrationSet[]>;
