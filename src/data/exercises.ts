import type { Ex, LoadUnit, RepetitionUnit } from "../domain/data";
import {
  reviewedIllustrations,
  type PhaseIllustrations,
} from "./exerciseIllustrations.ts";

import { exerciseTechniques, type Technique } from "./exerciseTechniques.ts";

import { timedExerciseCards } from "./timedExerciseCards.ts";
import { expandedExercises } from "./expandedExercises.ts";

export type ExerciseRecord = {
  name: string;
  equipment: string;
  muscles: string;
  defaultLoad?: LoadUnit;
  perSide?: boolean;
  repetitionUnit?: RepetitionUnit;
  aliases?: string[];
  technique?: Technique;
  variantPrompt?: string;
  alternatives: string[];
  phaseIllustrations?: PhaseIllustrations;
  illustrations?: {
    asset: "bench-hips";
    status: "reviewed";
    label: string;
    alt: string;
  }[];
};

export const exerciseDatabase: Readonly<Record<string, ExerciseRecord>> = {
  "db-row": {
    phaseIllustrations: reviewedIllustrations["db-row"],
    name: "Low Row s jednoručkou s oporou",
    equipment: "Jednoručka a lavice",
    muscles: "Široký sval zádový, mezilopatkové svaly, ohybače lokte",
    defaultLoad: "per-hand",
    perSide: true,
    alternatives: ["row", "lat"],
    technique: exerciseTechniques["db-row"],
  },
  "pull-up": {
    phaseIllustrations: reviewedIllustrations["pull-up"],
    name: "Shyby",
    aliases: ["Pull-up nadhmatem"],
    equipment: "Hrazda",
    muscles: "Široký sval zádový, ohybače lokte",
    defaultLoad: "bodyweight",
    alternatives: ["lat"],
    technique: exerciseTechniques["pull-up"],
  },
  bench: {
    name: "Bench press",
    aliases: ["Tlak s osou na rovné lavici"],
    equipment: "Rovná lavice, osa, kotouče a stojan",
    muscles: "Velký prsní sval, přední část deltového svalu, triceps",
    defaultLoad: "total",
    alternatives: ["db-flat-press"],
    phaseIllustrations: {
      asset: "bench-phases",
      status: "reviewed",
      width: 1536,
      height: 1024,
      note: "Pohled z boku. Kroužek ukazuje konec osy.",
      frames: [
        {
          alt: "Výchozí poloha s osou nad rameny a téměř nataženými pažemi.",
          crop: [406, 4, 640, 341],
        },
        {
          alt: "Dolní poloha s osou u dolní části hrudníku a předloktím pod osou.",
          crop: [406, 353, 640, 281],
        },
        {
          alt: "Mezifáze tlaku s osou nad hrudníkem posunutou zpět ve směru ramen.",
          crop: [406, 642, 640, 376],
        },
      ],
    },
    illustrations: [
      {
        asset: "bench-hips",
        status: "reviewed",
        label: "Chyba při tlaku · zvednuté hýždě",
        alt: "Hýždě jsou nad podložkou, zatímco horní záda a chodidla zůstávají opřená.",
      },
    ],
    technique: exerciseTechniques["bench"],
  },
  rdl: {
    name: "Rumunský mrtvý tah",
    aliases: ["RDL"],
    equipment: "Vyber osu nebo jednoručky",
    muscles: "Zadní strana stehen, hýždě",
    alternatives: ["rdl-barbell", "rdl-db"],
    variantPrompt:
      "Vyber podle náčiní. U osy se zátěž počítá celkem, u jednoruček na jednu ruku.",
  },
  "rdl-barbell": {
    name: "Rumunský mrtvý tah s osou",
    aliases: ["RDL"],
    equipment: "Osa a kotouče",
    muscles: "Zadní strana stehen, hýždě",
    defaultLoad: "total",
    alternatives: ["rdl-db"],
    phaseIllustrations: {
      asset: "rdl-barbell-phases",
      status: "reviewed",
      width: 1024,
      height: 1536,
      note: "Pohled z boku ukazuje pohyb boků dozadu a dráhu osy blízko nohou.",
      frames: [
        {
          alt: "Stoj s lehce pokrčenými koleny a osou před stehny.",
          crop: [318, 3, 346, 514],
        },
        {
          alt: "Boky jsou vzadu, trup v předklonu a osa těsně u horní části holení.",
          crop: [318, 527, 346, 426],
        },
        {
          alt: "Při návratu se boky posouvají dopředu a osa klouže podél stehen vzhůru.",
          crop: [318, 963, 346, 547],
        },
      ],
    },
    technique: exerciseTechniques["rdl-barbell"],
  },
  "rdl-db": {
    phaseIllustrations: reviewedIllustrations["rdl-db"],
    name: "Rumunský mrtvý tah s jednoručkami",
    aliases: ["RDL"],
    equipment: "Dvě jednoručky",
    muscles: "Zadní strana stehen, hýždě",
    defaultLoad: "per-hand",
    alternatives: ["rdl-barbell"],
    technique: exerciseTechniques["rdl-db"],
  },
  "db-press": {
    name: "Tlaky s jednoručkami",
    equipment: "Jednoručky, opora podle varianty",
    muscles: "Podle varianty",
    defaultLoad: "per-hand",
    alternatives: ["db-flat-press", "db-incline-press", "db-overhead-press"],
    variantPrompt:
      "Vyber podle polohy lavice a směru tlaku. Tlaky vleže, na šikmé lavici a nad hlavu mají odlišné nastavení.",
  },
  "db-flat-press": {
    phaseIllustrations: reviewedIllustrations["db-flat-press"],
    name: "Tlaky s jednoručkami na rovné lavici",
    equipment: "Dvě jednoručky a rovná lavice",
    muscles: "Prsní svaly, triceps, přední část ramen",
    defaultLoad: "per-hand",
    alternatives: ["bench", "db-incline-press"],
    technique: exerciseTechniques["db-flat-press"],
  },
  "db-incline-press": {
    phaseIllustrations: reviewedIllustrations["db-incline-press"],
    name: "Tlaky s jednoručkami na šikmé lavici",
    equipment: "Dvě jednoručky a šikmá lavice",
    muscles: "Horní část velkého prsního svalu, přední část ramen, triceps",
    defaultLoad: "per-hand",
    alternatives: ["db-flat-press"],
    technique: exerciseTechniques["db-incline-press"],
  },
  "db-overhead-press": {
    phaseIllustrations: reviewedIllustrations["db-overhead-press"],
    name: "Tlaky s jednoručkami nad hlavu vsedě",
    equipment: "Dvě jednoručky a lavice s opěradlem",
    muscles: "Deltové svaly, triceps",
    defaultLoad: "per-hand",
    alternatives: [],
    technique: exerciseTechniques["db-overhead-press"],
  },
  hamstring: {
    name: "Hamstring glide",
    equipment: "Podle varianty",
    muscles: "Podle varianty",
    alternatives: ["sliding-leg-curl", "askling-glider"],
    variantPrompt:
      "Upřesni, zda jde o zakopávání vleže s klouzáním pat, nebo o klouzání vzad ve stoji s oporou.",
  },
  "sliding-leg-curl": {
    phaseIllustrations: reviewedIllustrations["sliding-leg-curl"],
    name: "Zakopávání s klouzáním pat",
    aliases: ["Hamstring sliders"],
    equipment: "Kluzné podložky a hladká podlaha",
    muscles: "Zadní strana stehen, hýždě",
    defaultLoad: "bodyweight",
    alternatives: [],
    technique: exerciseTechniques["sliding-leg-curl"],
  },
  "askling-glider": {
    phaseIllustrations: reviewedIllustrations["askling-glider"],
    name: "Hamstring Glider podle Asklinga",
    equipment: "Pevná opora a kluzný povrch pro jednu nohu",
    muscles: "Zadní strana stehna stojné nohy",
    perSide: true,
    defaultLoad: "bodyweight",
    alternatives: [],
    technique: exerciseTechniques["askling-glider"],
  },
  "roller-or-knees": {
    name: "Roller / zvedání kolen ve visu",
    equipment: "Kolečko nebo hrazda",
    muscles: "Břišní svaly a stabilizátory trupu",
    alternatives: ["roller", "knees"],
    variantPrompt:
      "Vyber, zda děláš odvalování kolečka z kleku, nebo zvedáš pokrčená kolena ve visu.",
  },
  roller: {
    name: "Roller z kleku",
    aliases: ["Ab wheel rollout"],
    equipment: "Posilovací kolečko, podložka",
    muscles: "Břišní svaly a stabilizátory trupu",
    defaultLoad: "bodyweight",
    alternatives: ["knees"],
    phaseIllustrations: {
      asset: "roller-phases",
      status: "reviewed",
      width: 1210,
      height: 1300,
      note: "Pohled z boku ukazuje oporu kolen a polohu žeber a pánve.",
      frames: [
        {
          alt: "Klek s napnutými pažemi, oporou kolen a kolečkem u ramen.",
          crop: [24, 6, 1162, 425],
        },
        {
          alt: "Kolečko je vpředu, kolena zůstávají na podložce a bedra zpevněná.",
          crop: [24, 440, 1162, 407],
        },
        {
          alt: "Při návratu se kolečko přibližuje ramenům a kolena zůstávají v oporě.",
          crop: [24, 856, 1162, 434],
        },
      ],
    },
    technique: exerciseTechniques["roller"],
  },
  deadlift: {
    phaseIllustrations: reviewedIllustrations["deadlift"],
    name: "Mrtvý tah s osou",
    equipment: "Osa a kotouče",
    muscles: "Hýždě, zadní strana stehen, kvadricepsy a vzpřimovače páteře",
    defaultLoad: "total",
    alternatives: [],
    technique: exerciseTechniques["deadlift"],
  },
  lunge: {
    phaseIllustrations: reviewedIllustrations["lunge"],
    name: "Výpady vpřed s jednoručkami",
    equipment: "Dvě jednoručky",
    muscles: "Kvadricepsy, hýždě",
    defaultLoad: "per-hand",
    perSide: true,
    alternatives: ["squat"],
    technique: exerciseTechniques["lunge"],
  },
  squat: {
    name: "Dřep s osou na zádech",
    equipment: "Osa, kotouče, stojan",
    muscles: "Kvadricepsy, hýždě, přitahovače stehen",
    defaultLoad: "total",
    alternatives: ["lunge"],
    phaseIllustrations: {
      asset: "squat-phases",
      status: "reviewed",
      width: 1024,
      height: 1536,
      note: "Pohled z boku ukazuje oporu chodidla a polohu osy na horní části zad.",
      frames: [
        {
          alt: "Vzpřímený stoj s osou na horní části zad a celými chodidly na podlaze.",
          crop: [348, 3, 310, 512],
        },
        {
          alt: "Dolní poloha dřepu s pokrčenými koleny a kyčlemi, paty zůstávají opřené.",
          crop: [348, 525, 310, 450],
        },
        {
          alt: "Mezifáze výstupu, boky a hrudník stoupají a obě chodidla drží oporu.",
          crop: [348, 987, 310, 537],
        },
      ],
    },
    technique: exerciseTechniques["squat"],
  },
  lat: {
    phaseIllustrations: reviewedIllustrations["lat"],
    name: "Stahování horní kladky",
    aliases: ["Lat pulldown"],
    equipment: "Horní kladka a dlouhé madlo",
    muscles: "Široký sval zádový a ohybače lokte",
    defaultLoad: "total",
    alternatives: ["pull-up"],
    technique: exerciseTechniques["lat"],
  },
  rotator: {
    name: "Rotátory P + L",
    equipment: "Podle varianty",
    muscles: "Rotátorová manžeta podle varianty",
    alternatives: [
      "band-external-rotation",
      "band-internal-rotation",
      "side-lying-external-rotation",
    ],
    variantPrompt:
      "P + L označuje pravou a levou stranu. Vyber také směr rotace a použité náčiní.",
  },
  "band-external-rotation": {
    phaseIllustrations: reviewedIllustrations["band-external-rotation"],
    name: "Zevní rotace ramene s gumou",
    equipment: "Lehká guma a pevný úchyt",
    muscles: "Podhřebenový a malý oblý sval",
    perSide: true,
    alternatives: [],
    technique: exerciseTechniques["band-external-rotation"],
  },
  "band-internal-rotation": {
    phaseIllustrations: reviewedIllustrations["band-internal-rotation"],
    name: "Vnitřní rotace ramene s gumou",
    equipment: "Lehká guma a pevný úchyt",
    muscles:
      "Především podlopatkový sval; pomáhají další vnitřní rotátory ramene",
    perSide: true,
    alternatives: [],
    technique: exerciseTechniques["band-internal-rotation"],
  },
  "side-lying-external-rotation": {
    phaseIllustrations: reviewedIllustrations["side-lying-external-rotation"],
    name: "Zevní rotace ramene vleže na boku",
    equipment: "Lehká jednoručka a složený ručník",
    muscles: "Podhřebenový a malý oblý sval",
    perSide: true,
    defaultLoad: "per-hand",
    alternatives: [],
    technique: exerciseTechniques["side-lying-external-rotation"],
  },
  row: {
    phaseIllustrations: reviewedIllustrations["row"],
    name: "Přítahy osy v předklonu",
    aliases: ["OSA Row"],
    equipment: "Osa a kotouče",
    muscles: "Široký sval zádový, mezilopatkové svaly a ohybače lokte",
    defaultLoad: "total",
    alternatives: ["db-row"],
    technique: exerciseTechniques["row"],
  },
  knees: {
    phaseIllustrations: reviewedIllustrations["knees"],
    name: "Zvedání kolen ve visu",
    aliases: ["Hanging knee raise"],
    equipment: "Hrazda",
    muscles: "Břišní svaly a ohybače kyčlí",
    defaultLoad: "bodyweight",
    alternatives: ["roller"],
    technique: exerciseTechniques["knees"],
  },
  triceps: {
    phaseIllustrations: reviewedIllustrations["triceps"],
    name: "Tricepsové stlačování lana na kladce",
    aliases: ["Rope pushdown"],
    equipment: "Horní kladka a lano",
    muscles: "Triceps",
    defaultLoad: "total",
    alternatives: [],
    technique: exerciseTechniques["triceps"],
  },
  "seated-leg-curl": {
    phaseIllustrations: reviewedIllustrations["seated-leg-curl"],
    name: "Zakopávání na stroji vsedě",
    equipment: "Stroj na předkopávání a zakopávání",
    muscles: "Hamstringy",
    defaultLoad: "total",
    alternatives: ["sliding-leg-curl"],
    technique: exerciseTechniques["seated-leg-curl"],
  },
  "split-squat": {
    phaseIllustrations: reviewedIllustrations["split-squat"],
    name: "Dřep ve výpadu s jednoručkami",
    equipment: "Dvě jednoručky",
    muscles: "Čtyřhlavý sval stehenní a hýžďové svaly",
    defaultLoad: "per-hand",
    perSide: true,
    alternatives: ["lunge"],
    technique: exerciseTechniques["split-squat"],
  },
  "dead-bug": {
    phaseIllustrations: reviewedIllustrations["dead-bug"],
    name: "Dead bug",
    equipment: "Podložka",
    muscles: "Břišní svaly",
    defaultLoad: "bodyweight",
    perSide: true,
    alternatives: [],
    technique: exerciseTechniques["dead-bug"],
  },
  "trx-row": {
    phaseIllustrations: reviewedIllustrations["trx-row"],
    name: "Přítahy na TRX",
    equipment: "Závěsný systém",
    muscles: "Široký sval zádový, mezilopatkové svaly a ohybače lokte",
    defaultLoad: "bodyweight",
    alternatives: ["db-row"],
    technique: exerciseTechniques["trx-row"],
  },
  ...expandedExercises,
  ...timedExerciseCards,
};

