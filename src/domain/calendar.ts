import type {
  CalendarEvent,
  OccurrenceStatus,
  Session,
  TimedKind,
} from "./data.ts";
import { dateFromDay, dayNumber } from "./date.ts";

export const activityKinds: Record<CalendarEvent["kind"], string> = {
  "table-tennis": "Stolní tenis",
  match: "Zápas",
  football: "Fotbal",
  dive: "Potápění",
  strength: "Posilování",
  other: "Jiná aktivita",
};
export const timedLabels: Record<TimedKind, string> = {
  mobility: "Mobilita celého těla",
  hiit: "HIIT s kettlebellem",
};
export const activityLabel = (kind: Occurrence["kind"]) =>
  kind === "mobility" || kind === "hiit"
    ? timedLabels[kind]
    : activityKinds[kind];
export const intensities: Record<CalendarEvent["intensity"], string> = {
  low: "nízká",
  moderate: "střední",
  high: "vysoká",
};
export const occurrenceStatuses: Record<OccurrenceStatus, string> = {
  planned: "Plánováno",
  confirmed: "Potvrzeno",
  completed: "Absolvováno",
  cancelled: "Zrušeno",
};

export type Occurrence = {
  id: string;
  originalDate: string;
  date: string;
  time?: string;
  title: string;
  kind: CalendarEvent["kind"] | TimedKind;
  status: OccurrenceStatus;
  event?: CalendarEvent;
  session?: Session;
  plannedDurationMin?: number;
  plannedIntensity?: CalendarEvent["intensity"];
  actualDurationMin?: number;
  actualRpe?: number;
  actualIntensity?: CalendarEvent["intensity"];
};

export function occurrenceId(eventId: string, originalDate: string) {
  return `${eventId}:${originalDate}`;
}

export function seasonallyPaused(event: CalendarEvent, date: string) {
  const seasonal =
    event.seasonal ??
    event.note.toLocaleLowerCase("cs-CZ").includes("mimo zimu");
  return seasonal && ["12", "01", "02"].includes(date.slice(5, 7));
}

export function projectCalendar(
  events: CalendarEvent[],
  sessions: Session[],
  start: string,
  end: string,
): Occurrence[] {
  const inRange = (date: string) => date >= start && date <= end;
  const linked = new Map<string, Session>();
  for (const session of sessions) {
    if (session.calendarOccurrence) {
      const ref = session.calendarOccurrence;
      const id = occurrenceId(ref.eventId, ref.originalDate);
      if (!linked.has(id)) linked.set(id, session);
    }
  }
  const represented = new Set<string>();
  const occurrences = events.flatMap((event): Occurrence[] => {
    const actual = new Set(event.actualDates ?? []);
    const overrides = event.overrides ?? {};
    const candidates = new Set([...actual, ...Object.keys(overrides)]);
    if (event.recurrence === "none") {
      if (inRange(event.date) && !seasonallyPaused(event, event.date))
        candidates.add(event.date);
    } else {
      const anchor = dayNumber(event.date);
      const interval = event.recurrence === "weekly" ? 7 : 14;
      const first = Math.max(
        0,
        Math.ceil((dayNumber(start) - anchor) / interval),
      );
      const last = Math.floor(
        (dayNumber(event.endDate && event.endDate < end ? event.endDate : end) -
          anchor) /
          interval,
      );
      for (let index = first; index <= last; index++) {
        const date = dateFromDay(anchor + index * interval);
        if (!seasonallyPaused(event, date)) candidates.add(date);
      }
    }
    for (const [id, session] of linked) {
      if (
        session.calendarOccurrence?.eventId === event.id &&
        inRange(session.date)
      ) {
        candidates.add(session.calendarOccurrence.originalDate);
      }
    }
    return [...candidates].flatMap((originalDate): Occurrence[] => {
      const override = overrides[originalDate];
      const id = occurrenceId(event.id, originalDate);
      const session = event.kind === "strength" ? linked.get(id) : undefined;
      const date = session?.date ?? override?.date ?? originalDate;
      if (!inRange(date)) return [];
      const status = session
        ? "completed"
        : (override?.status ??
          (actual.has(originalDate) ? "completed" : "planned"));
      if (
        event.endDate &&
        originalDate > event.endDate &&
        status !== "completed"
      )
        return [];
      if (session) represented.add(session.id);
      return [
        {
          id,
          originalDate,
          date,
          time: override?.time ?? event.time,
          title: override?.title ?? event.title,
          kind: event.kind,
          status,
          event,
          session,
          plannedDurationMin: override?.durationMin ?? event.durationMin,
          plannedIntensity: override?.intensity ?? event.intensity,
          actualDurationMin:
            status === "completed"
              ? (session?.durationMin ?? override?.actualDurationMin)
              : undefined,
          actualRpe:
            status === "completed"
              ? (session?.rpe ?? override?.actualRpe)
              : undefined,
          actualIntensity:
            status === "completed" ? override?.actualIntensity : undefined,
        },
      ];
    });
  });

  for (const session of sessions) {
    if (!represented.has(session.id) && inRange(session.date))
      occurrences.push({
        id: "session:" + session.id,
        originalDate: session.date,
        date: session.date,
        title: session.timedActivity
          ? (session.timedActivity.name ??
            timedLabels[session.timedActivity.kind])
          : (session.workoutSnapshot?.name ?? "Silový trénink"),
        kind: session.timedActivity?.kind ?? "strength",
        status: "completed",
        session,
        actualDurationMin: session.durationMin,
        actualRpe: session.rpe,
      });
  }
  const matchDays = new Set(
    occurrences
      .filter((entry) => entry.kind === "match" && entry.status !== "cancelled")
      .map((entry) => entry.date),
  );
  return occurrences
    .filter(
      (entry) =>
        !entry.event?.skipMatchDays ||
        entry.status !== "planned" ||
        entry.event.overrides?.[entry.originalDate] ||
        !matchDays.has(entry.date),
    )
    .sort(
      (a, b) =>
        a.date.localeCompare(b.date) ||
        (a.time ?? "").localeCompare(b.time ?? "") ||
        a.title.localeCompare(b.title, "cs"),
    );
}

export function sessionLoad(
  entry: Pick<Occurrence, "actualDurationMin" | "actualRpe">,
) {
  return entry.actualDurationMin !== undefined && entry.actualRpe !== undefined
    ? entry.actualDurationMin * entry.actualRpe
    : undefined;
}
