import assert from "node:assert/strict";
import test from "node:test";
import { getExercise } from "../src/data/exercises.ts";
import { validateData } from "../src/dataValidation.js";
import { withEquipment } from "../src/domain/equipment.ts";
import { describeSet } from "../src/domain/training.ts";
import { mergeSetup, readSetup } from "../src/domain/setup.ts";
import {
  chooseVariant,
  forgetPinnedVariant,
  variantPreference,
} from "../src/engine/variants.ts";
import {
  plannedExercises,
  prepareWorkout,
  strengthWeek,
  weeklyProgress,
} from "../src/engine/weekly.ts";

const Monday = "2026-04-06";
const Friday = "2026-04-10";
const make = (position, exerciseId) => ({
  id: position,
  name: getExercise(exerciseId).name,
  exerciseId,
  sets: 3,
  reps: "8–12",
});
const template = {
  id: "fixture",
  name: "Syntetická sestava",
  slot: "B",
  varied: true,
  exercises: [
    make("hinge", "rdl-db"),
    make("press", "db-incline-press"),
    make("row", "db-row"),
    make("core", "glute-roller-rollout"),
    make("curl", "db-concentration-curl"),
  ],
};
const kit = [
  { id: "handweight", kind: "dumbbell", name: "Jednoručky", kg: 10, count: 2 },
  { id: "bench", name: "Stabilní lavice", count: 1 },
  { id: "roller", name: "Glute ham roller", kind: "glute-roller", count: 1 },
];
const fixture = () => ({
  workouts: [template],
  sessions: [],
  events: [],
  health: [],
  nutrition: [],
  measurements: [],
  equipment: kit,
});
const options = (data, date = Friday) => plannedExercises(template, data, date);
const workout = (data, date = Friday) =>
  prepareWorkout(template, data, date).exercises;
const sport = (kind, date, props = {}) => ({
  id: kind,
  title: kind,
  kind,
  date,
  recurrence: "none",
  durationMin: 60,
  intensity: "high",
  note: "",
  ...props,
});

test("weekly rotation is stable, retains primary lifts and supports weekly and pinned variants", () => {
  const data = fixture();
  assert.deepEqual(workout(data).slice(0, 3), template.exercises.slice(0, 3));
  assert.deepEqual(workout(data), workout(data));
  const chosen = chooseVariant(
    data,
    template.id,
    "curl",
    "db-hammer-curl",
    Friday,
    false,
  );
  assert.equal(
    workout(chosen).find((e) => e.id === "curl").exerciseId,
    "db-hammer-curl",
  );
  assert.equal(
    variantPreference(chosen, template.id, "curl", "2026-04-17").current,
    undefined,
  );
  const pinned = chooseVariant(
    chosen,
    template.id,
    "curl",
    "db-hammer-curl",
    Friday,
    true,
  );
  assert.equal(
    workout(pinned, "2026-04-17").find((e) => e.id === "curl").exerciseId,
    "db-hammer-curl",
  );
  assert.equal(
    chooseVariant(data, template.id, "curl", "cable-rope-curl", Friday, false),
    data,
  );
  assert.equal(
    variantPreference(
      forgetPinnedVariant(pinned, template.id, "curl"),
      template.id,
      "curl",
      Friday,
    ).pinned,
    undefined,
  );
  assert.deepEqual(
    validateData(JSON.parse(JSON.stringify(pinned)), data).variantPicks,
    pinned.variantPicks.map(({ week, ...entry }) => entry),
  );
});

test("hand-supported rollout requires explicit permission for the user's roller", () => {
  const data = fixture();
  assert.equal(
    options(data)
      .find((e) => e.original.id === "core")
      .keys.includes("glute-roller-rollout"),
    false,
  );
  assert.equal(
    workout(data).find((e) => e.id === "core").exerciseId,
    "dead-bug",
  );
  data.equipment = kit.map((item) =>
    item.id === "roller" ? { ...item, handSupport: true } : item,
  );
  assert.equal(
    workout(data).find((e) => e.id === "core").exerciseId,
    "glute-roller-rollout",
  );
  assert.equal(
    chooseVariant(data, template.id, "core", "roller", Friday, false),
    data,
  );
});

test("an old sore shoulder has no effect, a current area filters stress and a prior illness can be ended", () => {
  const data = fixture();
  data.checkins = [{ date: Monday, pain: "worse", painArea: "shoulder" }];
  assert.ok(workout(data).some((exercise) => exercise.id === "press"));
  assert.equal(weeklyProgress(data, Friday).caution, false);
  data.checkins.push({ date: Friday, pain: "stable", painArea: "shoulder" });
  assert.ok(!workout(data).some((exercise) => exercise.id === "press"));
  assert.ok(workout(data).some((exercise) => exercise.id === "hinge"));
  data.health = [
    {
      id: "ill",
      kind: "illness",
      title: "Test",
      details: "",
      active: true,
      startDate: Monday,
    },
  ];
  assert.equal(workout(data).length, 0);
  assert.equal(strengthWeek(data, Monday)[0].blocked, true);
  data.health[0].active = false;
  assert.equal(strengthWeek(data, Monday)[0].blocked, false);
});

test("matches shorten B, timed dives can move it, and an assigned term can be cancelled for illness", () => {
  const data = fixture();
  data.events = [sport("match", Friday)];
  const entry = strengthWeek(data, Monday)[0];
  assert.equal(entry.day, "2026-04-09");
  assert.ok(
    !workout(data, entry.day).some((exercise) => exercise.id === "press"),
  );
  data.events = [sport("dive", "2026-04-11", { time: "10:00" })];
  assert.equal(strengthWeek(data, Monday)[0].day, "2026-04-09");
  data.events = [sport("strength", Friday, { workoutId: template.id })];
  data.checkins = [{ date: Friday, illness: true }];
  assert.equal(strengthWeek(data, Monday)[0].assigned.status, "planned");
  assert.equal(strengthWeek(data, Monday)[0].ill, true);
});

test("revisions append personal plans and keep old sessions without importing health data", () => {
  const data = fixture();
  data.sessions = [
    {
      id: "saved",
      workoutId: template.id,
      date: Monday,
      logs: {},
      note: "",
      workoutSnapshot: template,
    },
  ];
  const setup = readSetup(
    JSON.stringify({
      format: "fitko-setup-v1",
      id: "fixture-2",
      revisePlans: true,
      workouts: [{ ...template, name: "Nová verze" }],
      health: [{ private: true }],
    }),
  );
  const next = mergeSetup(data, setup);
  assert.equal(next.workouts[0].name, "Nová verze");
  assert.equal(next.planRevisions[0].previous, template);
  assert.equal(next.sessions, data.sessions);
  assert.deepEqual(next.health, []);
  assert.equal(mergeSetup(next, setup), next);
});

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
