import assert from "node:assert/strict";
import test from "node:test";
import {
  prepareTimedPlan,
  routineSteps,
  timedPlans,
  timedStepExerciseId,
} from "../src/data/timedRoutines.ts";
import { getExercise } from "../src/data/exercises.ts";
import { validateData } from "../src/dataValidation.js";
import { projectCalendar } from "../src/domain/calendar.ts";
import { recentWeeks } from "../src/domain/progress.ts";
import {
  endTimedDraft,
  nextTimedStep,
  pauseTimedDraft,
  phaseRemaining,
  recordedTimedSession,
} from "../src/domain/timed.ts";
import { timedReadiness } from "../src/engine/timedReadiness.ts";
import { weeklyProgress } from "../src/engine/weekly.ts";

const date = "2026-04-06";
const fixture = {
  workouts: [],
  events: [],
  sessions: [],
  health: [],
  nutrition: [],
  measurements: [],
};

test("HIIT keeps the five original rounds and separates work, rest and sides", () => {
  const steps = routineSteps("hiit", 20, 30, new Set());
  const work = steps.filter((step) => step.phase === "work");
  assert.deepEqual(
    work.map((step) => [step.round, step.title]),
    [
      [1, "Kettlebell swing"],
      [1, "Jumping jacks"],
      [2, "Kettlebell swing"],
      [2, "Kliky"],
      [3, "Kettlebell snatch levou"],
      [3, "Kettlebell snatch pravou"],
      [4, "Dřep s tlakem kettlebellu levou"],
      [4, "Dřep s tlakem kettlebellu pravou"],
      [5, "Kettlebell swing"],
      [5, "Střídavé výpady vzad"],
    ],
  );
  assert.equal(steps[0].phase, "warmup");
  assert.equal(steps.at(-1).phase, "cooldown");
  assert.ok(work.every((step) => step.seconds === 20));
  assert.deepEqual(
    steps.filter((step) => step.phase === "rest").map((step) => step.seconds),
    Array(9).fill(30),
  );
});

test("timed mobility adapts to current restrictions, HIIT defers near dives and illness", () => {
  const pain = { date, pain: "stable", painArea: "shoulder" };
  const restricted = timedReadiness(
    { ...fixture, checkins: [pain] },
    date,
    "13:00",
  );
  assert.ok(restricted.blocked.hiit);
  assert.equal(restricted.blocked.mobility, undefined);
  assert.ok(restricted.mobility.length > 0);
  assert.ok(
    restricted.mobility.every((move) => !move.title.includes("hrudníku")),
  );
  assert.equal(
    timedReadiness({ ...fixture, checkins: [pain] }, "2026-04-07", "13:00")
      .blocked.hiit,
    undefined,
  );
  const sick = timedReadiness(
    { ...fixture, checkins: [{ date, illness: true }] },
    date,
    "13:00",
  );
  assert.ok(sick.blocked.mobility && sick.blocked.hiit);
  const dive = {
    id: "dive",
    kind: "dive",
    title: "Ponor",
    date: "2026-04-07",
    time: "13:10",
    durationMin: 60,
    intensity: "moderate",
    recurrence: "none",
    note: "",
  };
  const near = timedReadiness(
    { ...fixture, events: [dive] },
    date,
    "13:00",
    15,
  );
  assert.match(near.blocked.hiit, /ponoru/);
  assert.equal(near.blocked.mobility, undefined);
  const loaded = timedReadiness(
    {
      ...fixture,
      checkins: [{ date, fatigue: 4 }],
    },
    date,
    "13:00",
  );
  assert.ok(loaded.advice);
  assert.equal(loaded.blocked.hiit, undefined);
});