const legacyIds: Record<string, [name: string, id: string]> = {
  "A-1": ["Low Row s jednoručkami", "db-row"],
  "A-2": ["Shyby", "pull-up"],
  "A-3": ["Bench press", "bench"],
  "A-4": ["Rumunský mrtvý tah", "rdl"],
  "A-5": ["Tlaky s jednoručkami", "db-press"],
  "A-6": ["Hamstring glide", "hamstring"],
  "A-7": ["Roller", "roller"],
  "B-1": ["Mrtvý tah", "deadlift"],
  "B-2": ["Tlaky s jednoručkami", "db-press"],
  "B-3": ["Bench press", "bench"],
  "B-4": ["Výpady s jednoručkami", "lunge"],
  "B-5": ["Dřep", "squat"],
  "B-6": ["Stahování horní kladky", "lat"],
  "B-7": ["Rotátory P + L", "rotator"],
  "B-8": ["OSA Row", "row"],
  "B-9": ["Rumunský mrtvý tah", "rdl"],
  "B-11": ["Tricepsové stlačování lana na kladce", "triceps"],
};

const verifiedLegacyGuides: Partial<Record<string, string>> = {
  "A-5": "db-overhead-press",
  "B-2": "db-overhead-press",
  "A-6": "sliding-leg-curl",
  "B-9": "rdl-db",
};

