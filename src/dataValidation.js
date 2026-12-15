import { migrateSessionLogs } from "./sessionLogMigration.js";
import { validMetric } from "./domain/bodyMetrics.ts";

const collections = [
  "workouts",
  "sessions",
  "measurements",
  "events",
  "health",
  "nutrition",
  "checkins",
  "bodyEntries",
  "equipment",
];
const object = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
const text = (v) => typeof v === "string";
const nonnegative = (v) => Number.isFinite(v) && v >= 0;
const percentage = (v) => nonnegative(v) && v <= 100;
const optionalText = (v) => v === undefined || text(v);

const validPlanMetadata = value => optional(value.regular,v=>typeof v==="boolean") && optionalText(value.group) && optional(value.category,v=>["strength","mobility","hiit","table-tennis","footwork"].includes(v));
function workout(value) {
  if (
    !object(value) ||
    !text(value.id) ||
    !text(value.name) ||
    !validPlanMetadata(value) ||
    (value.slot !== undefined && !["A", "B"].includes(value.slot)) ||
    (value.varied !== undefined && typeof value.varied !== "boolean") ||
    (value.rampUp !== undefined && typeof value.rampUp !== "boolean") ||
    (value.archived !== undefined && typeof value.archived !== "boolean") ||
    !Array.isArray(value.exercises) ||
    !value.exercises.every(
      (e) =>
        object(e) &&
        text(e.name) &&
        text(e.reps) &&
        optionalText(e.exerciseId) &&
        optionalText(e.plannedName) &&
        (e.targetWeight === undefined || nonnegative(e.targetWeight)) &&
        (e.targetUnit === undefined ||
          ["total", "per-hand", "assistance", "landmine-plates"].includes(
            e.targetUnit,
          )) &&
        (e.availableLoadUnit === undefined ||
          ["total", "per-hand", "assistance", "landmine-plates"].includes(
            e.availableLoadUnit,
          )) &&
        (e.availableLoads === undefined ||
          (Array.isArray(e.availableLoads) &&
            e.availableLoads.every(nonnegative))) &&
        (e.id === undefined || (text(e.id) && e.id.trim())) &&
        Number.isSafeInteger(e.sets) &&
        e.sets > 0,
    )
  )
    throw Error("Invalid workouts");

  const used = new Set(
    value.exercises.filter((e) => e.id !== undefined).map((e) => e.id),
  );
  if (used.size !== value.exercises.filter((e) => e.id !== undefined).length) {
    throw Error("Duplicate exercise IDs");
  }
  const exercises = value.exercises.map((e, i) => {
    if (e.id !== undefined) return { ...e };
    const base = `${value.id}-exercise-${i + 1}`;
    let id = base;
    for (let suffix = 2; used.has(id); suffix++) id = `${base}-${suffix}`;
    used.add(id);
    return { ...e, id };
  });
  return { ...value, exercises };
}

function validLogs(logs, number) {
  return (
    object(logs) &&
    Object.values(logs).every(
      (sets) =>
        Array.isArray(sets) &&
        sets.every(
          (set) =>
            object(set) &&
            number(set.weight) &&
            number(set.reps) &&
            (set.confirmed === undefined ||
              typeof set.confirmed === "boolean") &&
            (set.techniqueStable === undefined ||
              typeof set.techniqueStable === "boolean") &&
            (set.weightEntered === undefined ||
              typeof set.weightEntered === "boolean") &&
            (set.rir === undefined ||
              (Number.isInteger(set.rir) && set.rir >= 0 && set.rir <= 10)) &&
            (set.loadUnit === undefined ||
              [
                "total",
                "per-hand",
                "bodyweight",
                "assistance",
                "unmeasured",
                "landmine-plates",
              ].includes(set.loadUnit)) &&
            (set.repetitionUnit === undefined ||
              ["seconds", "steps"].includes(set.repetitionUnit)),
        ),
    )
  );
}

const validRpe = (value) =>
  Number.isInteger(value) && value >= 0 && value <= 10;