test("pausing, skipping and restoring a timed entry preserve elapsed time without counting skipped intervals", () => {
  const steps = routineSteps("mobility", 0, 0, new Set());
  const draft = {
    id: "time-entry",
    kind: "mobility",
    date,
    steps,
    stepIndex: 0,
    remainingMs: 60000,
    activeSince: 1000,
    elapsedMs: 0,
    completedIntervals: 0,
  };
  const paused = pauseTimedDraft(draft, 7000);
  assert.equal(paused.elapsedMs, 6000);
  assert.equal(phaseRemaining(paused, 50000), 54000);
  const restored = validateData(
    JSON.parse(JSON.stringify({ ...fixture, timedDraft: paused })),
    fixture,
  ).timedDraft;
  assert.deepEqual(restored, JSON.parse(JSON.stringify(paused)));
  const first = nextTimedStep(
    { ...restored, activeSince: 7000 },
    100000,
    false,
  );
  assert.equal(first.elapsedMs, 60000);
  assert.equal(first.completedIntervals, 1);
  assert.equal(first.remainingMs, 10000);
  const second = nextTimedStep(first, 100100, true);
  const ended = endTimedDraft(second, 106100);
  const session = recordedTimedSession(ended, 4);
  const dataset = validateData({ ...fixture, sessions: [session] }, fixture);
  assert.equal(ended.elapsedMs, 66000);
  assert.equal(session.durationMin, 1.1);
  assert.deepEqual(session.timedActivity, {
    kind: "mobility",
    name: undefined,
    steps,
    completedIntervals: 1,
    totalIntervals: 6,
  });
  assert.equal(dataset.sessions[0].workoutSnapshot, undefined);
  assert.equal(
    projectCalendar(dataset.events, dataset.sessions, date, date)[0].kind,
    "mobility",
  );
  assert.equal(recentWeeks(dataset, date)[0].strength, 0);
  assert.equal(weeklyProgress(dataset, date).sessions.length, 0);
  assert.throws(
    () =>
      validateData(
        { ...fixture, timedDraft: { ...paused, stepIndex: 400 } },
        fixture,
      ),
    /timed draft/,
  );
});

test("default interval plans link every move to its card and saved versions retain their names", () => {
  const defaults = timedPlans(fixture);
  for (const { steps } of defaults.filter(p=>["timed-mobility","timed-hiit"].includes(p.id)))
    for (const step of steps.filter((step) => step.phase === "work"))
      assert.ok(getExercise(timedStepExerciseId(step))?.technique, step.title);

  const [defaultMobility] = defaults;
  const plan = {
    ...defaultMobility,
    name: "Zkušební mobilita",
    steps: defaultMobility.steps.map((step) =>
      step.exerciseId === "open-book-rotation"
        ? { ...step, title: "Vlastní název rotace" }
        : step,
    ),
  };
  const backup = validateData({ ...fixture, timedPlans: [plan] }, fixture);
  const restored = timedPlans(backup)[0];
  const filtered = prepareTimedPlan(restored, new Set(["shoulder"]));
  assert.ok(filtered.some((step) => step.exerciseId === "wall-ankle-mobility"));
  assert.ok(!filtered.some((step) => step.exerciseId === "open-book-rotation"));
  assert.equal(
    timedStepExerciseId({ ...plan.steps[0], exerciseId: undefined }),
    "wall-ankle-mobility",
  );

  const draft = {
    id: "timed-record",
    kind: plan.kind,
    date,
    planId: plan.id,
    name: plan.name,
    steps: structuredClone(plan.steps),
    stepIndex: plan.steps.length,
    remainingMs: 0,
    elapsedMs: 60000,
    completedIntervals: 1,
  };
  const record = recordedTimedSession(draft, 4);
  const renamed = validateData(
    {
      ...backup,
      timedPlans: [{ ...plan, name: "Nový název" }],
      sessions: [record],
    },
    fixture,
  );
  assert.equal(
    projectCalendar([], renamed.sessions, date, date)[0].title,
    "Zkušební mobilita",
  );
  assert.equal(renamed.sessions[0].timedActivity.steps[0].seconds, 60);
  assert.throws(
    () => validateData({ ...fixture, timedPlans: [plan, plan] }, fixture),
    /timed plans/,
  );
});