export function getExercise(id?: string): ExerciseRecord | undefined {
  return id && Object.hasOwn(exerciseDatabase, id)
    ? exerciseDatabase[id]
    : undefined;
}

export function catalogId(exercise: Ex): string | undefined {
  if (exercise.exerciseId !== undefined)
    return getExercise(exercise.exerciseId) ? exercise.exerciseId : undefined;
  const legacy = Object.hasOwn(legacyIds, exercise.id)
    ? legacyIds[exercise.id]
    : undefined;
  return legacy?.[0] === exercise.name ? legacy[1] : undefined;
}

export function exerciseGuideId(exercise: Ex): string | undefined {
  // Keep legacy catalog identities for the training history. Use the documented
  // variant only for the guide of an unmodified model-plan entry.
  const verified = Object.hasOwn(verifiedLegacyGuides, exercise.id)
    ? verifiedLegacyGuides[exercise.id]
    : undefined;
  if (
    verified &&
    exercise.exerciseId === undefined &&
    legacyIds[exercise.id][0] === exercise.name
  )
    return verified;
  const id = catalogId(exercise);
  if (id) return id;
  const normalize = (name: string) =>
    name.trim().replace(/\s+/g, " ").toLocaleLowerCase("cs-CZ");
  const name = normalize(exercise.name);
  if (name === normalize("Roller / zvedání kolen ve visu")) {
    return "roller-or-knees";
  }
  const candidates = new Set([
    ...Object.entries(exerciseDatabase)
      .filter(([, entry]) =>
        [entry.name, ...(entry.aliases ?? [])].some(
          (label) => normalize(label) === name,
        ),
      )
      .map(([key]) => key),
    ...Object.values(legacyIds)
      .filter(([label]) => normalize(label) === name)
      .map(([, key]) => key),
  ]);
  return candidates.size === 1 ? [...candidates][0] : undefined;
}
