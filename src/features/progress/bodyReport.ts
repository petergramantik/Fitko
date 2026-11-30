import { validDate } from "../../dataValidation.js";
import {
  bodyMetrics,
  metricKeys,
  validMetric,
  type BodyMetric,
  type BodyValues,
} from "../../domain/bodyMetrics.ts";
import type { BodyEntry } from "../../domain/data.ts";

export type BodyReport = {
  date?: string;
  time?: string;
  format: NonNullable<BodyEntry["analysis"]>["format"];
  values: BodyValues;
  uncertain: BodyMetric[];
  fingerprint?: string;
};

const fold = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Mark}/gu, "");
const keyOf = (text: string) =>
  fold(text)
    .replace(/%/g, "pct")
    .replace(/[^a-z0-9]/g, "");
const aliases: Record<string, BodyMetric> = {
  hmotnost: "weight",
  hmotnostkg: "weight",
  weightkg: "weight",
  tukpct: "fat",
  telesnytukpct: "fat",
  bodyfatpct: "fat",
  bodyfatpercent: "fat",
  hmotnosttukukg: "fatKg",
  tukovahmotakg: "fatKg",
  fatmasskg: "fatKg",
  bodyfatkg: "fatKg",
  svalypct: "musclePercent",
  svalovahmotapct: "musclePercent",
  svalykg: "muscleKg",
  svalovahmotakg: "muscleKg",
  musclemasskg: "muscleKg",
  kosternisvalstvopct: "skeletalMusclePercent",
  kosternisvalstvokg: "skeletalMuscleKg",
  beztukovahmotnostkg: "leanMassKg",
  beztukovahmotakg: "leanMassKg",
  fatfreemasskg: "leanMassKg",
  vodapct: "water",
  waterpct: "water",
  waterpercent: "water",
  pas: "waist",
  pascm: "waist",
  waistcm: "waist",
  bmikgm2: "bmi",
  visceraltukindex: "visceralFatLevel",
  visceralnituk: "visceralFatLevel",
  indexvisceralnihotuku: "visceralFatLevel",
  podkoznitukpct: "subcutaneousFat",
  podkoznituk: "subcutaneousFat",
  bazalnimetabolismus: "bmr",
  bmrkcal: "bmr",
  bmrkcalden: "bmr",
  smikgm2: "smi",
  bilkovinypct: "protein",
  anorganickesolipct: "minerals",
};
const metricForKey = new Map<string, BodyMetric>([
  ...Object.entries(aliases),
  ...metricKeys.map((key) => [keyOf(key), key] as const),
]);

export function parseReportNumber(value: unknown): number | undefined {
  if (typeof value === "number")
    return Number.isFinite(value) ? value : undefined;
  if (typeof value !== "string") return undefined;
  const clean = value
    .trim()
    .replace(/(?<=\d)[\u00a0\u202f ](?=\d{3}(?:\D|$))/g, "")
    .replace(",", ".");
  if (
    !/^\d+(?:\.\d+)?(?:\s*(?:%|kg|cm|kcal(?:\/den)?|kg\/m[²2]))?$/i.test(clean)
  )
    return undefined;
  return Number.parseFloat(clean);
}

export function parseReportMetric(
  key: BodyMetric,
  value: unknown,
): number | undefined {
  const amount = parseReportNumber(value);
  if (amount === undefined || !validMetric(key, amount)) return undefined;
  const suffix =
    typeof value === "string"
      ? value
          .trim()
          .toLowerCase()
          .match(/(%|kg\/m[²2]|kcal(?:\/den)?|kg|cm)$/)?.[1]
      : undefined;
  const normalized =
    suffix === "kg/m2" ? "kg/m²" : suffix === "kcal" ? "kcal/den" : suffix;
  return !normalized || normalized === bodyMetrics[key].unit
    ? amount
    : undefined;
}

export function reportDate(value: unknown): { date?: string; time?: string } {
  if (typeof value !== "string") return {};
  const yearFirst = value.match(
    /\b(\d{4})\s*[./-]\s*(\d{1,2})\s*[./-]\s*(\d{1,2})(?!\d)/,
  );
  const dayFirst = yearFirst
    ? null
    : value.match(/\b(\d{1,2})\s*[./-]\s*(\d{1,2})\s*[./-]\s*(\d{4})(?!\d)/);
  const parts = yearFirst?.slice(1, 4) ?? dayFirst?.slice(1, 4).reverse();
  if (!parts) return {};
  const date = parts
    .map((part, index) => (index ? part.padStart(2, "0") : part))
    .join("-");
  const matched = yearFirst ?? dayFirst!;
  const clock = value
    .slice(matched.index! + matched[0].length)
    .match(/^\s*(?:[T,]\s*)?(\d{1,2})\s*[:.]\s*([0-5]\d)(?:\s*:\s*([0-5]\d))?/);
  const time =
    clock && Number(clock[1]) < 24
      ? clock
          .slice(1)
          .filter((unit) => unit !== undefined)
          .map((unit) => unit.padStart(2, "0"))
          .join(":")
      : undefined;
  return validDate(date) ? { date, time } : {};
}

