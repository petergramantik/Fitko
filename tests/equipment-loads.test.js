import assert from "node:assert/strict";
import test from "node:test";
import { getExercise } from "../src/data/exercises.ts";
import { withEquipment } from "../src/domain/equipment.ts";
const make = (position, exerciseId) => ({ id: position, name: getExercise(exerciseId).name, exerciseId, sets: 3, reps: "8–12" });

test("landmine uses plates only", () => {
  const entry = withEquipment(make("squat", "landmine-squat"), [
    { kind: "bar", kg: 15, count: 1 },
    { kind: "plate", kg: 2.5, count: 2 },
  ]);
  assert.deepEqual(entry.availableLoads, [0, 2.5, 5]);
  assert.equal(entry.availableLoadUnit, "landmine-plates");
});
