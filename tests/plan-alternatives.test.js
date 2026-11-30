import assert from "node:assert/strict";
import test from "node:test";
import { timedPlans } from "../src/data/timedRoutines.ts";
import {
  applyTimedAlternative,
  originalTimedExercise,
  planAlternatives,
  replacePlannedExercise,
  replaceTimedExercise,
} from "../src/features/training/planAlternatives.ts";

test("plan replacements use real movement alternatives and respect known limits and equipment", () => {
  const open = new Set();
  assert.ok(planAlternatives("bench", [], open).includes("db-flat-press"));
  assert.ok(
    !planAlternatives(
      "bench",
      [{ id: "band", name: "Odporová guma", count: 1 }],
      open,
    ).includes("db-flat-press"),
  );
  assert.deepEqual(planAlternatives("bench", [], new Set(["shoulder"])), []);
  assert.ok(
    !planAlternatives("roller", [], open).includes("glute-roller-rollout"),
  );
  assert.deepEqual(planAlternatives("seated-hip-90-90", [], open, "mobility"), [
    "half-kneeling-hip-flexor",
  ]);
  assert.deepEqual(
    planAlternatives("seated-hip-90-90", [], new Set(["lower"]), "mobility"),
    [],
  );
  assert.ok(
    planAlternatives("kb-swing", [], open, "hiit").includes(
      "bodyweight-hip-hinge",
    ),
  );
  assert.ok(
    planAlternatives(
      "db-overhead-press",
      [],
      open,
      "strength",
      "db-press",
    ).includes("db-incline-press"),
  );
});

test("timed alternatives keep the original side and instructions after repeated swaps", () => {
  const start = {
    exerciseId: "kb-snatch",
    title: "Kettlebell snatch levou",
    instruction: "Krátký pokyn pro levou ruku.",
    seconds: 25,
    phase: "work",
    round: 3,
  };
  const custom = { id: "custom-hiit", kind: "hiit", name: "Vlastní HIIT" };
  const first = applyTimedAlternative(start, "kb-swing");
  const second = applyTimedAlternative(
    first,
    "bodyweight-hip-hinge",
    originalTimedExercise({ ...custom, steps: [first] }, 0),
  );
  const stored = JSON.parse(JSON.stringify({ ...second, seconds: 27 }));
  const original = originalTimedExercise({ ...custom, steps: [stored] }, 0);
  assert.equal(
    planAlternatives(
      stored.exerciseId,
      [],
      new Set(),
      "hiit",
      undefined,
      original.exerciseId,
    )[0],
    "kb-snatch",
  );
  assert.ok(
    !planAlternatives(
      stored.exerciseId,
      [],
      new Set(["shoulder"]),
      "hiit",
      undefined,
      original.exerciseId,
    ).includes("kb-snatch"),
  );
  assert.deepEqual(applyTimedAlternative(stored, "kb-snatch", original), {
    ...start,
    seconds: 27,
    originalExercise: null,
  });
});

test("a legacy model HIIT plan can recover its matching original interval", () => {
  const plan = structuredClone(
    timedPlans({}).find((item) => item.kind === "hiit"),
  );
  const index = plan.steps.findIndex(
    (step) => step.title === "Kettlebell snatch pravou",
  );
  const baseline = plan.steps[index];
  const legacy = replaceTimedExercise({ ...baseline, seconds: 35 }, "kb-swing");
  plan.steps[index] = legacy;
  assert.equal(legacy.originalExercise, undefined);

  const original = originalTimedExercise(plan, index);
  assert.deepEqual(applyTimedAlternative(legacy, "kb-snatch", original), {
    ...baseline,
    seconds: 35,
    originalExercise: null,
  });
  assert.equal(
    originalTimedExercise({ ...plan, steps: plan.steps.slice(1) }, index - 1),
    undefined,
  );
  plan.steps[index] = { ...legacy, originalExercise: null };
  assert.equal(originalTimedExercise(plan, index), undefined);
});

test("switching strength exercise resets loads; timed replacement preserves its slot", () => {
  const old = {
    id: "strength-position",
    name: "Bench press",
    exerciseId: "bench",
    sets: 3,
    reps: "7–9",
    targetWeight: 25,
    targetUnit: "total",
    availableLoads: [20, 25],
    availableLoadUnit: "total",
  };
  const replacement = replacePlannedExercise(old, "db-floor-press");
  assert.equal(replacement.id, old.id);
  assert.equal(replacement.sets, 3);
  assert.equal(replacement.reps, "7–9");
  assert.equal(replacement.exerciseId, "db-floor-press");
  assert.equal(replacement.targetWeight, undefined);
  assert.equal(replacement.availableLoads, undefined);
  assert.equal(old.targetWeight, 25);
  assert.equal(
    replacePlannedExercise(
      { ...old, exerciseId: "dead-bug" },
      "forearm-side-plank",
    ).reps,
    "15–25",
  );

  const timed = {
    title: "Kettlebell snatch levou",
    exerciseId: "kb-snatch",
    instruction: "Pokyn původního cviku",
    seconds: 22,
    phase: "work",
    round: 3,
  };
  const version = replaceTimedExercise(timed, "kb-squat-press");
  assert.equal(version.exerciseId, "kb-squat-press");
  assert.equal(version.title, "Dřep s tlakem kettlebellu levou");
  assert.equal(version.seconds, 22);
  assert.equal(version.round, 3);
  assert.notEqual(version.instruction, timed.instruction);
  assert.equal(timed.exerciseId, "kb-snatch");
});
