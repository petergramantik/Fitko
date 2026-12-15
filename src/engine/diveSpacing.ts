import type {Occurrence} from "../domain/calendar.ts";
import {addDays} from "../domain/date.ts";
const dateTime = (date: string, time: string) =>
  new Date(date + "T" + time).getTime();
const dayMs = 24 * 60 * 60 * 1000;

export function nearDive(
  entries: Occurrence[],
  date: string,
  time?: string,
  minutes = 0,
) {
  return entries.some((dive) => {
    if (dive.kind !== "dive" || dive.status === "cancelled") return false;
    const duration = dive.actualDurationMin ?? dive.plannedDurationMin ?? 0;
    // Preserve the full civil day when the planner lacks a start time.
    const diveStart = dateTime(dive.date, dive.time ?? "00:00");
    const diveEnd =
      (dive.time ? diveStart : dateTime(addDays(dive.date, 1), "00:00")) +
      duration * 60_000;
    const trainingStart = dateTime(date, time ?? "00:00");
    const trainingEnd = time
      ? trainingStart + minutes * 60_000
      : dateTime(addDays(date, 1), "00:00");
    return trainingStart < diveEnd + dayMs && trainingEnd > diveStart - dayMs;
  });
}

