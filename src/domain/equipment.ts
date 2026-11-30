import type { Equipment, Ex } from "./data.ts";

export const equipmentKinds = {
  dumbbell: "Jednoručka",
  kettlebell: "Kettlebell",
  bar: "Osa",
  plate: "Kotouč",
} as const;

export function withEquipment(exercise: Ex, equipment: Equipment[]): Ex {
  if (exercise.availableLoads?.length || exercise.availableLoadUnit)
    return exercise;
  const id = exercise.exerciseId;
  if (
    id &&
    [
      "db-row",
      "rdl-db",
      "db-flat-press",
      "db-incline-press",
      "db-overhead-press",
      "lunge",
      "split-squat",
    ].includes(id)
  ) {
    const loads = equipment.flatMap((item) =>
      item.kind === "dumbbell" &&
      item.kg &&
      item.count >= (id === "db-row" ? 1 : 2)
        ? [item.kg]
        : [],
    );
    if (loads.length)
      return {
        ...exercise,
        availableLoads: loads,
        availableLoadUnit: "per-hand",
      };
  }
  if (id && ["bench", "squat", "rdl-barbell", "deadlift", "row"].includes(id)) {
    const bars = equipment.filter((item) => item.kind === "bar" && item.kg);
    if (bars.length !== 1 || !bars[0].kg) return exercise;
    const bar = bars[0].kg;
    // Only use symmetric pairs and bound the search for large imported inventories.
    const totals = new Set([0]);
    const plates = new Map<number, number>();
    for (const item of equipment) {
      if (item.kind === "plate" && item.kg)
        plates.set(item.kg, (plates.get(item.kg) ?? 0) + item.count);
    }
    for (const [kg, count] of plates) {
      const before = [...totals];
      for (
        let pairs = 1;
        pairs <= Math.min(20, Math.floor(count / 2)) && totals.size < 2000;
        pairs++
      )
        for (const total of before)
          totals.add(Math.round((total + 2 * kg * pairs) * 1000) / 1000);
    }
    return {
      ...exercise,
      availableLoads: [...totals].map(
        (total) => Math.round((bar + total) * 1000) / 1000,
      ),
      availableLoadUnit: "total",
    };
  }
  return exercise;
}
