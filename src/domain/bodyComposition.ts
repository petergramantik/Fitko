import type { BodyEntry, Data } from "./data.ts";
import {
  bodyMetrics,
  metricKeys,
  type BodyMetric,
  type BodyValues,
} from "./bodyMetrics.ts";
import { addDays } from "./date.ts";

export function bodyValues(entry: BodyEntry): BodyValues {
  return {
    weight: entry.weight,
    fat: entry.fat,
    musclePercent: entry.muscleUnit === "percent" ? entry.muscle : undefined,
    muscleKg: entry.muscleUnit === "kg" ? entry.muscle : undefined,
    water: entry.water,
    waist: entry.waist,
    ...entry.analysis?.values,
  };
}

const comparableTime = (time?: string) =>
  time?.length === 5 ? time + ":00" : time;
const stamp = (entry: Pick<BodyEntry, "date" | "time">) =>
  entry.date + "T" + (comparableTime(entry.time) ?? "");

export function bodyEntries(data: Pick<Data, "bodyEntries" | "measurements">) {
  return [
    ...data.measurements.map((entry): BodyEntry & { legacy: boolean } => ({
      ...entry,
      muscleUnit: "percent",
      legacy: true,
    })),
    ...(data.bodyEntries ?? []).map((entry) => ({ ...entry, legacy: false })),
  ].sort((a, b) => stamp(a).localeCompare(stamp(b)));
}

type BodyPoint = { date: string; time?: string; value: number };
export type BodyTrend = {
  key: BodyMetric;
  label: string;
  unit: string;
  latest: BodyPoint;
  points: BodyPoint[];
  change?: {
    from: BodyPoint;
    to: BodyPoint;
    delta: number;
    unit: string;
    count: number;
  };
};

export function bodyTrendSummary(
  data: Pick<Data, "bodyEntries" | "measurements">,
  asOf: string,
  days?: number,
) {
  const start = days ? addDays(asOf, 1 - days) : undefined;
  const observed = bodyEntries(data)
    .filter((entry) => entry.date <= asOf)
    .map((entry) => ({ entry, values: bodyValues(entry) }));
  const series: BodyTrend[] = metricKeys.flatMap((key) => {
    const measured = observed.flatMap(({ entry, values }) => {
      const value = values[key];
      return value === undefined
        ? []
        : [{ date: entry.date, time: entry.time, value }];
    });
    const latest = measured.at(-1);
    if (!latest) return [];
    const points = start
      ? measured.filter((point) => point.date >= start)
      : measured;
    const unit = bodyMetrics[key].unit;
    const from = points[0];
    const to = points.at(-1);
    return [
      {
        key,
        ...bodyMetrics[key],
        latest,
        points,
        change:
          points.length > 1 && to
            ? {
                from,
                to,
                delta: Number((to.value - from.value).toFixed(4)),
                unit: unit === "%" ? "p. b." : unit,
                count: points.length,
              }
            : undefined,
      },
    ];
  });
  return { version: 1 as const, asOf, start, series };
}

const fields = (record: BodyValues) =>
  metricKeys.filter((key) => record[key] !== undefined);

export function addBodyReports(data: Data, pending: BodyEntry[]) {
  let entries = data.bodyEntries ?? [];
  const legacy = bodyEntries({ measurements: data.measurements });
  const stats = { added: 0, updated: 0, duplicate: 0, conflict: 0 };
  for (const entry of pending) {
    if (!entry.analysis) continue;
    const candidate = entry.analysis;
    const keys = fields(candidate.values);
    if (!keys.length) continue;
    const existing = [...entries, ...legacy].filter(
      (known) => known.date === entry.date,
    );
    const same = existing.find((known) => {
      const values = bodyValues(known);
      return (
        (comparableTime(entry.time) === comparableTime(known.time) ||
          entry.time === undefined ||
          known.time === undefined) &&
        keys.every((key) => values[key] === candidate.values[key])
      );
    });
    if (
      same ||
      (candidate.fingerprint &&
        entries.some(
          (known) => known.analysis?.fingerprint === candidate.fingerprint,
        ))
    ) {
      stats.duplicate++;
      continue;
    }
    const matching =
      entry.time &&
      existing.find(
        (known) => comparableTime(known.time) === comparableTime(entry.time),
      );
    if (matching) {
      const values = bodyValues(matching);
      if (
        keys.some(
          (key) =>
            values[key] !== undefined && values[key] !== candidate.values[key],
        )
      ) {
        stats.conflict++;
        continue;
      }
      entries = entries.map((known) =>
        known === matching
          ? {
              ...known,
              analysis: {
                format: known.analysis?.format ?? candidate.format,
                fingerprint:
                  known.analysis?.fingerprint ?? candidate.fingerprint,
                values: { ...known.analysis?.values, ...candidate.values },
              },
            }
          : known,
      );
      stats.updated++;
    } else {
      entries = [...entries, entry];
      stats.added++;
    }
  }
  return {
    data: !(stats.added || stats.updated)
      ? data
      : { ...data, bodyEntries: entries },
    stats,
  };
}
