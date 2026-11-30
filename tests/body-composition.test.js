import assert from "node:assert/strict";
import test from "node:test";
import { validateData } from "../src/dataValidation.js";
import {
  addBodyReports,
  bodyTrendSummary,
} from "../src/domain/bodyComposition.ts";
import {
  imageBodyReport,
  reportDate,
  structuredBodyReports,
} from "../src/features/progress/bodyReport.ts";

const empty = {
  workouts: [],
  events: [],
  sessions: [],
  health: [],
  nutrition: [],
  measurements: [],
};
const entry = (id, date, time, values, format = "json", fingerprint) => ({
  id,
  date,
  time,
  note: "",
  analysis: { format, values, fingerprint },
});

test("report data accepts Czech decimals, timestamps, CSV quoting and independent units", () => {
  const text =
    'datum;čas;hmotnost_kg;tuk_pct;tuková_hmota_kg;kosterní_svalstvo_pct;svaly_kg;názor\r\n"6. 4. 2026";08:15;68,3;21,4;14,6;38,4;42,7;"poznámka; mimo import"';
  const [row] = structuredBodyReports(text, "csv");
  assert.equal(row.time, "08:15");
  assert.equal(row.date, "2026-04-06");
  assert.deepEqual(row.values, {
    weight: 68.3,
    fat: 21.4,
    fatKg: 14.6,
    skeletalMusclePercent: 38.4,
    muscleKg: 42.7,
  });
  const [json] = structuredBodyReports(
    JSON.stringify({
      measurements: [
        {
          date: "2026/05/07 07:42:08",
          weight: 68.2,
          muscle: 38,
          muscleUnit: "kg",
          values: { fat: "22 kg", bmr: "1 405 kcal", smi: 7.4 },
        },
      ],
    }),
    "json",
  );
  assert.equal(json.time, "07:42:08");
  assert.deepEqual(json.values, {
    weight: 68.2,
    muscleKg: 38,
    bmr: 1405,
    smi: 7.4,
  });
  assert.deepEqual(json.uncertain, ["fat"]);
  assert.deepEqual(reportDate("31. 4. 2026 07:15"), {});
  assert.throws(
    () => structuredBodyReports("date;weight\n2026-04-06;68;extra", "csv"),
    /sloupců/,
  );
  assert.throws(
    () => structuredBodyReports('date;weight\n2026-04-06;"68', "csv"),
    /uvozovky/,
  );
});

test("OCR uses measured cells and requests review on low-confidence or ambiguous values", () => {
  const word = (text, x, y, confidence = 96) => ({
    text,
    confidence,
    bbox: { x0: x - 4, y0: y - 5, x1: x + 4, y1: y + 5 },
  });
  const words = [
    word("2026/04/06", 622, 105),
    word("08:23", 730, 105),
    word("Hmotnost(kg)", 76, 204),
    word("68,3", 239, 204),
    word("58,1", 375, 204),
    word("Tuk(%)", 56, 235),
    word("21,4", 230, 235, 69),
    word("17,2", 375, 235),
    word("Voda(%)", 75, 290),
    word("BMR(kcal)", 578, 803),
    word("1405", 730, 803),
    word("Beztuková", 550, 835),
    word("hmotnost(kg)", 617, 834),
    word("53,7", 734, 835),
  ];
  const report = imageBodyReport(words, 812, 1280);
  assert.equal(report.date, "2026-04-06");
  assert.equal(report.time, "08:23");
  assert.deepEqual(report.values, {
    weight: 68.3,
    fat: 21.4,
    bmr: 1405,
    leanMassKg: 53.7,
  });
  assert.deepEqual(report.uncertain, ["fat", "water"]);
});

test("import preserves local measurements and deduplicates across formats and timestamp precision", () => {
  const manual = {
    id: "local",
    date: "2026-04-05",
    weight: 68.7,
    fat: 21.6,
    note: "místní",
  };
  let data = { ...empty, bodyEntries: [manual] };
  const fingerprint = "a".repeat(64);
  const batch = addBodyReports(data, [
    entry(
      "dup-manual",
      "2026-04-05",
      "07:45",
      { weight: 68.7, fat: 21.6 },
      "csv",
    ),
    entry(
      "original",
      "2026-04-06",
      "08:20",
      { weight: 68.3 },
      "image",
      fingerprint,
    ),
    entry(
      "dup-image",
      "2026-04-07",
      "08:21",
      { weight: 68.3 },
      "image",
      fingerprint,
    ),
    entry("extend", "2026-04-06", "08:20:00", { weight: 68.3, fat: 21.4 }),
    entry("conflict", "2026-04-06", "08:20", { weight: 67.8 }),
    entry("distinct", "2026-04-06", "09:00", { weight: 68.3 }, "csv"),
  ]);
  assert.deepEqual(batch.stats, {
    added: 2,
    updated: 1,
    duplicate: 2,
    conflict: 1,
  });
  assert.deepEqual(batch.data.bodyEntries[0], manual);
  assert.deepEqual(batch.data.bodyEntries[1].analysis.values, {
    weight: 68.3,
    fat: 21.4,
  });
  data = validateData(JSON.parse(JSON.stringify(batch.data)), empty);
  assert.equal(data.bodyEntries.length, 3);
  assert.equal(data.bodyEntries[1].time, "08:20");
});

test("trend summary combines existing records and imports without mixing units or inventing points", () => {
  const data = {
    ...empty,
    measurements: [
      {
        id: "old",
        date: "2026-04-06",
        weight: 68.6,
        fat: 22,
        muscle: 70,
        note: "",
      },
    ],
    bodyEntries: [
      entry("a", "2026-04-20", "09:20", {
        weight: 68.5,
        fat: 21.8,
        muscleKg: 42,
        fatKg: 14.9,
      }),
      entry("b", "2026-04-20", "07:02", {
        weight: 68.7,
        fat: 21.9,
        skeletalMusclePercent: 38,
      }),
      entry("c", "2026-05-16", "08:50", { weight: 67.8, fat: 21.1 }),
      entry("future", "2026-07-01", undefined, { weight: 65 }),
    ],
  };
  const summary = bodyTrendSummary(data, "2026-05-20", 40);
  const pick = (key) => summary.series.find((series) => series.key === key);
  assert.equal(summary.start, "2026-04-11");
  assert.equal(pick("weight").latest.value, 67.8);
  assert.equal(pick("weight").change.from.time, "07:02");
  assert.equal(pick("fat").change.delta, -0.8);
  assert.equal(pick("fat").change.unit, "p. b.");
  assert.equal(pick("fat").change.count, 3);
  assert.equal(pick("fatKg").change, undefined);
  assert.equal(pick("muscleKg").latest.value, 42);
  assert.equal(pick("musclePercent").latest.value, 70);
  assert.equal(pick("musclePercent").points.length, 0);
});
