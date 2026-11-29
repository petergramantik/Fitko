import type { Ex, LoadUnit } from "../domain/data";

export type Technique = {
  setup: string;
  phases: [string, string, string];
  breathing: string;
  errors: string;
  safety: string;
};

type ExerciseRecord = {
  name: string;
  equipment: string;
  muscles: string;
  defaultLoad?: LoadUnit;
  perSide?: boolean;
  technique?: Technique;
  alternatives: string[];
  illustrations?: {
    asset: "bench-hips";
    status: "reviewed";
    label: string;
    alt: string;
  }[];
};

export const exerciseDatabase: Readonly<Record<string, ExerciseRecord>> = {
  "db-row": {
    name: "Low Row s jednoručkou s oporou",
    equipment: "Jednoručka a lavice",
    muscles: "Široký sval zádový, mezilopatkové svaly, ohybače lokte",
    defaultLoad: "per-hand",
    perSide: true,
    alternatives: ["row", "lat"],
    technique: {
      setup:
        "Jednu ruku a koleno opři o lavici. Pracovní paže visí pod ramenem a trup je stabilní.",
      phases: [
        "Srovnej ramena a boky.",
        "Přitáhni loket k boku bez otáčení trupu.",
        "Spusť činku do natažení paže pod kontrolou.",
      ],
      breathing: "Vydechni při přítahu a nadechni při spouštění.",
      errors: "Rotace trupu, trhnutí a zvedání ramene k uchu.",
      safety: "Lavice musí být stabilní. Zvol rozsah bez zhoršení bolesti.",
    },
  },
  "pull-up": {
    name: "Shyby",
    equipment: "Hrazda",
    muscles: "Široký sval zádový, ohybače lokte",
    defaultLoad: "bodyweight",
    alternatives: ["lat"],
    technique: {
      setup: "Uchop hrazdu nadhmatem přibližně na šířku ramen a zpevni trup.",
      phases: [
        "Začni v kontrolovaném visu.",
        "Táhni lokty směrem k bokům a zvedej trup bez švihu.",
        "Pomalu se vrať do kontrolovaného visu.",
      ],
      breathing: "Vydechni při přítahu a nadechni při spouštění.",
      errors: "Vykopávání nohama a vytahování brady zakláněním.",
      safety: "Zkontroluj upevnění hrazdy a přístup ze stabilní podložky.",
    },
  },
  bench: {
    name: "Bench press",
    equipment: "Rovná lavice, osa, kotouče a stojan",
    muscles: "Velký prsní sval, přední část deltového svalu, triceps",
    defaultLoad: "total",
    alternatives: ["db-flat-press"],
    illustrations: [
      {
        asset: "bench-hips",
        status: "reviewed",
        label: "Chyba při tlaku · zvednuté hýždě",
        alt: "Hýždě jsou nad podložkou, zatímco horní záda a chodidla zůstávají opřená.",
      },
    ],
    technique: {
      setup:
        "Polož chodidla pevně na zem. Opři horní záda a hýždě o lavici. Uchop osu nadhmatem s palcem kolem osy.",
      phases: [
        "Vyjmi osu ze stojanu do stabilní polohy nad rameny.",
        "Spusť osu kontrolovaně k dolní části hrudníku.",
        "Vytlač osu vzhůru a mírně zpět nad ramena.",
      ],
      breathing:
        "Nadechni se a zpevni trup před spuštěním. Při tlaku postupně vydechuj.",
      errors: "Odraz osy od hrudníku, zvedání hýždí, výrazně zalomená zápěstí.",
      safety:
        "Použij nastavené bezpečnostní dorazy nebo spolehlivou dopomoc. Přeruš tlak, pokud zhoršuje bolest.",
    },
  },
  rdl: {
    name: "Rumunský mrtvý tah",
    equipment: "Vyber osu nebo jednoručky",
    muscles: "Zadní strana stehen, hýždě",
    alternatives: ["rdl-barbell", "rdl-db"],
  },
  "rdl-barbell": {
    name: "Rumunský mrtvý tah s osou",
    equipment: "Osa a kotouče",
    muscles: "Zadní strana stehen, hýždě",
    defaultLoad: "total",
    alternatives: ["rdl-db"],
    technique: {
      setup:
        "Začni ve stoji s osou u stehen. Mírně pokrč kolena a zpevni trup.",
      phases: [
        "Zatlač boky dozadu.",
        "Spouštěj osu těsně podél nohou do rozsahu, ve kterém udržíš polohu trupu.",
        "Narovnej se pohybem v kyčlích bez záklonu.",
      ],
      breathing: "Nadechni se před spuštěním, při návratu vydechuj.",
      errors:
        "Osa daleko od těla, přechod do dřepu a vynucení dotyku s podlahou.",
      safety:
        "Rozsah určuje kontrola a pohodlí. Před pracovním zatížením nacvič pohyb s lehkou osou.",
    },
  },
  "rdl-db": {
    name: "Rumunský mrtvý tah s jednoručkami",
    equipment: "Dvě jednoručky",
    muscles: "Zadní strana stehen, hýždě",
    defaultLoad: "per-hand",
    alternatives: ["rdl-barbell"],
    technique: {
      setup:
        "Stůj s činkou v každé ruce před stehny. Mírně pokrč kolena a zpevni trup.",
      phases: [
        "Posuň boky dozadu a drž stejný mírný ohyb kolen.",
        "Veď činky podél stehen dolů do kontrolovaného rozsahu.",
        "Stiskem hýždí se vrať do stoje bez záklonu.",
      ],
      breathing: "Nadechni se před spuštěním, při návratu vydechuj.",
      errors:
        "Vzdálení činek od nohou, výrazné pokrčení kolen, zakončení v záklonu.",
      safety: "Zastav spouštění, pokud nedokážeš udržet stabilní trup.",
    },
  },
  "db-press": {
    name: "Tlaky s jednoručkami",
    equipment: "Jednoručky, opora podle varianty",
    muscles: "Podle varianty",
    defaultLoad: "per-hand",
    alternatives: ["db-flat-press", "db-incline-press", "db-overhead-press"],
  },
  "db-flat-press": {
    name: "Tlaky s jednoručkami na rovné lavici",
    equipment: "Dvě jednoručky a rovná lavice",
    muscles: "Prsní svaly, triceps, přední část ramen",
    defaultLoad: "per-hand",
    alternatives: ["bench", "db-incline-press"],
    technique: {
      setup:
        "Lehni na lavici, opři chodidla a stabilizuj lopatky. Začni s činkami nad hrudníkem.",
      phases: [
        "Srovnej zápěstí s předloktím.",
        "Spusť činky po stranách hrudníku, lokty šikmo od trupu.",
        "Vytlač činky nad hrudník bez srážení.",
      ],
      breathing: "Nadechni se při spouštění a vydechni při tlaku.",
      errors: "Lokty do pravého úhlu vůči trupu, propad ramen a odraz.",
      safety:
        "Použij váhu, se kterou bezpečně zaujmeš i opustíš výchozí polohu.",
    },
  },
  "db-incline-press": {
    name: "Tlaky s jednoručkami na šikmé lavici",
    equipment: "Dvě jednoručky a šikmá lavice",
    muscles: "Horní část velkého prsního svalu, přední část ramen, triceps",
    defaultLoad: "per-hand",
    alternatives: ["db-flat-press"],
    technique: {
      setup:
        "Nastav mírný sklon opěradla, opři záda a chodidla a zpevni lopatky.",
      phases: [
        "Drž činky nad horní částí hrudníku.",
        "Spouštěj lokty šikmo od trupu do pohodlného rozsahu.",
        "Vytlač činky vzhůru bez zvedání zad z lavice.",
      ],
      breathing: "Nadechni se při spouštění a vydechni při tlaku.",
      errors:
        "Příliš hluboké spuštění, vytočení zápěstí a uvolnění opory nohou.",
      safety: "Zajisti polohu opěradla před nasazením zátěže.",
    },
  },
  "db-overhead-press": {
    name: "Tlaky s jednoručkami nad hlavu vsedě",
    equipment: "Dvě jednoručky a lavice s opěradlem",
    muscles: "Deltové svaly, triceps",
    defaultLoad: "per-hand",
    alternatives: [],
    technique: {
      setup:
        "Sedni s oporou zad, činky zvedni k ramenům a lokty umísti mírně před trup.",
      phases: [
        "Zpevni trup, chodidla nech na podlaze.",
        "Vytlač činky nad hlavu v pohodlném rozsahu.",
        "Pomalu je spusť k ramenům.",
      ],
      breathing: "Vydechni při tlaku a nadechni při spouštění.",
      errors: "Výrazné prohnutí beder a kompenzace záklonem.",
      safety: "Přeruš tlak, pokud zhoršuje bolest ramene.",
    },
  },
  hamstring: {
    name: "Hamstring glide",
    equipment: "Podle varianty",
    muscles: "Podle varianty",
    alternatives: ["sliding-leg-curl"],
  },
  "sliding-leg-curl": {
    name: "Zakopávání s klouzáním pat",
    equipment: "Kluzné podložky a hladká podlaha",
    muscles: "Zadní strana stehen, hýždě",
    defaultLoad: "bodyweight",
    alternatives: [],
    technique: {
      setup:
        "Lehni na záda, paty polož na podložky, pokrč kolena a přizvedni pánev.",
      phases: [
        "Zpevni střed těla.",
        "Pomalu odsuň paty do rozsahu, ve kterém udržíš pánev.",
        "Přitáhni paty kontrolovaně k tělu.",
      ],
      breathing: "Dýchej plynule, při přitažení můžeš vydechnout.",
      errors: "Propad pánve a trhavé posuny.",
      safety:
        "Začni kratším rozsahem a zkontroluj, zda paty nekloužou mimo podložky.",
    },
  },
  roller: {
    name: "Roller z kleku",
    equipment: "Posilovací kolečko, podložka",
    muscles: "Břišní svaly a stabilizátory trupu",
    defaultLoad: "bodyweight",
    alternatives: ["knees"],
    technique: {
      setup: "Klekni si, drž kolečko pod rameny a zpevni břicho.",
      phases: [
        "Vytvoř pevnou polohu žeber a pánve.",
        "Odvaluj kolečko vpřed jen do rozsahu s kontrolou beder.",
        "Plynule se vrať do kleku.",
      ],
      breathing: "Dýchej plynule, při návratu vydechuj.",
      errors: "Propad v bedrech a návrat pouze posunem pánve dozadu.",
      safety: "Při zhoršující se bolesti zad nebo ramene sérii ukonči.",
    },
  },
  deadlift: {
    name: "Mrtvý tah s osou",
    equipment: "Osa a kotouče",
    muscles: "Hýždě, zadní strana stehen, kvadricepsy a vzpřimovače páteře",
    defaultLoad: "total",
    alternatives: [],
    technique: {
      setup:
        "Postav se tak, aby osa byla nad středem chodidla. Pokrč kyčle a kolena, uchop osu a zpevni trup.",
      phases: [
        "Připrav tah, než se osa odlepí od země.",
        "Tlač chodidly do podlahy a veď osu blízko nohou.",
        "Dokonči ve vzpřímeném stoji a spusť osu pod kontrolou.",
      ],
      breathing:
        "Nadechni se a zpevni před zdvihem. Výdech dokonči při nebo po vzpřímení.",
      errors: "Trhnutí osou, ztráta stabilní polohy trupu, záklon nahoře.",
      safety: "Zátěž a výšku osy nastav podle kontroly pohybu.",
    },
  },
  lunge: {
    name: "Výpady vpřed s jednoručkami",
    equipment: "Dvě jednoručky",
    muscles: "Kvadricepsy, hýždě",
    defaultLoad: "per-hand",
    perSide: true,
    alternatives: ["squat"],
    technique: {
      setup: "Stůj vzpřímeně s činkami podél těla.",
      phases: [
        "Vykroč dopředu a opři celé přední chodidlo.",
        "Pokrč obě kolena a drž přední koleno ve směru chodidla.",
        "Zatlač předním chodidlem a vrať se do stoje.",
      ],
      breathing: "Nadechni při klesání a vydechni při návratu.",
      errors:
        "Propad kolena dovnitř, ztráta opory přední paty, houpání činkami.",
      safety: "Zvol délku kroku a zátěž, při nichž udržíš rovnováhu.",
    },
  },
  squat: {
    name: "Dřep s osou na zádech",
    equipment: "Osa, kotouče, stojan",
    muscles: "Kvadricepsy, hýždě, přitahovače stehen",
    defaultLoad: "total",
    alternatives: ["lunge"],
    technique: {
      setup:
        "Polož osu na horní záda, vystup ze stojanu a najdi stabilní postoj.",
      phases: [
        "Zpevni trup a rozlož tlak přes celé chodidlo.",
        "Pokrč současně kyčle a kolena do kontrolovaného rozsahu.",
        "Vstaň s koleny ve směru chodidel.",
      ],
      breathing: "Nadechni se a zpevni před klesáním, při vstávání vydechuj.",
      errors:
        "Přepadávání na špičky, ztráta kontroly kolen a příliš hluboký rozsah pro danou zátěž.",
      safety:
        "Před sérií nastav jistící dorazy a nech prostor pro bezpečný návrat do stojanu.",
    },
  },
  lat: {
    name: "Stahování horní kladky",
    equipment: "Horní kladka a dlouhé madlo",
    muscles: "Široký sval zádový a ohybače lokte",
    defaultLoad: "total",
    alternatives: ["pull-up"],
    technique: {
      setup: "Sedni s chodidly na zemi, zajisti stehna a uchop madlo.",
      phases: [
        "Začni s nataženými pažemi.",
        "Táhni lokty směrem k bokům a madlo k hornímu hrudníku.",
        "Nech madlo kontrolovaně vystoupat.",
      ],
      breathing: "Vydechni při stažení, nadechni se při návratu.",
      errors: "Tah za hlavu, trhání a velký záklon trupu.",
      safety: "Nastav sed a zátěž tak, aby tě kladka nezvedala.",
    },
  },
  rotator: {
    name: "Rotátory P + L",
    equipment: "Podle varianty",
    muscles: "Rotátorová manžeta podle varianty",
    alternatives: ["band-external-rotation"],
  },
  "band-external-rotation": {
    name: "Zevní rotace ramene s gumou",
    equipment: "Lehká guma a pevný úchyt",
    muscles: "Podhřebenový a malý oblý sval",
    perSide: true,
    alternatives: [],
    technique: {
      setup:
        "Připevni gumu přibližně ve výšce lokte. Stůj bokem, pracovní loket je u těla ohnutý asi do pravého úhlu.",
      phases: [
        "Začni předloktím před břichem a s mírným napětím gumy.",
        "Otáčej předloktí od těla, loket drž u boku.",
        "Vrať se pod kontrolou.",
      ],
      breathing: "Dýchej průběžně.",
      errors: "Otáčení trupu, zvedání lokte a odpor, který narušuje kontrolu.",
      safety:
        "Přeruš cvik při nové nebo horší bolesti. Přetrvávající omezení patří k odbornému posouzení.",
    },
  },
  row: {
    name: "Přítahy osy v předklonu",
    equipment: "Osa a kotouče",
    muscles: "Široký sval zádový, mezilopatkové svaly a ohybače lokte",
    defaultLoad: "total",
    alternatives: ["db-row"],
    technique: {
      setup:
        "Předkloň se pohybem v kyčlích, pokrč kolena a nech osu viset v natažených pažích.",
      phases: [
        "Zpevni trup.",
        "Přitáhni osu ke spodní části břicha bez změny předklonu.",
        "Pozvolna natáhni paže.",
      ],
      breathing: "Vydechni při přítahu a nadechni při spuštění.",
      errors: "Rozhoupání trupu, trhnutí osou a ztráta rovnováhy.",
      safety: "Pokud předklon neudržíš, uber zátěž nebo zvol přítah s oporou.",
    },
  },
  knees: {
    name: "Zvedání kolen ve visu",
    equipment: "Hrazda",
    muscles: "Břišní svaly a ohybače kyčlí",
    defaultLoad: "bodyweight",
    alternatives: ["roller"],
    technique: {
      setup: "Uchop hrazdu a přejdi do stabilního visu.",
      phases: [
        "Zpevni trup bez houpání.",
        "Zvedni pokrčená kolena a jemně přibliž pánev k žebrům.",
        "Spusť nohy kontrolovaně.",
      ],
      breathing: "Vydechni při zvedání a nadechni při spouštění.",
      errors: "Švih nohama a ztráta stabilní polohy ramen.",
      safety:
        "Přeruš sérii, pokud selhává úchop nebo se zhoršuje bolest ramene.",
    },
  },
  triceps: {
    name: "Tricepsové stlačování lana na kladce",
    equipment: "Horní kladka a lano",
    muscles: "Triceps",
    defaultLoad: "total",
    alternatives: [],
    technique: {
      setup: "Stůj u kladky s lokty u boků a stabilním trupem.",
      phases: [
        "Začni s pokrčenými lokty a neutrálními zápěstími.",
        "Napni lokty a veď konce lana vedle stehen.",
        "Vrať předloktí kontrolovaně, nadloktí drž u těla.",
      ],
      breathing: "Vydechni při stlačení a nadechni při návratu.",
      errors: "Přenos odporu do pohybu trupu a posouvání loktů.",
      safety: "Zkontroluj zapojení karabiny a použij plynulý odpor.",
    },
  },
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