function record(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

function structuredRow(
  row: Record<string, unknown>,
  format: "csv" | "json",
): BodyReport {
  const keys = Object.fromEntries(
    Object.entries(row).map(([key, value]) => [keyOf(key), value]),
  );
  const dateTime = reportDate(
    keys.date ??
      keys.datum ??
      keys.datetime ??
      keys.datummereni ??
      keys.timestamp,
  );
  const suppliedTime = keys.time ?? keys.cas;
  if (
    typeof suppliedTime === "string" &&
    /^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(suppliedTime.trim())
  )
    dateTime.time = suppliedTime.trim();
  const values: BodyValues = {};
  const uncertain = new Set<BodyMetric>();
  const nested = record(row.values) ? row.values : {};
  for (const [label, value] of [
    ...Object.entries(row),
    ...Object.entries(nested),
  ]) {
    const name = keyOf(label);
    const unit = keys.muscleunit ?? keys.jednotkasvalu;
    const key =
      (name === "muscle" || name === "svaly") &&
      (unit === "kg" || unit === "percent" || unit === "%")
        ? unit === "kg"
          ? "muscleKg"
          : "musclePercent"
        : metricForKey.get(name);
    if (!key || value === "" || value === undefined || value === null) continue;
    const parsed = parseReportMetric(key, value);
    if (parsed === undefined) {
      uncertain.add(key);
      continue;
    }
    if (values[key] !== undefined && values[key] !== parsed) uncertain.add(key);
    values[key] = parsed;
  }
  return { ...dateTime, format, values, uncertain: [...uncertain] };
}

function parseCsvRows(text: string): string[][] {
  const header = text.split(/\r?\n/, 1)[0];
  const delimiter = header.includes(";")
    ? ";"
    : header.includes("\t")
      ? "\t"
      : ",";
  const rows: string[][] = [];
  let row: string[] = [];
  let value = "";
  let quoted = false;
  for (let index = 0; index <= text.length; index++) {
    const char = text[index] ?? "\n";
    if (char === '"') {
      if (quoted && text[index + 1] === '"') {
        value += '"';
        index++;
      } else quoted = !quoted;
    } else if (
      !quoted &&
      (char === delimiter || char === "\r" || char === "\n")
    ) {
      row.push(value.trim());
      value = "";
      if (char !== delimiter) {
        if (row.some(Boolean)) rows.push(row);
        row = [];
        if (char === "\r" && text[index + 1] === "\n") index++;
      }
    } else value += char;
  }
  if (quoted) throw Error("CSV obsahuje neukončené uvozovky.");
  return rows;
}

export function structuredBodyReports(
  text: string,
  format: "csv" | "json",
): BodyReport[] {
  const clean = text.replace(/^\uFEFF/, "").trim();
  let rows: unknown[];
  if (format === "json") {
    const input: unknown = JSON.parse(clean);
    rows = Array.isArray(input)
      ? input
      : record(input) && Array.isArray(input.measurements)
        ? input.measurements
        : [input];
  } else {
    const [headers, ...body] = parseCsvRows(clean);
    if (
      !headers ||
      headers.length < 2 ||
      !body.length ||
      body.some((row) => row.length !== headers.length)
    )
      throw Error(
        "CSV potřebuje záhlaví a stejný počet sloupců v každém řádku.",
      );
    rows = body.map((row) =>
      Object.fromEntries(headers.map((key, index) => [key, row[index]])),
    );
  }
  if (rows.length > 100) throw Error("Vyber soubor s nejvýše 100 měřeními.");
  if (!rows.every(record))
    throw Error("Soubor nemá očekávanou strukturu měření.");
  const reports = rows.map((row) => structuredRow(row, format));
  if (
    !reports.some(
      (row) => Object.keys(row.values).length || row.uncertain.length,
    )
  )
    throw Error("V souboru se nepodařilo najít podporované hodnoty.");
  return reports;
}

export type ReportWord = {
  text: string;
  confidence: number;
  bbox: { x0: number; y0: number; x1: number; y1: number };
};
const x = (word: ReportWord) => (word.bbox.x0 + word.bbox.x1) / 2;
const y = (word: ReportWord) => (word.bbox.y0 + word.bbox.y1) / 2;

function rowsOf(words: ReportWord[], height: number) {
  const rows: ReportWord[][] = [];
  for (const word of [...words].sort((a, b) => y(a) - y(b))) {
    const last = rows.at(-1);
    const lastY = last?.reduce((sum, item) => sum + y(item), 0);
    if (last && Math.abs(y(word) - lastY! / last.length) <= height * 0.006)
      last.push(word);
    else rows.push([word]);
  }
  return rows.map((row) => row.sort((a, b) => x(a) - x(b)));
}

const primary: [RegExp, BodyMetric][] = [
  [/^hmotnost(?:\s*kg)?\s*$/, "weight"],
  [/^(?:telesny )?tuk(?:\s*pct)?\s*$/, "fat"],
  [/^anorganicke soli/, "minerals"],
  [/^bilkoviny/, "protein"],
  [/^voda/, "water"],
  [/^svaly/, "musclePercent"],
  [/^kosterni svalstvo/, "skeletalMusclePercent"],
];

const secondary: [RegExp, BodyMetric][] = [
  [/^bmi(?:\s*kgm)?$/, "bmi"],
  [/^podkozni tuk/, "subcutaneousFat"],
  [/^bmr|^bazalni metabolismus/, "bmr"],
  [/^beztukova hmot/, "leanMassKg"],
  [/^smi|^index kosterniho svalstva/, "smi"],
];
const onRow = (words: ReportWord[]) => words.map(({ text }) => text).join(" ");
const labelText = (value: string) =>
  fold(value)
    .replace(/[^a-z% ]+/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/%/g, "pct");
const numeric = (word: ReportWord) =>
  parseReportNumber(word.text.replace(/^[|:]+|[|:]+$/g, ""));

export function imageBodyReport(
  words: ReportWord[],
  width: number,
  height: number,
): BodyReport {
  const values: BodyValues = {};
  const uncertain = new Set<BodyMetric>();
  const within = (left: number, right: number, top: number, bottom: number) =>
    words.filter(
      (word) =>
        x(word) / width >= left &&
        x(word) / width <= right &&
        y(word) / height >= top &&
        y(word) / height <= bottom,
    );
  const dates = rowsOf(within(0, 1, 0, 0.19), height)
    .map((row) => reportDate(onRow(row)))
    .filter((candidate) => candidate.date);
  const timestamp = dates.find((candidate) => candidate.time) ?? dates[0];
  function capture(
    key: BodyMetric,
    word: ReportWord,
    extraUncertainty = false,
  ) {
    const amount = parseReportMetric(
      key,
      word.text.replace(/^[|:]+|[|:]+$/g, ""),
    );
    if (amount === undefined) {
      uncertain.add(key);
      return;
    }
    if (values[key] !== undefined && values[key] !== amount) {
      uncertain.add(key);
      return;
    }
    values[key] = amount;
    if (word.confidence < 83 || extraUncertainty) uncertain.add(key);
  }
  function readTable(
    region: ReportWord[],
    rules: [RegExp, BodyMetric][],
    separation: number,
  ) {
    for (const row of rowsOf(region, height)) {
      const key = rules.find(([pattern]) =>
        pattern.test(
          labelText(onRow(row.filter((word) => x(word) / width < separation))),
        ),
      )?.[1];
      if (!key) continue;
      const numbers = row.filter(
        (word) => x(word) / width >= separation && numeric(word) !== undefined,
      );
      if (numbers.length === 1) capture(key, numbers[0]);
      else uncertain.add(key);
    }
  }
  // In this report the measured cells sit between the metric name and the interpretation.
  readTable(within(0, 0.355, 0.115, 0.291), primary, 0.208);
  readTable(within(0.615, 1, 0.37, 0.845), secondary, 0.83);

  const sideRows = rowsOf(within(0.615, 1, 0.37, 0.6), height);
  if (values.bmi === undefined) {
    const marker = sideRows.find((row) => /^bmi/.test(labelText(onRow(row))));
    const markerY = marker && y(marker[0]);
    const adjacent =
      markerY === undefined
        ? []
        : sideRows
            .filter((row) => Math.abs(y(row[0]) - markerY) < height * 0.019)
            .flat()
            .filter(
              (word) => x(word) / width > 0.71 && numeric(word) !== undefined,
            );
    if (adjacent.length === 1) capture("bmi", adjacent[0], true);
  }
  const charts = rowsOf(within(0, 0.92, 0.31, 0.655), height);
  for (const [pattern, key, left, right, range] of [
    [/^hmotnost tuku/, "fatKg", 0.21, 0.82, [0.315, 0.45]],
    [
      /^index vis|^visceralni tuk/,
      "visceralFatLevel",
      0.11,
      0.58,
      [0.535, 0.655],
    ],
  ] as [RegExp, BodyMetric, number, number, [number, number]][]) {
    const marker = charts.find(
      (row) =>
        y(row[0]) / height >= range[0] &&
        y(row[0]) / height <= range[1] &&
        pattern.test(
          labelText(onRow(row.filter((part) => x(part) / width < 0.21))),
        ),
    );
    if (!marker) continue;
    const eligible = (row: ReportWord[]) =>
      row.filter(
        (part) =>
          x(part) / width >= left &&
          x(part) / width < right &&
          numeric(part) !== undefined &&
          !/^\d+[.,]\d+\s*[-–]/.test(part.text),
      );
    const exact = eligible(marker);
    if (exact.length === 1) capture(key, exact[0], true);
    else if (!exact.length) {
      const adjacent = charts
        .filter(
          (row) =>
            row !== marker &&
            Math.abs(y(row[0]) - y(marker[0])) <= height * 0.021 &&
            row.every((part) => !/[a-z]/i.test(part.text)),
        )
        .flatMap(eligible);
      if (adjacent.length === 1) capture(key, adjacent[0], true);
    }
  }
  return { ...timestamp, format: "image", values, uncertain: [...uncertain] };
}
