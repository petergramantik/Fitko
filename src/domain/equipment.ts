import type { Equipment, Ex } from "./data.ts";

export const equipmentKinds = {
  dumbbell: "Jednoručka",
  kettlebell: "Kettlebell",
  bar: "Osa",
  plate: "Kotouč",
  landmine: "Landmine adaptér",
  "glute-roller": "Glute ham roller",
  "ab-wheel": "Posilovací kolečko",
  "cable-handle": "Jednoruční madlo ke kladce",
} as const;

export function withEquipment(exercise: Ex, equipment: Equipment[]): Ex {
  if (exercise.availableLoads?.length || exercise.availableLoadUnit)
    return exercise;
  const id = exercise.exerciseId;
  if (id === "kb-goblet-squat" || id === "suitcase-carry") {
    const loads = equipment.flatMap((item) =>
      (item.kind === "kettlebell" ||
        (id === "suitcase-carry" && item.kind === "dumbbell")) &&
      item.kg
        ? [item.kg]
        : [],
    );
    if (loads.length)
      return { ...exercise, availableLoads: loads, availableLoadUnit: "total" };
  }
  if (id === "landmine-squat" || id === "landmine-press-half-kneel") {
    const totals = new Set([0]);
    for (const item of equipment) {
      if (item.kind !== "plate" || !item.kg) continue;
      const base = [...totals];
      for (
        let count = 1;
        count <= Math.min(item.count, 20) && totals.size < 2000;
        count++
      )
        for (const weight of base)
          totals.add(Math.round((weight + item.kg * count) * 1000) / 1000);
    }
    return {
      ...exercise,
      availableLoads: [...totals],
      availableLoadUnit: "landmine-plates",
    };
  }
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
      "reverse-lunge",
      "kickstand-rdl",
      "db-floor-press",
      "db-row-chest-supported",
      "db-concentration-curl",
      "db-standing-curl",
      "db-hammer-curl",
    ].includes(id)
  ) {
    const loads = equipment.flatMap((item) =>
      item.kind === "dumbbell" &&
      item.kg &&
      item.count >= (["db-row", "db-concentration-curl"].includes(id) ? 1 : 2)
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
  if (
    id &&
    [
      "bench",
      "squat",
      "rdl-barbell",
      "deadlift",
      "row",
      "bench-hip-thrust",
    ].includes(id)
  ) {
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