const validTimedKind = (kind) => kind === "mobility" || kind === "hiit";
const count = (value) => Number.isSafeInteger(value) && value >= 0;
const nonempty = (value) => text(value) && !!value.trim();
const validTimedSteps = (steps) =>
  Array.isArray(steps) &&
  steps.length <= 40 &&
  steps.some((step) => object(step) && step.phase === "work") &&
  steps.every(
    (step) =>
      object(step) &&
      nonempty(step.title) &&
      text(step.instruction) &&
      Number.isSafeInteger(step.seconds) &&
      step.seconds >= 1 &&
      step.seconds <= 600 &&
      ["warmup", "work", "rest", "cooldown"].includes(step.phase) &&
      optional(step.exerciseId, nonempty) &&
      optional(
        step.originalExercise,
        (original) =>
          original === null ||
          (step.phase === "work" &&
            object(original) &&
            nonempty(original.exerciseId) &&
            nonempty(original.title) &&
            text(original.instruction)),
      ) &&
      optional(
        step.round,
        (round) => count(round) && round >= 1 && round <= 40,
      ),
  );
const validTimedResult = (value) =>
  object(value) &&
  validTimedKind(value.kind) &&
  optional(value.name, nonempty) &&
  optional(value.steps, validTimedSteps) &&
  count(value.completedIntervals) &&
  count(value.totalIntervals) &&
  value.totalIntervals > 0 &&
  value.completedIntervals <= value.totalIntervals &&
  (!value.steps ||
    value.totalIntervals ===
      value.steps.filter((step) => step.phase === "work").length);
const positive = (value) => Number.isFinite(value) && value > 0;
const activityIntensity = (value) =>
  ["low", "moderate", "high"].includes(value);
const optional = (value, predicate) => value === undefined || predicate(value);
const validTime = (value) =>
  text(value) && /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
const validOccurrenceRef = (value) =>
  object(value) && text(value.eventId) && validDate(value.originalDate);
const validActivityMetrics = (entry) =>
  optional(entry.durationMin, positive) &&
  optional(entry.rpe, validRpe) &&
  optional(entry.calendarOccurrence, validOccurrenceRef);
const validOverride = (entry) =>
  object(entry) &&
  ["planned", "confirmed", "completed", "cancelled"].includes(entry.status) &&
  optional(entry.date, validDate) &&
  optional(entry.time, validTime) &&
  optionalText(entry.title) &&
  optional(entry.durationMin, positive) &&
  optional(entry.intensity, activityIntensity) &&
  optional(entry.actualDurationMin, positive) &&
  optional(entry.actualRpe, validRpe) &&
  optional(entry.actualIntensity, activityIntensity);

function normalizeDraft(value) {
  if (
    !object(value) ||
    !text(value.id) ||
    !validDate(value.date) ||
    !text(value.note) ||
    !validLogs(value.logs, Number.isFinite) ||
    !validActivityMetrics(value) ||
    !optional(value.startedAt, positive) ||
    !optional(value.elapsedMs, nonnegative) ||
    (value.setCounts !== undefined &&
      (!object(value.setCounts) ||
        !Object.values(value.setCounts).every(
          (count) => Number.isSafeInteger(count) && count >= 1 && count <= 30,
        ))) ||
    (value.exerciseIndex !== undefined &&
      (!Number.isSafeInteger(value.exerciseIndex) ||
        value.exerciseIndex < 0)) ||
    (value.restUntil !== undefined && !nonnegative(value.restUntil)) ||
    (value.skipped !== undefined &&
      (!Array.isArray(value.skipped) || !value.skipped.every(text)))
  )
    throw Error("Invalid draft");
  const plan = workout(value.workout);
  if (!plan.exercises.length) throw Error("Empty draft workout");
  return { ...value, workout: plan };
}

function validTimedDraft(value) {
  if (
    !object(value) ||
    !text(value.id) ||
    !validDate(value.date) ||
    !validTimedKind(value.kind) ||
    !optional(value.planId, nonempty) ||
    !optional(value.name, nonempty) ||
    !validTimedSteps(value.steps) ||
    !count(value.stepIndex) ||
    value.stepIndex > value.steps.length ||
    !nonnegative(value.elapsedMs) ||
    !optional(value.activeSince, positive) ||
    !nonnegative(value.remainingMs)
  )
    return false;
  const step = value.steps[value.stepIndex];
  const completed = value.steps.slice(0, value.stepIndex);
  return (
    count(value.completedIntervals) &&
    value.completedIntervals <=
      completed.filter((step) => step.phase === "work").length &&
    value.elapsedMs <=
      1000 * value.steps.reduce((total, step) => total + step.seconds, 0) &&
    (step
      ? value.remainingMs <= step.seconds * 1000
      : value.remainingMs === 0 && value.activeSince === undefined)
  );
}

