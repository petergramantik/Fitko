import test from "node:test";
import assert from "node:assert/strict";
import { recommend } from "../src/engine/recommendation.ts";

const now = "2026-11-29";
const workouts = ["A", "B"].map((id) => ({
  id,
  name: "Plán " + id,
  exercises: [{ id: "test", reps: "8", sets: 1 }],
}));
const data = {
  workouts,
  sessions: [],
  health: [],
  events: [],
  nutrition: [],
  measurements: [],
};
const checkin = {
  date: now,
  sleepHours: 8,
  fatigue: 2,
  pain: "none",
  illness: false,
};
const activity = (kind, date, status, actualRpe) => ({
  kind,
  date,
  status,
  title: "Syntetická aktivita",
  actualRpe,
});

test("missing data is treated as unknown", () => {
  assert.match(recommend(data, [], now).title, /Doplň/);
  assert.equal(
    recommend(data, [], now, { ...checkin, pain: undefined }).planId,
    undefined,
  );
  assert.match(recommend(data, [], now, checkin).details, /chybí/);
});

test("illness and new pain suppress the workout suggestion", () => {
  assert.match(
    recommend(data, [], now, { ...checkin, pain: "worse" }).title,
    /Přeruš/,
  );
  assert.match(
    recommend(
      { ...data, health: [{ kind: "illness", startDate: now, active: true }] },
      [],
      now,
      checkin,
    ).title,
    /Odlož/,
  );
  assert.equal(
    recommend(
      {
        ...data,
        health: [{ kind: "illness", startDate: "2026-12-01", active: true }],
      },
      [],
      now,
      checkin,
    ).planId,
    "A",
  );
});

test("dives and matches use calendar dates while actual RPE uses completed records", () => {
  assert.match(
    recommend(data, [activity("dive", "2026-11-30", "planned")], now, checkin)
      .details,
    /DAN/,
  );
  assert.equal(
    recommend(data, [activity("dive", "2026-11-30", "cancelled")], now, checkin)
      .planId,
    "A",
  );
  assert.match(
    recommend(
      data,
      [activity("match", "2026-11-30", "confirmed")],
      now,
      checkin,
    ).title,
    /rezervu/,
  );
  assert.match(
    recommend(
      data,
      [activity("football", "2026-11-28", "completed", 8)],
      now,
      checkin,
    ).title,
    /lehčí/,
  );
  assert.equal(
    recommend(
      data,
      [activity("football", "2026-11-28", "planned", 8)],
      now,
      checkin,
    ).planId,
    "A",
  );
});

test("alternates available A/B plans using earlier records", () => {
  const prior = { ...data, sessions: [{ date: "2026-11-22", workoutId: "A" }] };
  assert.equal(recommend(prior, [], now, checkin).planId, "B");
  assert.equal(
    recommend({ ...prior, workouts: [workouts[0]] }, [], now, checkin).planId,
    "A",
  );
});
