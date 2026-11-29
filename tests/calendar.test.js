import test from "node:test";
import assert from "node:assert/strict";
import { projectCalendar, sessionLoad } from "../src/domain/calendar.ts";

const series = {
  id: "series",
  title: "Syntetická aktivita",
  date: "2026-10-18",
  kind: "table-tennis",
  durationMin: 60,
  recurrence: "weekly",
  intensity: "moderate",
  note: "",
};

test("weekly dates remain calendar dates across the Prague DST transition", () => {
  const result = projectCalendar([series], [], "2026-10-23", "2026-11-09");
  assert.deepEqual(
    result.map((entry) => entry.date),
    ["2026-10-25", "2026-11-01", "2026-11-08"],
  );
});

test("supports legacy seasonality and keeps completed visits outside the scheduled season", () => {
  const event = { ...series, note: "mimo zimu", actualDates: ["2026-12-13"] };
  const result = projectCalendar([event], [], "2026-12-01", "2026-12-24");
  assert.deepEqual(
    result.map((entry) => [entry.date, entry.status]),
    [["2026-12-13", "completed"]],
  );
  assert.equal(result[0].actualDurationMin, undefined);
  assert.equal(sessionLoad(result[0]), undefined);
});

test("moves and cancels only the chosen occurrences, with stable IDs", () => {
  const event = {
    ...series,
    overrides: {
      "2026-10-25": { date: "2026-11-02", status: "confirmed" },
      "2026-11-01": { status: "cancelled" },
    },
  };
  const result = projectCalendar([event], [], "2026-11-01", "2026-11-09");
  assert.deepEqual(
    result.map((entry) => [entry.id, entry.date, entry.status]),
    [
      ["series:2026-11-01", "2026-11-01", "cancelled"],
      ["series:2026-10-25", "2026-11-02", "confirmed"],
      ["series:2026-11-08", "2026-11-08", "planned"],
    ],
  );
});

test("once linked, a strength session appears once and keeps actuals apart from a plan", () => {
  const activity = { ...series, recurrence: "none", kind: "strength" };
  const workout = {
    id: "session",
    date: series.date,
    workoutId: "A",
    logs: {},
    note: "",
    durationMin: 42.5,
    rpe: 0,
    calendarOccurrence: { eventId: activity.id, originalDate: series.date },
  };
  const result = projectCalendar(
    [activity],
    [workout],
    series.date,
    series.date,
  );
  assert.equal(result.length, 1);
  assert.equal(result[0].status, "completed");
  assert.equal(result[0].plannedDurationMin, 60);
  assert.equal(result[0].actualDurationMin, 42.5);
  assert.equal(sessionLoad(result[0]), 0);
  assert.equal(
    projectCalendar([], [workout], series.date, series.date).length,
    1,
  );
});
