import assert from "node:assert/strict";
import test from "node:test";
import { catalogId, exerciseGuideId } from "../src/data/exercises.ts";
import { initial } from "./fixtures/historical-exercises.js";
import { validateData } from "../src/dataValidation.js";
import { projectCalendar } from "../src/domain/calendar.ts";
import { withEquipment } from "../src/domain/equipment.ts";
import { mergeSetup, readSetup, setupSports } from "../src/domain/setup.ts";
import {
  archiveModelPlan,
  draftElapsed,
  lastExerciseSets,
} from "../src/domain/training.ts";
import { recommend } from "../src/engine/recommendation.ts";
import {
  automaticWeeklyProgress,
  nearDive,
  prepareWorkout,
  strengthWeek,
  undoTrainingTarget,
  weeklyProgress,
} from "../src/engine/weekly.ts";

const fixture = () => ({
  workouts: [],
  sessions: [],
  events: [],
  health: [],
  nutrition: [],
  measurements: [],
});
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

test("archiving a model plan preserves its draft, calendar links and legacy history", () => {
  const plan = initial.workouts[0];
  const today = "2026-04-02";
  const data = validateData(
    {
      workouts: [plan, { ...plan, id: "personal" }],
      events: [
        practice("linked", "strength", "2026-04-01", { workoutId: plan.id }),
      ],
      sessions: [
        {
          id: "done",
          workoutId: plan.id,
          date: "2026-04-01",
          note: "",
          logs: {},
          calendarOccurrence: { eventId: "linked", originalDate: "2026-04-01" },
        },
      ],
      draft: { id: "draft", date: today, workout: plan, note: "", logs: {} },
    },
    initial,
  );
  const archived = archiveModelPlan(data, plan.id, true);
  assert.equal(archived.workouts[0].archived, true);
  assert.equal(archived.events, data.events);
  assert.equal(archived.sessions, data.sessions);
  assert.equal(archived.draft, data.draft);
  const personalArchived=archiveModelPlan(archived,"personal",true);
  assert.equal(personalArchived.workouts.find(w=>w.id==="personal").archived,true);
  assert.equal(personalArchived.draft,archived.draft);
  assert.equal(personalArchived.sessions,archived.sessions);
  assert.equal(personalArchived.events,archived.events);
  const reloaded = validateData(JSON.parse(JSON.stringify(archived)), initial);
  assert.equal(reloaded.workouts[0].archived, true);
  assert.equal(reloaded.sessions[0].workoutSnapshot.id, plan.id);
  assert.equal(
    projectCalendar(reloaded.events, reloaded.sessions, "2026-04-01", today)[0]
      .status,
    "completed",
  );
  assert.equal(
    recommend(reloaded, [], today, {
      date: today,
      fatigue: 1,
      sleepHours: 8,
      pain: "none",
      illness: false,
    }).planId,
    undefined,
  );
  assert.equal(
    archiveModelPlan(reloaded, plan.id, false).workouts[0].archived,
    undefined,
  );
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

test("setup import adds only new local records and keeps history and drafts", () => {
  const data = fixture();
  data.draft = { id: "draft" };
  data.sessions = [{ id: "past" }];
  const input = {
    format: "fitko-setup-v1",
    id: "test",
    sportCycle: true,
    equipment: [
      { id: "plate", kind: "plate", name: "Test disk", count: 2, kg: 1.25 },
    ],
  };
  const setup = setupSports(
    readSetup(JSON.stringify(input)),
    "2026-04-03",
    "2026-04-01",
  );
  const next = mergeSetup(data, setup);
  assert.equal(next.equipment[0].kg, 1.25);
  assert.equal(next.sessions, data.sessions);
  assert.equal(next.draft, data.draft);
  assert.equal(mergeSetup(next, setup), next);
  assert.equal(
    projectCalendar(next.events, [], "2026-04-03", "2026-04-04").filter(
      (e) => e.kind === "match",
    ).length,
    2,
  );
  assert.equal(
    projectCalendar(next.events, [], "2026-04-03", "2026-04-03").some(
      (e) => e.kind === "football",
    ),
    false,
  );
  assert.equal(
    projectCalendar(next.events, [], "2026-04-10", "2026-04-10").some(
      (e) => e.kind === "football",
    ),
    true,
  );
  assert.throws(() =>
    validateData(
      { equipment: [{ ...input.equipment[0], count: 0 }] },
      fixture(),
    ),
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

test("moves B before weekend sports and adapts a separate workout snapshot", () => {
  const data = fixture();
  const plan = {
    id: "test-B",
    slot: "B",
    rampUp: true,
    name: "B",
    exercises: [
      entry("hinge", "rdl-db"),
      entry("press", "db-incline-press"),
      entry("legs", "split-squat"),
    ],
  };
  data.workouts = [plan];
  assert.equal(strengthWeek(data, "2026-04-01")[0].day, "2026-04-03");
  assert.equal(prepareWorkout(plan, data, "2026-04-03").exercises[0].sets, 2);
  data.events = [practice("match", "match", "2026-04-03")];
  assert.equal(strengthWeek(data, "2026-04-01")[0].day, "2026-04-02");
  assert.deepEqual(
    prepareWorkout(plan, data, "2026-04-02").exercises.map(
      (exercise) => exercise.id,
    ),
    ["hinge"],
  );
  assert.equal(plan.exercises[0].sets, 3);
});

test("prefill ignores unfinished series and a paused workout keeps measured time", () => {
  const ex = entry("test", "bench");
  const logs = {
    test: [
      { weight: 10, reps: 10, confirmed: false },
      { weight: 15, reps: 8, loadUnit: "total", confirmed: true },
    ],
  };
  assert.equal(
    lastExerciseSets(
      [{ date: "2026-04-03", logs, workoutSnapshot: { exercises: [ex] } }],
      ex,
    ).entries[0].weight,
    15,
  );
  assert.equal(
    draftElapsed({ elapsedMs: 120000, startedAt: 50000 }, 60000),
    130000,
  );
  assert.equal(draftElapsed({ elapsedMs: 120000 }, 90000), 120000);
});

test("auto coach uses balanced plates, measured performance and an undoable version", () => {
  const ex = entry("test-bench", "bench");
  const workout = { id: "test-a", name: "A", slot: "A", exercises: [ex] };
  const data = fixture();
  data.workouts = [workout];
  data.equipment = [
    { id: "bar", kind: "bar", kg: 20, count: 1 },
    { id: "plate", kind: "plate", kg: 1, count: 5 },
  ];
  assert.deepEqual(
    withEquipment(ex, data.equipment).availableLoads,
    [20, 22, 24],
  );
  data.sessions = [
    {
      date: "2026-04-01",
      workoutSnapshot: workout,
      logs: {
        [ex.id]: Array.from({ length: 3 }, () => ({
          weight: 20,
          reps: 12,
          rir: 2,
          techniqueStable: true,
          loadUnit: "total",
        })),
      },
    },
  ];
  assert.equal(weeklyProgress(data, "2026-04-03").suggestions[0].weight, 22);
  assert.equal(automaticWeeklyProgress(data, "2026-04-03"), data);
  const optedIn = {
    ...data,
    coachAuto: true,
    checkins: [
      { date: "2026-04-03", pain: "none", illness: false, fatigue: 2 },
    ],
  };
  const next = automaticWeeklyProgress(optedIn, "2026-04-03");
  assert.equal(next.workouts[0].exercises[0].targetWeight, 22);
  assert.equal(automaticWeeklyProgress(next, "2026-04-03"), next);
  assert.equal(undoTrainingTarget(next).workouts[0], workout);
  assert.equal(
    automaticWeeklyProgress(
      { ...optedIn, checkins: [{ ...optedIn.checkins[0], pain: "worse" }] },
      "2026-04-03",
    ).workouts[0],
    workout,
  );
});