export function migrateLegacyDraft(value, workouts, date) {
  if (
    !object(value) ||
    !text(value.wid) ||
    !text(value.note) ||
    !validLogs(value.logs, Number.isFinite)
  )
    throw Error("Invalid legacy draft");
  const plan = workouts.find((w) => w.id === value.wid);
  if (!plan?.exercises.length) throw Error("Missing legacy draft workout");
  return normalizeDraft({
    id: `legacy-draft-${value.wid}-${date}`,
    date,
    workout: plan,
    logs: migrateSessionLogs(plan, value.logs),
    note: value.note,
  });
}

// Older versions accepted duplicate record IDs. Assign new IDs without dropping records.
function distinctRecords(records) {
  const reserved = new Set(records.map((v) => v.id));
  const seen = new Set();
  return records.map((record) => {
    let id = record.id;
    if (seen.has(id)) {
      for (let suffix = 2; reserved.has(id); suffix++)
        id = `${record.id}-${suffix}`;
      reserved.add(id);
    }
    seen.add(id);
    return { ...record, id };
  });
}

export function validateData(value, initial) {
  if (!object(value) || !collections.some((k) => Object.hasOwn(value, k)))
    throw Error("Invalid data");
  if (value.schemaVersion !== undefined && value.schemaVersion !== 1)
    throw Error("Unsupported schema");
  if(value.planFormat!==undefined&&value.planFormat!==2)throw Error("Unsupported plan format");
  if(value.planFormat===2&&(value.workouts?.length||value.timedPlans?.length||value.draft||value.timedDraft||value.events?.some(e=>e?.workoutId)))throw Error("Mixed plan formats");
  for (const key of collections) {
    if (value[key] !== undefined && !Array.isArray(value[key]))
      throw Error("Invalid " + key);
  }

  const workouts = (value.workouts ?? (value.planFormat===2?[]:initial.workouts)).map(workout);
  if (new Set(workouts.map((w) => w.id)).size !== workouts.length)
    throw Error("Duplicate workout IDs");
  const rawSessions = value.sessions ?? [];
  if (
    !rawSessions.every(
      (v) =>
        object(v) &&
        text(v.id) &&
        text(v.workoutId) &&
        validDate(v.date) &&
        validLogs(v.logs, nonnegative) &&
        validActivityMetrics(v) &&
        optional(
          v.timedActivity,
          (result) =>
            validTimedResult(result) &&
            !v.calendarOccurrence &&
            !Object.keys(v.logs).length &&
            positive(v.durationMin),
        ),
    )
  )
    throw Error("Invalid sessions");
  const sessions = rawSessions.map((v) => {
    const snapshot = v.timedActivity
      ? undefined
      : v.workoutSnapshot === undefined
        ? workouts.find((w) => w.id === v.workoutId)
        : workout(v.workoutSnapshot);
    if (snapshot && snapshot.id !== v.workoutId)
      throw Error("Invalid workout snapshot");
    return {
      ...v,
      note: text(v.note) ? v.note : "",
      logs: migrateSessionLogs(snapshot, v.logs),
      workoutSnapshot: snapshot,
      snapshotInferred: Boolean(
        snapshot &&
          (v.workoutSnapshot === undefined || v.snapshotInferred === true),
      ),
    };
  });

  const measurements = value.measurements ?? [];
  if (
    !measurements.every(
      (v) =>
        object(v) &&
        text(v.id) &&
        validDate(v.date) &&
        Number.isFinite(v.weight) &&
        v.weight > 0 &&
        percentage(v.fat) &&
        percentage(v.muscle) &&
        (v.waist === undefined || (Number.isFinite(v.waist) && v.waist > 0)),
    )
  )
    throw Error("Invalid measurements");

  const events = value.events ?? [];
  if (
    !events.every(
      (v) =>
        object(v) &&
        text(v.id) &&
        text(v.title) &&
        validDate(v.date) &&
        optional(v.time, validTime) &&
        optionalText(v.workoutId) &&
        optional(v.portablePlan, p => object(p) && text(p.packageId) && text(p.variantId) && !v.workoutId) &&
        optional(v.skipMatchDays, (value) => typeof value === "boolean") &&
        Number.isFinite(v.durationMin) &&
        v.durationMin > 0 &&
        [
          "table-tennis",
          "match",
          "football",
          "dive",
          "strength",
          "other",
        ].includes(v.kind) &&
        ["low", "moderate", "high"].includes(v.intensity) &&
        ["none", "weekly", "biweekly"].includes(v.recurrence) &&
        optional(v.endDate, validDate) &&
        optional(
          v.overrides,
          (value) =>
            object(value) &&
            Object.entries(value).every(
              ([date, override]) => validDate(date) && validOverride(override),
            ),
        ) &&
        (v.seasonal === undefined || typeof v.seasonal === "boolean") &&
        (v.actualDates === undefined ||
          (Array.isArray(v.actualDates) && v.actualDates.every(validDate))),
    )
  )
    throw Error("Invalid events");

  const health = value.health ?? [];
  if (
    !health.every(
      (v) =>
        object(v) &&
        optional(v.area, (area) =>
          ["shoulder", "back", "lower", "other"].includes(area),
        ) &&
        text(v.id) &&
        text(v.title) &&
        validDate(v.startDate) &&
        ["illness", "injury", "limitation"].includes(v.kind) &&
        typeof v.active === "boolean" &&
        (v.endDate === undefined ||
          (validDate(v.endDate) && v.endDate >= v.startDate)),
    )
  )
    throw Error("Invalid health");

  const nutrition = value.nutrition ?? [];
  if (
    !nutrition.every(
      (v) =>
        object(v) &&
        text(v.id) &&
        validDate(v.date) &&
        optionalText(v.source) &&
        ["intakeKcal", "expenditureKcal", "proteinG", "carbsG", "fatG"].every(
          (key) => v[key] === undefined || nonnegative(v[key]),
        ),
    )
  )
    throw Error("Invalid nutrition");

  const bodyEntries = value.bodyEntries ?? [];
  if (
    !bodyEntries.every(
      (entry) =>
        object(entry) &&
        text(entry.id) &&
        validDate(entry.date) &&
        optional(
          entry.time,
          (time) =>
            text(time) && /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(time),
        ) &&
        optional(entry.weight, positive) &&
        optional(entry.fat, percentage) &&
        optional(entry.water, percentage) &&
        optional(entry.waist, positive) &&
        optional(
          entry.muscleUnit,
          (unit) => unit === "kg" || unit === "percent",
        ) &&
        optional(entry.muscle, (amount) =>
          entry.muscleUnit === "kg"
            ? nonnegative(amount)
            : entry.muscleUnit === "percent" && percentage(amount),
        ) &&
        optional(
          entry.analysis,
          (analysis) =>
            object(analysis) &&
            ["image", "csv", "json"].includes(analysis.format) &&
            optional(
              analysis.fingerprint,
              (hash) => text(hash) && /^[a-f0-9]{64}$/.test(hash),
            ) &&
            object(analysis.values) &&
            Object.keys(analysis.values).length > 0 &&
            Object.entries(analysis.values).every(([key, amount]) =>
              validMetric(key, amount),
            ),
        ) &&
        (entry.analysis ||
          ["weight", "fat", "muscle", "waist", "water"].some(
            (field) => entry[field] !== undefined,
          )),
    )
  )
    throw Error("Invalid body entries");

  const checkins = value.checkins ?? [];
  if (
    !checkins.every(
      (entry) =>
        object(entry) &&
        validDate(entry.date) &&
        optional(
          entry.sleepHours,
          (hours) => nonnegative(hours) && hours <= 24,
        ) &&
        optional(
          entry.fatigue,
          (fatigue) =>
            Number.isInteger(fatigue) && fatigue >= 1 && fatigue <= 5,
        ) &&
        optional(entry.pain, (pain) =>
          ["none", "stable", "worse"].includes(pain),
        ) &&
        optional(entry.painArea, (area) =>
          ["shoulder", "back", "lower", "other"].includes(area),
        ) &&
        optional(entry.illness, (illness) => typeof illness === "boolean"),
    ) ||
    new Set(checkins.map((entry) => entry.date)).size !== checkins.length
  )
    throw Error("Invalid checkins");

  const notes = (records) =>
    distinctRecords(records).map((v) => ({
      ...v,
      note: text(v.note) ? v.note : "",
    }));
  const equipment = value.equipment ?? [];
  if (
    !equipment.every(
      (item) =>
        object(item) &&
        text(item.id) &&
        item.id.trim() &&
        text(item.name) &&
        item.name.trim() &&
        Number.isSafeInteger(item.count) &&
        item.count > 0 &&
        optional(item.kind, (kind) =>
          [
            "dumbbell",
            "kettlebell",
            "bar",
            "plate",
            "landmine",
            "glute-roller",
            "ab-wheel",
            "cable-handle",
          ].includes(kind),
        ) &&
        optional(item.kg, positive) &&
        optional(item.handSupport, (flag) => typeof flag === "boolean"),
    ) ||
    new Set(equipment.map((item) => item.id)).size !== equipment.length
  )
    throw Error("Invalid equipment");
  const planRevisions = value.planRevisions ?? [];
  if (!Array.isArray(planRevisions)) throw Error("Invalid plan revisions");
  const revisions = planRevisions.map((revision) => {
    if (!object(revision)) throw Error("Invalid plan revision");
    const previous = workout(revision.previous);
    const next = workout(revision.next);
    if (previous.id !== next.id) throw Error("Invalid plan revision");
    return { previous, next };
  });
  const setupIds = value.setupIds ?? [];
  if (!Array.isArray(setupIds) || !setupIds.every(text))
    throw Error("Invalid setup IDs");
  if (
    !optional(value.coachAuto, (v) => typeof v === "boolean") ||
    !optional(value.lastAutoWeek, validDate)
  )
    throw Error("Invalid coach settings");
  if (
    value.timedDraft !== undefined &&
    value.timedDraft !== null &&
    !validTimedDraft(value.timedDraft)
  )
    throw Error("Invalid timed draft");
  if (
    value.timedPlans !== undefined &&
    (!Array.isArray(value.timedPlans) ||
      !value.timedPlans.every(
        (plan) =>
          object(plan) &&
          nonempty(plan.id) &&
          nonempty(plan.name) &&
          validTimedKind(plan.kind) &&
          validPlanMetadata(plan) &&
          validTimedSteps(plan.steps) &&
          optional(plan.archived, (archived) => typeof archived === "boolean"),
      ) ||
      new Set(value.timedPlans.map((plan) => plan.id)).size !==
        value.timedPlans.length)
  )
    throw Error("Invalid timed plans");
  const variantPicks = value.variantPicks ?? [];
  if (
    !Array.isArray(variantPicks) ||
    !variantPicks.every(
      (pick) =>
        object(pick) &&
        text(pick.planId) &&
        text(pick.position) &&
        text(pick.key) &&
        optional(pick.week, validDate),
    )
  )
    throw Error("Invalid variant preferences");
  return {
    ...initial,
    ...value,
    planFormat:value.planFormat,
    schemaVersion: 1,
    workouts,
    ...(value.planFormat===2?{timedPlans:[],draft:null,timedDraft:null,planRevisions:[],variantPicks:[]}:{}),
    sessions: distinctRecords(sessions),
    measurements: notes(measurements),
    events: notes(events),
    health: distinctRecords(health).map((v) => ({
      ...v,
      details: text(v.details) ? v.details : "",
    })),
    nutrition: notes(nutrition),
    bodyEntries: notes(bodyEntries),
    checkins,
    equipment,
    planRevisions: revisions,
    variantPicks,
    setupIds,
    ...(value.draft !== undefined && {
      draft: value.draft === null ? null : normalizeDraft(value.draft),
    }),
  };
}

export function validateSharedPlan(value) {
  if (!object(value)||value.format!=="fitko-plan"||value.version!==1||!object(value.plan)) throw Error("Neplatný formát plánu");
  const p=value.plan;
  if(!nonempty(p.name)||!nonempty(p.id)||!validPlanMetadata(p))throw Error("Neplatný plán");
  if(value.type==="strength"){const w=workout(p);if(!w.exercises.length||w.exercises.length>100||w.exercises.some(e=>!nonempty(e.name)||!nonempty(e.reps)||e.sets>30))throw Error("Neplatné cviky");return {type:"strength",plan:w};}
  if(value.type==="timed"&&validTimedKind(p.kind)&&validTimedSteps(p.steps))return {type:"timed",plan:p};
  throw Error("Neplatný typ plánu");
}

export function validDate(v) {
  if (!text(v) || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const [y, m, d] = v.split("-").map(Number);
  const date = new Date(0);
  date.setUTCFullYear(y, m - 1, d);
  return (
    date.getUTCFullYear() === y &&
    date.getUTCMonth() === m - 1 &&
    date.getUTCDate() === d
  );
}
