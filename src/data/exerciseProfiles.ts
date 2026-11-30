import type { BodyArea, Equipment, RepetitionUnit } from "../domain/data.ts";
import { getExercise } from "./exercises.ts";

type Role =
  | "squat"
  | "single-leg"
  | "leg-extension"
  | "calf"
  | "hinge"
  | "hamstrings"
  | "hip-extension"
  | "press"
  | "overhead"
  | "row"
  | "vertical-pull"
  | "lat-isolation"
  | "biceps"
  | "triceps"
  | "core"
  | "rotator";
type Gear =
  | "db"
  | "pair"
  | "kb"
  | "bar"
  | "rack"
  | "bench"
  | "band"
  | "trx"
  | "wheel"
  | "glute-roller"
  | "hand-roller"
  | "slider"
  | "lat"
  | "low"
  | "rope"
  | "handle"
  | "pullup"
  | "neutral"
  | "leg-machine"
  | "landmine"
  | "padding";
type Profile = {
  role: Role;
  gear: Gear[];
  areas: BodyArea[];
  reps: string;
  preferred?: boolean;
};

const shoulder = ["shoulder"] as BodyArea[];
const back = ["back"] as BodyArea[];
const lower = ["lower"] as BodyArea[];
const hinge = ["back", "lower"] as BodyArea[];
const axial = ["shoulder", "back", "lower"] as BodyArea[];
const group = (
  role: Role,
  gear: Gear[],
  areas: BodyArea[],
  reps = "8–12",
  preferred?: boolean,
): Profile => ({ role, gear, areas, reps, preferred });
const trunk = (
  gear: Gear[],
  areas: BodyArea[],
  reps: string,
  preferred = true,
) => group("core", gear, areas, reps, preferred);
const profiles: Record<string, Profile> = {
  squat: group("squat", ["bar", "rack"], axial),
  "landmine-squat": group("squat", ["bar", "landmine"], axial, "8–12", true),
  "kb-goblet-squat": group("squat", ["kb"], axial),
  lunge: group("single-leg", ["pair"], lower),
  "reverse-lunge": group("single-leg", ["pair"], lower, "8–12", true),
  "lateral-lunge": group("single-leg", [], lower, "8–10", true),
  "split-squat": group("single-leg", ["pair"], lower, "8–10", true),
  "leg-extension": group("leg-extension", ["leg-machine"], lower, "10–15"),
  "calf-raise-single": group("calf", [], lower, "10–15"),
  "rdl-db": group("hinge", ["pair"], hinge, "8–10", true),
  "rdl-barbell": group("hinge", ["bar"], hinge),
  "kickstand-rdl": group("hinge", ["pair"], hinge),
  deadlift: group("hinge", ["bar"], hinge, "6–8"),
  "cable-pull-through": group("hinge", ["low", "rope"], hinge),
  "seated-leg-curl": group("hamstrings", ["leg-machine"], lower, "10–15", true),
  "sliding-leg-curl": group("hamstrings", ["slider"], hinge, "8–12", true),
  "glute-roller-curl": group(
    "hamstrings",
    ["glute-roller"],
    hinge,
    "6–8",
    true,
  ),
  "floor-glute-bridge": group("hip-extension", [], hinge, "8–12"),
  "bench-hip-thrust": group(
    "hip-extension",
    ["bench", "bar", "padding"],
    hinge,
  ),
  bench: group("press", ["bar", "bench", "rack"], shoulder),
  "db-flat-press": group("press", ["pair", "bench"], shoulder),
  "db-incline-press": group("press", ["pair", "bench"], shoulder),
  "db-floor-press": group("press", ["pair"], shoulder, "8–12", true),
  "incline-push-up": group("press", ["bench"], shoulder),
  "db-overhead-press": group("overhead", ["pair", "bench"], shoulder),
  "landmine-press-half-kneel": group("overhead", ["bar", "landmine"], shoulder),
  "db-row": group("row", ["db", "bench"], shoulder, "8–12", true),
  "db-row-chest-supported": group(
    "row",
    ["pair", "bench"],
    shoulder,
    "8–12",
    true,
  ),
  "trx-row": group("row", ["trx"], shoulder),
  row: group("row", ["bar"], ["shoulder", "back"]),
  "cable-row-standing": group("row", ["low", "handle"], ["shoulder", "back"]),
  lat: group("vertical-pull", ["lat"], shoulder, "8–12", true),
  "pull-up": group("vertical-pull", ["pullup"], shoulder),
  "pull-up-neutral": group("vertical-pull", ["neutral"], shoulder),
  "straight-arm-pulldown": group(
    "lat-isolation",
    ["lat", "rope"],
    shoulder,
    "12–15",
  ),
  "db-concentration-curl": group("biceps", ["db", "bench"], [], "10–15", true),
  "db-standing-curl": group("biceps", ["pair"], [], "10–15", true),
  "db-hammer-curl": group("biceps", ["pair"], [], "10–15", true),
  "cable-rope-curl": group("biceps", ["low", "rope"], [], "10–15", true),
  triceps: group("triceps", ["lat", "rope"], [], "10–15", true),
  "cable-single-pushdown": group(
    "triceps",
    ["lat", "handle"],
    [],
    "10–15",
    true,
  ),
  "rope-overhead-extension": group(
    "triceps",
    ["lat", "rope"],
    shoulder,
    "10–15",
  ),
  "dead-bug": trunk([], [], "6–10"),
  "reverse-crunch": trunk([], back, "8–12"),
  "band-pallof": trunk(["band"], shoulder, "8–12"),
  roller: trunk(["wheel"], ["back", "shoulder"], "5–8", false),
  "glute-roller-rollout": trunk(
    ["hand-roller"],
    ["back", "shoulder"],
    "5–8",
    false,
  ),
  knees: trunk(["pullup"], shoulder, "8–12", false),
  "forearm-side-plank": trunk([], ["shoulder", "back"], "15–25"),
  "bird-dog": trunk([], shoulder, "6–10"),
  "suitcase-carry": trunk(["kb"], ["back", "shoulder"], "12–20", false),
  "band-external-rotation": group("rotator", ["band"], shoulder, "12–15"),
  "band-internal-rotation": group("rotator", ["band"], shoulder, "12–15"),
  "side-lying-external-rotation": group("rotator", ["db"], shoulder, "12–15"),
};
export const getProfile = (id?: string) =>
  id && Object.hasOwn(profiles, id) ? profiles[id] : undefined;

