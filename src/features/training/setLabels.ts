export const dimensionLabels: Record<string, string> = {
  reps: "Opakování", sides: "Strany", rounds: "Kola", load: "Zátěž", duration: "Čas",
  duration_per_side: "Čas na stranu", rest_between_sides: "Pauza mezi stranami",
  tempo: "Tempo", distance: "Vzdálenost", height: "Výška", incline: "Sklon",
  pace: "Tempo pohybu", speed: "Rychlost", power: "Výkon", heart_rate: "Tepová frekvence",
  heart_rate_zone: "Tepová zóna", rpe: "RPE", rir: "RIR", velocity: "Rychlost pohybu",
  calories: "Kalorie", cadence: "Kadence", resistance: "Odpor",
};

export function targetValue(target: Record<string,any>) {
  switch (target.type) {
    case "fixed": return String(target.value);
    case "range": return target.min + "–" + target.max;
    case "min": return "alespoň " + target.value;
    case "amrap": return "co nejvíce";
    case "max": return "maximum";
    default: return String(target.type);
  }
}

export function loadUnit(unit: string, convention: string | undefined) {
  if (convention === "per_hand") return unit + " na jednu činku";
  if (convention === "total") return unit + " celkem";
  return unit;
}
