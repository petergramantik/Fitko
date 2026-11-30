import type { BodyArea, DailyCheckin, Data } from "../domain/data.ts";

export function currentHealth(data: Data, date: string, daily?: DailyCheckin) {
  const checkin =
    daily?.date === date
      ? daily
      : data.checkins?.find((entry) => entry.date === date);
  const active = data.health.filter(
    (entry) =>
      entry.active &&
      entry.startDate <= date &&
      (!entry.endDate || entry.endDate >= date),
  );
  const areas = new Set<BodyArea>();
  const pain = checkin?.pain === "stable" || checkin?.pain === "worse";
  if (pain) areas.add(checkin?.painArea ?? "other");
  for (const entry of active)
    if (entry.kind !== "illness") areas.add(entry.area ?? "other");
  return {
    ill:
      Boolean(checkin?.illness) ||
      active.some((entry) => entry.kind === "illness"),
    areas,
    checkin,
  };
}
