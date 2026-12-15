import assert from "node:assert/strict";
import test from "node:test";
import { getExercise } from "../src/data/exercises.ts";
import { withEquipment } from "../src/domain/equipment.ts";
import { describeSet } from "../src/domain/training.ts";
const make = (position, exerciseId) => ({ id: position, name: getExercise(exerciseId).name, exerciseId, sets: 3, reps: "8–12" });

test("landmine uses plates only, and holds and carries keep their distinct measurement labels", () => {
  const entry = withEquipment(make("squat", "landmine-squat"), [
    { kind: "bar", kg: 15, count: 1 },
    { kind: "plate", kg: 2.5, count: 2 },
  ]);
  assert.deepEqual(entry.availableLoads, [0, 2.5, 5]);
  assert.equal(entry.availableLoadUnit, "landmine-plates");
  assert.equal(
    describeSet({
      reps: 20,
      weight: 0,
      loadUnit: "bodyweight",
      repetitionUnit: "seconds",
    }),
    "Vlastní váha × 20 s",
  );
  assert.equal(
    describeSet({
      reps: 12,
      weight: 15,
      loadUnit: "total",
      repetitionUnit: "steps",
    }),
    "15 kg celkem × 12 kroků",
  );
});
