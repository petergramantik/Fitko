import test from "node:test";
import assert from "node:assert/strict";
import { validateData, validDate } from "../src/dataValidation.js";

const initial = {
  workouts: [
    {
      id: "A",
      name: "Plan A",
      exercises: [{ id: "A-1", name: "Row", sets: 3, reps: "8" }],
    },
  ],
  sessions: [],
  measurements: [],
  events: [],
  health: [],
  nutrition: [],
};
const valid = {
  workouts: initial.workouts,
  sessions: [],
  measurements: [],
  events: [],
  health: [],
  nutrition: [],
};

test("accepts a valid backup and fills absent collections", () => {
  const result = validateData({ workouts: initial.workouts }, initial);
  assert.deepEqual(result.sessions, []);
  assert.deepEqual(result.nutrition, []);
});
test("rejects a non-object backup", () => {
  assert.throws(() => validateData(null, initial), /Invalid data/);
  assert.throws(() => validateData([], initial), /Invalid data/);
});
test("rejects malformed collection types", () => {
  assert.throws(
    () => validateData({ ...valid, sessions: {} }, initial),
    /Invalid sessions/,
  );
});
test("rejects impossible calendar dates", () => {
  assert.equal(validDate("2024-02-29"), true);
  assert.equal(validDate("2025-02-29"), false);
  assert.throws(
    () =>
      validateData(
        {
          ...valid,
          sessions: [{ id: "s", workoutId: "A", date: "2025-02-29", logs: {} }],
        },
        initial,
      ),
    /Invalid sessions/,
  );
});
test("rejects duplicate exercise IDs", () => {
  const workouts = [
    {
      ...initial.workouts[0],
      exercises: [
        ...initial.workouts[0].exercises,
        { id: "A-1", name: "Press", sets: 2, reps: "8" },
      ],
    },
  ];
  assert.throws(
    () => validateData({ ...valid, workouts }, initial),
    /Duplicate exercise IDs/,
  );
});
test("rejects invalid measurement values", () => {
  assert.throws(
    () =>
      validateData(
        {
          ...valid,
          measurements: [
            { id: "m", date: "2026-01-01", weight: -1, fat: 20, muscle: 30 },
          ],
        },
        initial,
      ),
    /Invalid measurements/,
  );
});
test("rejects invalid workout log values", () => {
  assert.throws(
    () =>
      validateData(
        {
          ...valid,
          sessions: [
            {
              id: "s",
              workoutId: "A",
              date: "2026-01-01",
              logs: { "A-1": [{ weight: -1, reps: 8 }] },
            },
          ],
        },
        initial,
      ),
    /Invalid sessions/,
  );
});
test("assigns deterministic IDs to legacy exercises without mutating the backup", () => {
  const legacy = {
    ...valid,
    workouts: [
      {
        id: "legacy",
        name: "Legacy",
        exercises: [
          { name: "Squat", sets: 3, reps: "8" },
          { name: "Press", sets: 2, reps: "10" },
        ],
      },
    ],
  };
  const original = structuredClone(legacy);
  const first = validateData(legacy, initial);
  const second = validateData(legacy, initial);
  assert.deepEqual(
    first.workouts[0].exercises.map((e) => e.id),
    ["legacy-exercise-1", "legacy-exercise-2"],
  );
  assert.deepEqual(
    second.workouts[0].exercises.map((e) => e.id),
    ["legacy-exercise-1", "legacy-exercise-2"],
  );
  assert.deepEqual(legacy, original);
});

test("uses the historical snapshot when migrating names and preserves the snapshot on reload", () => {
  const snapshot = {
    ...initial.workouts[0],
    exercises: [{ id: "old", name: "Press", sets: 1, reps: "5" }],
  };
  const logs = { Press: [{ weight: 12.5, reps: 5 }] };
  const session = {
    id: "s",
    workoutId: "A",
    date: "2026-01-01",
    logs,
    workoutSnapshot: snapshot,
  };
  const data = validateData({ ...valid, sessions: [session] }, initial);
  assert.deepEqual(data.sessions[0].logs, { old: logs.Press });
  assert.deepEqual(data.sessions[0].workoutSnapshot, snapshot);
  assert.deepEqual(validateData(data, initial), data);
});

test("migrates legacy snapshots as inferred and preserves records without a current plan", () => {
  const legacy = {
    id: "s",
    workoutId: "A",
    date: "2026-01-01",
    logs: { Row: [{ weight: 0, reps: 6 }] },
  };
  const gone = { ...legacy, id: "gone", workoutId: "missing" };
  const data = validateData({ ...valid, sessions: [legacy, gone] }, initial);
  assert.equal(data.sessions[0].snapshotInferred, true);
  assert.deepEqual(data.sessions[0].logs["A-1"], legacy.logs.Row);
  assert.equal(data.sessions[1].workoutSnapshot, undefined);
  assert.deepEqual(data.sessions[1].logs, gone.logs);
});

test("rejects malformed snapshots, unknown schema versions and unrelated JSON", () => {
  const legacy = { id: "s", workoutId: "A", date: "2026-01-01", logs: {} };
  for (const snapshot of [null, {}, { ...initial.workouts[0], id: "B" }]) {
    assert.throws(() =>
      validateData(
        { ...valid, sessions: [{ ...legacy, workoutSnapshot: snapshot }] },
        initial,
      ),
    );
  }
  assert.throws(
    () => validateData({ ...valid, schemaVersion: 2 }, initial),
    /Unsupported schema/,
  );
  assert.throws(() => validateData({}, initial), /Invalid data/);
});

test("retains duplicate legacy records and does not reuse a reserved ID", () => {
  const legacy = { id: "s", workoutId: "A", date: "2026-01-01", logs: {} };
  const data = validateData(
    { ...valid, sessions: [legacy, { ...legacy, id: "s-2" }, legacy] },
    initial,
  );
  assert.deepEqual(
    data.sessions.map((s) => s.id),
    ["s", "s-2", "s-3"],
  );
});

test("validates a draft independently from the current plan and preserves unfinished entries", () => {
  const draft = {
    id: "d",
    date: "2026-01-01",
    workout: initial.workouts[0],
    note: "",
    logs: { "A-1": [{ weight: 12.5, reps: 0 }] },
  };
  const data = validateData({ ...valid, workouts: [], draft }, initial);
  assert.deepEqual(data.draft, draft);
  assert.throws(
    () =>
      validateData(
        { ...valid, draft: { ...draft, date: "2026-02-30" } },
        initial,
      ),
    /Invalid draft/,
  );
});
