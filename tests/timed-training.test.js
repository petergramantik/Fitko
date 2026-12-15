import assert from "node:assert/strict";
import test from "node:test";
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

test("pausing, skipping and restoring a timed entry preserve elapsed time without counting skipped intervals", () => {
const steps = [
  { title: "Testovací cvik", instruction: "První úsek", phase: "work", seconds: 60 },
  { title: "Pauza", instruction: "Přestávka", phase: "rest", seconds: 10 },
  { title: "Druhý cvik", instruction: "Druhý úsek", phase: "work", seconds: 60 },
];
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
    totalIntervals: 2,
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

test("historical timed records preserve their name and steps after a stored plan is renamed", () => {
  const plan = { id: "stored", name: "Vlastní historický plán", kind: "mobility", steps: [
    { title: "Vlastní cvik", instruction: "Vlastní instrukce", phase: "work", seconds: 60 }
  ] };
  const draft = { id: "record", kind: plan.kind, date, planId: plan.id, name: plan.name,
    steps: structuredClone(plan.steps), stepIndex: plan.steps.length, remainingMs: 0,
    elapsedMs: 60000, completedIntervals: 1 };
  const session = recordedTimedSession(draft, 4);
  const dataset = validateData({ ...fixture, timedPlans: [{ ...plan, name: "Nový název" }], sessions: [session] }, fixture);
  assert.equal(projectCalendar([], dataset.sessions, date, date)[0].title, plan.name);
  assert.deepEqual(dataset.sessions[0].timedActivity.steps, plan.steps);
  assert.throws(() => validateData({ ...fixture, timedPlans: [plan, plan] }, fixture), /timed plans/);
});
