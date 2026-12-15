import assert from "node:assert/strict";
import test from "node:test";
import { catalogId, exerciseGuideId } from "../src/data/exercises.ts";
import { initial } from "./fixtures/historical-exercises.js";
import { projectCalendar } from "../src/domain/calendar.ts";
import { withEquipment } from "../src/domain/equipment.ts";
import { nearDive } from "../src/engine/diveSpacing.ts";

const practice = (id, kind, date, extra = {}) => ({
  id,
  kind,
  date,
  title: kind,
  durationMin: 60,
  intensity: "high",
  recurrence: "none",
  note: "",
  ...extra,
});
const entry = (id, exerciseId, props = {}) => ({
  id,
  exerciseId,
  name: id,
  sets: 3,
  reps: "8–12",
  ...props,
});

test("only documented model entries receive a specific guide and preserve their catalog identity", () => {
  const plans = initial.workouts.flatMap((workout) => workout.exercises);
  const guide = (id) => plans.find((exercise) => exercise.id === id);
  assert.equal(exerciseGuideId(guide("A-5")), "db-overhead-press");
  assert.equal(exerciseGuideId(guide("B-2")), "db-overhead-press");
  assert.equal(exerciseGuideId(guide("A-6")), "sliding-leg-curl");
  assert.equal(exerciseGuideId(guide("B-9")), "rdl-db");
  assert.equal(catalogId(guide("B-9")), "rdl");
  assert.equal(exerciseGuideId(guide("A-4")), "rdl");
  assert.equal(exerciseGuideId(guide("B-7")), "rotator");
  assert.equal(
    exerciseGuideId({ ...guide("B-9"), exerciseId: "rdl-barbell" }),
    "rdl-barbell",
  );
});

test("historical guide lookup does not change explicit exercise identity", () => {
  assert.equal(
    exerciseGuideId({ id: "legacy-new-id", name: " bench  Press " }),
    "bench",
  );
  assert.equal(
    exerciseGuideId({
      id: "A-3",
      name: "Bench press",
      exerciseId: "db-flat-press",
    }),
    "db-flat-press",
  );
  assert.equal(exerciseGuideId({ id: "A-3", name: "Vlastní cvik" }), undefined);
});

test("known dive times allow exact spacing and unknown times keep a conservative interval", () => {
  const dives = projectCalendar(
    [practice("d", "dive", "2026-04-04", { time: "14:00" })],
    [],
    "2026-04-01",
    "2026-04-08",
  );
  assert.equal(nearDive(dives, "2026-04-03", "13:00", 60), false);
  assert.equal(nearDive(dives, "2026-04-03", "13:30", 60), true);
  assert.equal(nearDive(dives, "2026-04-05", "14:59"), true);
  assert.equal(nearDive(dives, "2026-04-05", "15:00"), false);
  assert.equal(nearDive(dives, "2026-04-03"), true);
  assert.equal(
    nearDive([{ ...dives[0], time: undefined }], "2026-04-05", "17:30"),
    true,
  );
});

test("barbell load choices use balanced plates only", () => {
  const ex = entry("test-bench", "bench");
  const kit = [
    { id: "bar", kind: "bar", kg: 20, count: 1 },
    { id: "plate", kind: "plate", kg: 1, count: 5 },
  ];
  assert.deepEqual(withEquipment(ex, kit).availableLoads, [20, 22, 24]);
});
