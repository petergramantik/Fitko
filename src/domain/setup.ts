import { validateData } from "../dataValidation.js";
import { projectCalendar } from "./calendar.ts";
import type { CalendarEvent, Data } from "./data.ts";
import { addDays, dayNumber } from "./date.ts";

export type Setup = {
  id: string;
  sportCycle?: boolean;
  revisePlans?: boolean;
  data: Pick<Data, "workouts" | "events" | "equipment" | "bodyEntries">;
};

export function readSetup(raw: string): Setup {
  const input = JSON.parse(raw);
  if (
    input?.format !== "fitko-setup-v1" ||
    typeof input.id !== "string" ||
    !input.id.trim()
  )
    throw Error("Invalid setup");
  const { workouts, events, equipment, bodyEntries } = input;
  const data = validateData(
    { workouts, events, equipment, bodyEntries },
    {
      workouts: [],
      events: [],
      sessions: [],
      nutrition: [],
      health: [],
      measurements: [],
    },
  );
  return {
    id: input.id,
    data,
    sportCycle: input.sportCycle === true,
    revisePlans: input.revisePlans === true,
  };
}

export function setupSports(
  setup: Setup,
  firstMatch: string,
  date: string,
): Setup {
  if (!setup.sportCycle) return setup;
  const friday = addDays(date, (((1 - dayNumber(date)) % 7) + 7) % 7);
  const events: CalendarEvent[] = [
    ...setup.data.events,
    {
      id: setup.id + "-football",
      kind: "football" as const,
      title: "Rekreační fotbal",
      date: friday,
      durationMin: 60,
      intensity: "high" as const,
      recurrence: "weekly" as const,
      note: "Uprav plánovanou délku podle hry.",
      seasonal: true,
      skipMatchDays: true,
    },
  ];
  if (firstMatch) {
    for (const offset of [0, 1])
      events.push({
        id: setup.id + "-match-" + offset,
        kind: "match" as const,
        title: "Stolní tenis – utkání",
        date: addDays(firstMatch, offset),
        durationMin: 90,
        intensity: "high" as const,
        recurrence: "biweekly" as const,
        note: "Uprav termín a plánovanou délku podle rozpisu.",
      });
  }
  return { ...setup, data: { ...setup.data, events } };
}

export async function readSetupLink(encoded: string) {
  if (!/^[a-zA-Z0-9_-]{1,8000}$/.test(encoded))
    throw Error("Invalid setup link");
  const bytes = Uint8Array.from(
    atob(encoded.replace(/-/g, "+").replace(/_/g, "/")),
    (char) => char.charCodeAt(0),
  );
  const stream = new Blob([bytes])
    .stream()
    .pipeThrough(new DecompressionStream("deflate"));
  const reader = stream.getReader();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let contents = "";
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) return readSetup(contents + decoder.decode());
      size += value.byteLength;
      if (size > 64000) throw Error("Setup too large");
      contents += decoder.decode(value, { stream: true });
    }
  } finally {
    await reader.cancel();
  }
}

export function mergeSetup(current: Data, setup: Setup): Data {
  if (current.setupIds?.includes(setup.id)) return current;
  const merge = <T extends { id: string }>(existing: T[], additions: T[]) => {
    const ids = new Set(existing.map((item) => item.id));
    return [...existing, ...additions.filter((item) => !ids.has(item.id))];
  };
  const revisions = setup.revisePlans
    ? setup.data.workouts.flatMap((next) => {
        const previous = current.workouts.find((plan) => plan.id === next.id);
        return previous &&
          !previous.archived &&
          next.slot &&
          previous.slot === next.slot
          ? [{ previous, next }]
          : [];
      })
    : [];
  const workouts = merge(
    current.workouts.map(
      (plan) =>
        revisions.find((revision) => revision.previous.id === plan.id)?.next ??
        plan,
    ),
    setup.data.workouts,
  );
  const bodyEntries = merge(
    current.bodyEntries ?? [],
    (setup.data.bodyEntries ?? []).filter(
      (entry) =>
        !current.bodyEntries?.some(
          (known) =>
            known.date === entry.date &&
            known.weight === entry.weight &&
            known.fat === entry.fat &&
            known.muscle === entry.muscle &&
            known.muscleUnit === entry.muscleUnit,
        ),
    ),
  );
  const eventAdditions = setup.data.events.filter(
    (event) =>
      !projectCalendar(current.events, [], event.date, event.date).some(
        (known) =>
          known.kind === event.kind &&
          known.status !== "cancelled" &&
          (!event.workoutId || known.event?.workoutId === event.workoutId),
      ),
  );
  return {
    ...current,
    workouts,
    planRevisions: [...(current.planRevisions ?? []), ...revisions].slice(-30),
    events: merge(current.events, eventAdditions),
    equipment: merge(current.equipment ?? [], setup.data.equipment ?? []),
    bodyEntries,
    setupIds: [...(current.setupIds ?? []), setup.id],
  };
}
