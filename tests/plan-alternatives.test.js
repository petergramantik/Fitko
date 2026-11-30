import assert from "node:assert/strict";
import test from "node:test";
import {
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
