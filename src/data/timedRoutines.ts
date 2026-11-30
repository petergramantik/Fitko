import type { BodyArea, TimedKind, TimedStep } from "../domain/data.ts";

const mobility: (TimedStep & { areas: BodyArea[] })[] = [
  {
    title: "Kotníky u stěny",
    instruction:
      "S patou na zemi pomalu veď koleno ke stěně ve směru prstů. V polovině vystřídej strany.",
    seconds: 60,
    phase: "work",
    areas: ["lower"],
  },
  {
    title: "Rotace kyčlí vsedě 90/90",
    instruction:
      "Sedni s pokrčenými koleny. S oporou rukou podle potřeby je překlápěj ze strany na stranu v pohodlném rozsahu.",
    seconds: 60,
    phase: "work",
    areas: ["lower", "back"],
  },
  {
    title: "Přední strana kyčle v polokleku",
    instruction:
      "Lehce podsaď pánev a posuň ji vpřed bez prohnutí beder. V polovině vystřídej nohy.",
    seconds: 60,
    phase: "work",
    areas: ["lower", "back"],
  },
  {
    title: "Rotace hrudníku vleže na boku",
    instruction:
      "S pokrčenými koleny otevři horní paži a otoč hrudník. Kolena zůstávají u sebe. V polovině vystřídej strany.",
    seconds: 60,
    phase: "work",
    areas: ["shoulder", "back"],
  },
  {
    title: "Klouzání předloktí po stěně",
    instruction:
      "Opři předloktí o stěnu a pomalu je posuň vzhůru. Zastav před bolestí nebo prohnutím beder.",
    seconds: 60,
    phase: "work",
    areas: ["shoulder"],
  },
  {
    title: "Pomalý předklon v kyčlích",
    instruction:
      "Mírně pokrč kolena a pošli boky dozadu. Vrať se do stoje, jakmile cítíš lehké napětí vzadu na stehnech.",
    seconds: 60,
    phase: "work",
    areas: ["lower", "back"],
  },
];

const swing = {
  title: "Kettlebell swing",
  instruction:
    "Pošli boky dozadu a rozhýbej kettlebell napřímením kyčlí. Paže vedou zátěž, nahoře se nezakláněj.",
};
const snatch =
  "Veď kettlebell blízko těla, zrychli z kyčlí a plynule provlékni ruku madlem. Zakonči ve stabilní poloze nad hlavou.";
const squatPress =
  "Drž kettlebell u ramene. Udělej dřep a při vzpřímení plynule vytlač zátěž nad hlavu bez záklonu.";
const lunge =
  "Udělej krok dozadu, pokrč obě kolena a vrať se tlakem přes celé přední chodidlo.";
export const hiitRounds = [
  [
    swing,
    {
      title: "Jumping jacks",
      instruction:
        "Střídej skok do rozkročení se zvednutím paží a návrat. Dopadej měkce, případně rozkročuj bez výskoku.",
    },
  ],
  [
    swing,
    {
      title: "Kliky",
      instruction:
        "Drž trup zpevněný a lokty veď šikmo dozadu. Pro lehčí variantu opři ruce o stabilní lavici.",
    },
  ],
  [
    { title: "Kettlebell snatch levou", instruction: snatch },
    { title: "Kettlebell snatch pravou", instruction: snatch },
  ],
  [
    { title: "Dřep s tlakem kettlebellu levou", instruction: squatPress },
    { title: "Dřep s tlakem kettlebellu pravou", instruction: squatPress },
  ],
  [
    swing,
    {
      title: "Střídavé výpady vzad",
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
