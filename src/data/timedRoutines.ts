import { defaultResetPlans } from "./ttReset.ts";
import type {
  BodyArea,
  Data,
  TimedKind,
  TimedPlan,
  TimedStep,
} from "../domain/data.ts";

const mobility: (TimedStep & { areas: BodyArea[] })[] = [
  {
    title: "Kotníky u stěny",
    exerciseId: "wall-ankle-mobility",
    instruction:
      "S patou na zemi pomalu veď koleno ke stěně ve směru prstů. V polovině vystřídej strany.",
    seconds: 60,
    phase: "work",
    areas: ["lower"],
  },
  {
    title: "Rotace kyčlí vsedě 90/90",
    exerciseId: "seated-hip-90-90",
    instruction:
      "Sedni s pokrčenými koleny. S oporou rukou podle potřeby je překlápěj ze strany na stranu v pohodlném rozsahu.",
    seconds: 60,
    phase: "work",
    areas: ["lower", "back"],
  },
  {
    title: "Přední strana kyčle v polokleku",
    exerciseId: "half-kneeling-hip-flexor",
    instruction:
      "Lehce podsaď pánev a posuň ji vpřed bez prohnutí beder. V polovině vystřídej nohy.",
    seconds: 60,
    phase: "work",
    areas: ["lower", "back"],
  },
  {
    title: "Rotace hrudníku vleže na boku",
    exerciseId: "open-book-rotation",
    instruction:
      "S pokrčenými koleny otevři horní paži a otoč hrudník. Kolena zůstávají u sebe. V polovině vystřídej strany.",
    seconds: 60,
    phase: "work",
    areas: ["shoulder", "back"],
  },
  {
    title: "Klouzání předloktí po stěně",
    exerciseId: "forearm-wall-slide",
    instruction:
      "Opři předloktí o stěnu a pomalu je posuň vzhůru. Zastav před bolestí nebo prohnutím beder.",
    seconds: 60,
    phase: "work",
    areas: ["shoulder"],
  },
  {
    title: "Pomalý předklon v kyčlích",
    exerciseId: "bodyweight-hip-hinge",
    instruction:
      "Mírně pokrč kolena a pošli boky dozadu. Vrať se do stoje, jakmile cítíš lehké napětí vzadu na stehnech.",
    seconds: 60,
    phase: "work",
    areas: ["lower", "back"],
  },
];

const swing = {
  title: "Kettlebell swing",
  exerciseId: "kb-swing",
  instruction:
    "Pošli boky dozadu a rozhýbej kettlebell napřímením kyčlí. Paže vedou zátěž, nahoře se nezakláněj.",
};
const snatch =
  "Veď kettlebell blízko těla, zrychli z kyčlí a plynule provlékni ruku madlem. Zakonči ve stabilní poloze nad hlavou.";
const squatPress =
  "Drž kettlebell u ramene. Udělej dřep a při vzpřímení plynule vytlač zátěž nad hlavu bez záklonu.";
const lunge =
  "Udělej krok dozadu, pokrč obě kolena a vrať se tlakem přes celé přední chodidlo.";
const hiitRounds = [
  [
    swing,
    {
      title: "Jumping jacks",
      exerciseId: "jumping-jack",
      instruction:
        "Střídej skok do rozkročení se zvednutím paží a návrat. Dopadej měkce, případně rozkročuj bez výskoku.",
    },
  ],
  [
    swing,
    {
      title: "Kliky",
      exerciseId: "floor-push-up",
      instruction:
        "Drž trup zpevněný a lokty veď šikmo dozadu. Pro lehčí variantu opři ruce o stabilní lavici.",
    },
  ],
  [
    {
      title: "Kettlebell snatch levou",
      exerciseId: "kb-snatch",
      instruction: snatch,
    },
    {
      title: "Kettlebell snatch pravou",
      exerciseId: "kb-snatch",
      instruction: snatch,
    },
  ],
  [
    {
      title: "Dřep s tlakem kettlebellu levou",
      exerciseId: "kb-squat-press",
      instruction: squatPress,
    },
    {
      title: "Dřep s tlakem kettlebellu pravou",
      exerciseId: "kb-squat-press",
      instruction: squatPress,
    },
  ],
  [
    swing,
    {
      title: "Střídavé výpady vzad",
      exerciseId: "bodyweight-reverse-lunge",
      instruction: lunge + " Po každém opakování vystřídej nohy.",
    },
  ],
];

