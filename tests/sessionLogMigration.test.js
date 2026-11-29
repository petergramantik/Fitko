import test from "node:test";
import assert from "node:assert/strict";
import { migrateSessionLogs } from "../src/sessionLogMigration.js";

const set = (weight, reps) => ({ weight, reps });
const workout = {
  id: "A",
  name: "Workout A",
  exercises: [
    { id: "A-1", name: "Bench", sets: 3, reps: "8" },
    { id: "A-2", name: "Row", sets: 3, reps: "10" },
  ],
};

test("migrates a legacy exercise-name key when the name is unique", () => {
  const logs = { Bench: [set(40, 8)] };
  assert.deepEqual(migrateSessionLogs(workout, logs), { "A-1": [set(40, 8)] });
});

test("preserves a legacy key when exercise name is ambiguous", () => {
  const duplicateNames = {
    ...workout,
    exercises: [
      workout.exercises[0],
      { id: "A-3", name: "Bench", sets: 3, reps: "8" },
    ],
  };
  const logs = { Bench: [set(40, 8)] };
  assert.deepEqual(migrateSessionLogs(duplicateNames, logs), logs);
});

test("preserves an existing exercise-ID key", () => {
  const logs = { "A-1": [set(40, 8)] };
  assert.deepEqual(migrateSessionLogs(workout, logs), logs);
});

test("keeps distinct source entries if they resolve to the same target", () => {
  const logs = { "A-1": [set(40, 8)], Bench: [set(42, 8)] };
  assert.deepEqual(migrateSessionLogs(workout, logs), {
    "A-1": [set(40, 8), set(42, 8)],
  });
});

test("retains legacy keys that also occur on Object.prototype", () => {
  const logs = JSON.parse(
    '{"__proto__":[{"weight":0,"reps":4}],"constructor":[{"weight":4,"reps":2}]}',
  );
  assert.deepEqual(migrateSessionLogs(undefined, logs), logs);
});
