import test from "node:test";
import assert from "node:assert/strict";
import {
  collectExerciseLogs,
  energyBalance,
  exercisePoints,
} from "../src/domain/progress.ts";
import { progression } from "../src/engine/progression.ts";
import { validateData } from "../src/dataValidation.js";

const ex = {
  id: "A-3",
  name: "Bench press",
  reps: "6–8",
  sets: 2,
  availableLoads: [20, 24, 22],
  availableLoadUnit: "total",
};
const workout = { id: "A", name: "Syntetický plán", exercises: [ex] };
const good = {
  reps: 8,
  weight: 20,
  loadUnit: "total",
  techniqueStable: true,
  rir: 2,
};

test("does not pool working load, assistance and older entries without specified units", () => {
  const data = {
    id: "s",
    date: "2026-11-29",
    workoutId: workout.id,
    workoutSnapshot: workout,
    logs: {
      "A-3": [
        good,
        { ...good, weight: 10, loadUnit: "assistance" },
        { weight: 40, reps: 6 },
      ],
    },
  };
  const bench = collectExerciseLogs([data]).get("bench");
  assert.deepEqual(
    bench.samples.map((item) => item.unit),
    ["total", "assistance", "legacy"],
  );
  assert.equal(exercisePoints(bench.samples, "total", "volume")[0].value, 160);
  assert.equal(
    exercisePoints(bench.samples, "assistance", "weight")[0].value,
    10,
  );
});

test("returns known zero energy balance and leaves a partial day unknown", () => {
  assert.equal(energyBalance({ intakeKcal: 2000 }), undefined);
  assert.equal(energyBalance({ intakeKcal: 2000, expenditureKcal: 2000 }), 0);
});

test("progression requires target reps, technique and reserve, and picks an available step", () => {
  assert.deepEqual(progression(ex, [good, good]), {
    weight: 22,
    unit: "total",
    target: 8,
  });
  assert.equal(progression(ex, [good, { ...good, rir: 0 }]), undefined);
  assert.equal(
    progression(ex, [good, { ...good, techniqueStable: undefined }]),
    undefined,
  );
  assert.equal(progression(ex, [good, { ...good, reps: 7 }]), undefined);
  assert.equal(progression(ex, [good]), undefined);
  assert.equal(
    progression(ex, [
      { ...good, loadUnit: "total" },
      { ...good, loadUnit: "per-hand" },
    ]),
    undefined,
  );
  const assisted = { ...good, loadUnit: "assistance", weight: 24 };
  assert.equal(
    progression({ ...ex, availableLoadUnit: "assistance" }, [
      assisted,
      assisted,
    ]).weight,
    22,
  );
});

test("keeps legacy measurement records and validates new, partial measurements with explicit units", () => {
  const initial = {
    workouts: [],
    sessions: [],
    measurements: [],
    events: [],
    health: [],
    nutrition: [],
  };
  const legacy = {
    id: "legacy",
    date: "2026-11-29",
    weight: 80,
    fat: 24,
    muscle: 40,
  };
  const entry = {
    id: "new",
    date: "2026-11-30",
    muscle: 42.5,
    muscleUnit: "kg",
    note: "",
  };
  const normalized = validateData(
    { ...initial, measurements: [legacy], bodyEntries: [entry] },
    initial,
  );
  assert.equal(normalized.measurements[0].muscle, 40);
  assert.deepEqual(normalized.bodyEntries, [entry]);
  assert.throws(
    () =>
      validateData(
        { ...initial, bodyEntries: [{ ...entry, muscleUnit: undefined }] },
        initial,
      ),
    /Invalid body entries/,
  );
});