export function mobilitySteps(areas: Set<BodyArea>): TimedStep[] {
  if (areas.has("other")) return [];
  return mobility.flatMap(({ areas: affected, ...step }) =>
    affected.some((area) => areas.has(area)) ? [] : [step],
  );
}

export function routineSteps(
  kind: TimedKind,
  work: number,
  rest: number,
  areas: Set<BodyArea>,
): TimedStep[] {
  if (kind === "mobility") {
    const steps = mobilitySteps(areas);
    return steps.flatMap((step, index) =>
      index === steps.length - 1
        ? [step]
        : [
            step,
            {
              title: "Změna polohy",
              instruction: "V klidu se přesuň do výchozí polohy dalšího cviku.",
              phase: "rest",
              seconds: 10,
            },
          ],
    );
  }
  const exercises: TimedStep[] = hiitRounds.flatMap((moves, index) =>
    moves.map((move) => ({
      ...move,
      seconds: work,
      phase: "work",
      round: index + 1,
    })),
  );
  return [
    {
      title: "Rozcvičení",
      instruction:
        "Začni svižnou chůzí na místě. Přidej pokrčení v kyčlích, dřepy bez zátěže a několik lehkých opakování známých pohybů.",
      phase: "warmup",
      seconds: 300,
    },
    ...exercises.flatMap((step, index): TimedStep[] => {
      const next = exercises[index + 1];
      return next
        ? [
            step,
            {
              title: "Pauza",
              instruction:
                "Uvolni ruce, vydýchej se a připrav se na další cvik.",
              phase: "rest",
              seconds: rest,
              round: step.round,
            },
          ]
        : [step];
    }),
    {
      title: "Zklidnění",
      instruction:
        "Pomalou chůzí na místě a klidným dýcháním postupně sniž tep.",
      phase: "cooldown",
      seconds: 180,
    },
  ];
}

const defaultPlans: TimedPlan[] = [
  {
    id: "timed-mobility",
    name: "Mobilita celého těla",
    kind: "mobility",
    steps: routineSteps("mobility", 0, 0, new Set()),
  },
  {
    id: "timed-hiit",
    name: "HIIT s kettlebellem",
    kind: "hiit",
    steps: routineSteps("hiit", 20, 30, new Set()),
  },
];

export function timedPlans(data: Pick<Data, "timedPlans"> & Partial<Pick<Data,"sessions">>) {
  const stored=data.timedPlans ?? defaultPlans;
  return [...stored,...defaultResetPlans({sessions:data.sessions??[]}).filter(p=>!stored.some(s=>s.id===p.id))];
}

const legacyExercises = new Map(
  defaultPlans.flatMap(({ steps }) =>
    steps.flatMap(({ title, exerciseId }) =>
      exerciseId ? [[title, exerciseId] as const] : [],
    ),
  ),
);

export function timedStepExerciseId(step: TimedStep) {
  return (
    step.exerciseId ??
    (step.phase === "work" ? legacyExercises.get(step.title) : undefined)
  );
}

export const mobilityAreas: Record<string, BodyArea[]> = {
  ...Object.fromEntries(
    mobility.map(({ exerciseId, areas }) => [exerciseId!, areas]),
  ),
  "dead-bug": ["back"],
  "bird-dog": ["shoulder", "back", "lower"],
  "floor-glute-bridge": ["back", "lower"],
};

export function allowsMobility(step: TimedStep, areas: Set<BodyArea>) {
  if (step.phase !== "work") return true;
  if (areas.has("other")) return false;
  const id = timedStepExerciseId(step);
  const affected =
    id && Object.hasOwn(mobilityAreas, id) ? mobilityAreas[id] : undefined;
  return affected ? affected.every((area) => !areas.has(area)) : !areas.size;
}

export function prepareTimedPlan(plan: TimedPlan, areas: Set<BodyArea>) {
  if (plan.kind === "hiit" || !areas.size) return plan.steps;
  const available = plan.steps.filter(
    (step, index, steps) =>
      allowsMobility(step, areas) &&
      (step.phase !== "rest" ||
        steps[index - 1]?.phase !== "work" ||
        allowsMobility(steps[index - 1], areas)),
  );
  return available.filter(
    (step, index) =>
      step.phase !== "rest" ||
      available.slice(index + 1).some((next) => next.phase === "work"),
  );
}
