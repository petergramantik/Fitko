import { mobilitySteps } from "../data/timedRoutines.ts";
import { projectCalendar } from "../domain/calendar.ts";
import type { Data, TimedKind } from "../domain/data.ts";
import { addDays } from "../domain/date.ts";
import { currentHealth } from "./currentHealth.ts";
import { nearDive } from "./weekly.ts";

export function timedReadiness(
  data: Data,
  date: string,
  time: string,
  minutes = 16,
) {
  const { ill, areas, checkin } = currentHealth(data, date);
  const yesterday = addDays(date, -1);
  const tomorrow = addDays(date, 1);
  const entries = projectCalendar(
    data.events,
    data.sessions,
    addDays(date, -3),
    addDays(date, 2),
  );
  const limited = areas.size > 0;
  const mobility = mobilitySteps(areas);
  const scheduled = entries.some(
    (entry) =>
      entry.date >= date &&
      entry.date <= tomorrow &&
      (entry.status === "planned" || entry.status === "confirmed") &&
      (entry.kind === "match" ||
        entry.kind === "football" ||
        (entry.kind === "table-tennis" && entry.plannedIntensity === "high")),
  );
  const recent = entries.some(
    (entry) =>
      entry.date >= yesterday &&
      entry.date <= date &&
      entry.status === "completed" &&
      ((entry.actualRpe ?? 0) >= 7 ||
        entry.actualIntensity === "high" ||
        (entry.kind === "hiit" && entry.actualRpe === undefined)),
  );
  const tired = (checkin?.fatigue ?? 0) >= 4 || (checkin?.sleepHours ?? 8) < 6;
  const illness = "Při zaznamenané nemoci je trénink pozastavený.";
  const hiitBlock = (duration: number) =>
    ill
      ? illness
      : limited
        ? "Kvůli aktuální bolesti nebo omezení zvol vhodnou mobilitu, nebo trénink odlož."
        : nearDive(entries, date, time, duration)
          ? "V blízkosti ponoru se intenzivní intervaly odkládají."
          : undefined;
  const blocked: Partial<Record<TimedKind, string>> = {
    mobility: ill
      ? illness
      : !mobility.length
        ? "Pro aktuální omezení chybí vhodná sestava mobility."
        : undefined,
    hiit: hiitBlock(minutes),
  };
  return {
    ill,
    illness,
    hiitBlock,
    areas,
    mobility,
    blocked,
    advice:
      scheduled || recent || tired
        ? "Kvůli sportovní zátěži nebo únavě dnes zvaž klidnou mobilitu nebo přesun HIIT."
        : undefined,
  };
}
