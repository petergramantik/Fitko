import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import test from "node:test";
import {
  catalogId,
  exerciseDatabase,
  exerciseGuideId,
  getExercise,
} from "../src/data/exercises.ts";
import { initial } from "./fixtures/historical-exercises.js";

test("every exercise in the default plans has a technical card or an explicit choice of verified variants", () => {
  for (const workout of initial.workouts) {
    for (const exercise of workout.exercises) {
      const guide = getExercise(exerciseGuideId(exercise));
      assert.ok(guide, exercise.id);
      if (!guide.technique) {
        assert.ok(guide.variantPrompt);
        assert.ok(guide.alternatives.length > 1);
        for (const variant of guide.alternatives) {
          assert.ok(getExercise(variant)?.technique, variant);
        }
      }
    }
  }
});

test("every concrete catalog card includes three distinct phases, corrections and sources", () => {
  for (const [id, exercise] of Object.entries(exerciseDatabase)) {
    for (const alternative of exercise.alternatives) {
      assert.ok(getExercise(alternative)?.technique, `${id} → ${alternative}`);
    }
    const guide = exercise.technique;
    if (!guide) {
      assert.ok(exercise.variantPrompt, id);
      assert.ok(exercise.alternatives.length > 1, id);
      continue;
    }

    assert.equal(guide.phases.length, 3, id);
    assert.equal(new Set(guide.phases.map(([label]) => label)).size, 3, id);
    assert.ok(
      guide.phases.every(
        ([label, description]) => label.trim() && description.trim(),
      ),
      id,
    );
    assert.ok(
      guide.setup.trim() &&
        guide.breathing.trim() &&
        guide.safety.trim() &&
        guide.check.trim(),
      id,
    );
    assert.ok(
      guide.errors.length > 1 &&
        guide.errors.every(
          ([error, correction]) => error.trim() && correction.trim(),
        ),
      id,
    );
    assert.ok(
      guide.sources.length > 0 &&
        guide.sources.every(
          ({ label, url }) =>
            label.trim() && new URL(url).protocol === "https:",
        ),
      id,
    );
  }
});

test("an explicit exercise choice wins without regrouping historical B-10 records", () => {
  const mixed = initial.workouts[1].exercises.find(
    (exercise) => exercise.id === "B-10",
  );
  assert.equal(catalogId(mixed), undefined);
  assert.equal(exerciseGuideId(mixed), "roller-or-knees");
  assert.equal(exerciseGuideId({ ...mixed, exerciseId: "knees" }), "knees");
  assert.equal(
    exerciseGuideId({ ...mixed, name: "Můj vlastní cvik" }),
    undefined,
  );
});

test("reviewed phase diagrams cover every phase within the bounds of a local asset", () => {
  for (const [id, exercise] of Object.entries(exerciseDatabase)) {
    if (!exercise.technique) continue;
    const diagram = exercise.phaseIllustrations;
    assert.ok(diagram, id);
    assert.equal(diagram.status, "reviewed");
    assert.ok(
      existsSync(
        new URL(
          `../src/assets/exercises/${diagram.asset}.webp`,
          import.meta.url,
        ),
      ),
    );
    assert.equal(diagram.frames.length, exercise.technique.phases.length);
    assert.deepEqual(
      diagram.frames
        .map(({ crop }) => crop)
        .filter(
          ([x, y, width, height]) =>
            x < 0 ||
            y < 0 ||
            width <= 0 ||
            height <= 0 ||
            x + width > diagram.width ||
            y + height > diagram.height,
        ),
      [],
    );
  }
});