const normalized = (value: string) =>
  value
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLocaleLowerCase("cs-CZ");
export function availableGear(items: Equipment[]) {
  const gear = new Set<Gear>();
  const dumbbells = new Map<number, number>();
  for (const { name, kind, count, kg, handSupport } of items) {
    if (kind === "dumbbell") {
      gear.add("db");
      if (kg !== undefined) dumbbells.set(kg, (dumbbells.get(kg) ?? 0) + count);
    }
    if (kind === "kettlebell") gear.add("kb");
    if (kind === "bar") gear.add("bar");
    if (kind === "landmine") gear.add("landmine");
    if (kind === "ab-wheel") gear.add("wheel");
    if (kind === "cable-handle") gear.add("handle");
    const label = normalized(name);
    if (kind === "glute-roller" || label.includes("glute ham roller")) {
      gear.add("glute-roller");
      if (handSupport) gear.add("hand-roller");
    }
    if (label.includes("landmine")) gear.add("landmine");
    if (label.includes("posilovaci kolecko")) gear.add("wheel");
    if (label.includes("lavic")) gear.add("bench");
    if (label.includes("klec") || label.includes("stojan na osu"))
      gear.add("rack");
    if (label.includes("odporov") && label.includes("gum")) gear.add("band");
    if (label.includes("trx")) gear.add("trx");
    if (label.includes("kluzna podlozka")) gear.add("slider");
    if (/horni.*kladk|kladk.*horni/.test(label)) gear.add("lat");
    if (/spodni.*kladk|kladk.*spodni/.test(label)) gear.add("low");
    if (label.includes("dvojite") && label.includes("lano")) gear.add("rope");
    if (label.includes("jednorucni madlo")) gear.add("handle");
    if (label.includes("hrazd")) gear.add("pullup");
    if (label.includes("viceuchopov") && label.includes("hrazd"))
      gear.add("neutral");
    if (
      label.includes("predkopav") ||
      (label.includes("zakopavani") && label.includes("stroj"))
    )
      gear.add("leg-machine");
    if (
      (label.includes("vycpavka") && label.includes("osa")) ||
      label.includes("polstrovani osy")
    )
      gear.add("padding");
  }
  if ([...dumbbells.values()].some((count) => count >= 2)) gear.add("pair");
  return gear;
}

export function compatibleVariants(
  id: string,
  gear: Set<Gear> | undefined,
  restrictions: Set<BodyArea>,
) {
  const role = getProfile(id)?.role;
  if (!role) return [];
  return Object.entries(profiles).flatMap(([key, profile]) =>
    profile.role === role &&
    getExercise(key) &&
    (!gear || profile.gear.every((need) => gear.has(need))) &&
    !profile.areas.some((area) => restrictions.has(area))
      ? [key]
      : [],
  );
}

export function requiresEquipmentConfirmation(id: string, gear: Set<Gear>) {
  if (id === "glute-roller-rollout") return !gear.has("hand-roller");
  if (id === "landmine-squat" || id === "landmine-press-half-kneel")
    return !gear.has("landmine") || !gear.has("bar");
  if (id === "glute-roller-curl") return !gear.has("glute-roller");
  return false;
}

export function repetitionLabel(unit?: RepetitionUnit, side?: boolean) {
  const label =
    unit === "seconds" ? "Výdrž (s)" : unit === "steps" ? "Kroky" : "Opakování";
  return side ? label + " na stranu" : label;
}
