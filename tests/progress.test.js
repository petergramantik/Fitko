import test from "node:test";
import assert from "node:assert/strict";
import {energyBalance} from "../src/domain/progress.ts";
import {validateData} from "../src/dataValidation.js";

test("returns known zero energy balance and leaves a partial day unknown", () => {
  assert.equal(energyBalance({ intakeKcal: 2000 }), undefined);
  assert.equal(energyBalance({ intakeKcal: 2000, expenditureKcal: 2000 }), 0);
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
