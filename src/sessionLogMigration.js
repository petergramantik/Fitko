export function migrateSessionLogs(workout, sourceLogs) {
  const logs = new Map();
  for (const [key, sets] of Object.entries(sourceLogs)) {
    const byId = workout?.exercises.find((exercise) => exercise.id === key);
    const matches = workout?.exercises.filter((exercise) => exercise.name === key) || [];
    const target = byId ? key : matches.length === 1 ? matches[0].id : key;
    logs.set(target, [...(logs.get(target) || []), ...sets]);
  }
  return Object.fromEntries(logs);
}
