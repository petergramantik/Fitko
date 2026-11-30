import type { ExerciseRecord } from "./exercises.ts";
import { newIllustrations } from "./newIllustrations.ts";

const nasm = (slug: string) =>
  [
    "NASM",
    "https://www.nasm.org/resource-center/exercise-library/" + slug,
  ] as const;
const lunge = [
  "NSCA · Varianty výpadu",
  "https://www.nsca.com/education/articles/ptq/the-undervalued-lunge/",
] as const;
const curl = [
  "Mayo Clinic · Bicepsový zdvih",
  "https://www.mayoclinic.org/healthy-lifestyle/fitness/multimedia/biceps-curl/vid-20084675",
] as const;
const cable = [
  "BodyCraft · Technika cviků na kladce",
  "https://www.bodycraft.com/pdfs/exercise/Functional-Trainer-Arms.pdf",
] as const;
const rollout = [
  "Catalyst Athletics · Výsun z kleku",
  "https://catalystathletics.com/exercise/135/Ab-Rollout/",
] as const;
const rdl = [
  "ACE · Rumunský tah a varianty",
  "https://www.acefitness.org/continuing-education/certified/may-2025/8865/the-ace-do-it-better-series-the-romanian-deadlift/",
] as const;
const legCurl = [
  "UCSF · Zakopávání s klouzáním pat",
  "https://sportsrehab.ucsf.edu/hamstring",
] as const;

type Card = {
  name: string;
  equipment: string;
  muscles: string;
  load: NonNullable<ExerciseRecord["defaultLoad"]>;
  side?: boolean;
  repetitionUnit?: ExerciseRecord["repetitionUnit"];
  setup: string;
  phases: [[string, string], [string, string], [string, string]];
  breathing: string;
  check: string;
  errors: [string, string][];
  safety: string;
  sources: readonly [
    readonly [string, string],
    ...ReadonlyArray<readonly [string, string]>,
  ];
};

const cards: Record<string, Card> = {
  "landmine-squat": {
    name: "Dřep s landmine",
    equipment: "Osa, pevný landmine adaptér a podle zátěže kotouče s objímkou",
    muscles: "Čtyřhlavý sval stehenní, hýžďové svaly a trup",
    load: "landmine-plates",
    setup:
      "Zajisti jeden konec osy v adaptéru. Postav se čelem k němu a volný konec osy drž oběma rukama u hrudníku.",
    phases: [
      [
        "Postoj",
        "Najdi vzdálenost, ve které tě dráha osy vede mezi obě chodidla.",
      ],
      [
        "Dřep",
        "Pokrč kolena i kyčle. Kolena sledují špičky a celé chodidlo je na podlaze.",
      ],
      [
        "Postavení",
        "Zatlač oběma chodidly do země a vrať se do vzpřímení bez záklonu.",
      ],
    ],
    breathing: "Nádech a zpevnění před sestupem, výdech při vstávání.",
    check:
      "Volný konec osy zůstává u hrudníku a pohybuje se v přirozeném oblouku.",
    errors: [
      ["Zvedáš paty", "Změň odstup od adaptéru nebo zkrať hloubku."],
      ["Tlačíš osu pažemi pryč", "Drž ji u hrudníku a práci veď nohama."],
    ],
    safety:
      "Nacvič zdvih volného konce s prázdnou osou, zajisti kotouče a nech prostor pro dráhu osy.",
    sources: [
      [
        "Collins a kol. · Landmine a goblet dřep",
        "https://pubmed.ncbi.nlm.nih.gov/34341315/",
      ],
    ],
  },
  "kb-goblet-squat": {
    name: "Goblet dřep s kettlebellem",
    equipment: "Kettlebell",
    muscles: "Čtyřhlavý sval stehenní a hýžďové svaly",
    load: "total",
    setup:
      "Oběma rukama drž kettlebell za rohy blízko hrudníku a stůj oběma chodidly na podlaze.",
    phases: [
      ["Vzpřímený stoj", "Zpevni trup a rovnoměrně zatěž obě chodidla."],
      [
        "Pokles",
        "Pokrč kolena i kyčle a klesej mezi chodidla, kolena ve směru špiček.",
      ],
      [
        "Návrat nahoru",
        "Zatlač do země celými chodidly a zachovej stejnou oporu.",
      ],
    ],
    breathing: "Nádech při klesání, výdech při zvednutí.",
    check: "Zvonec necestuje vpřed a paty drží podlahu.",
    errors: [
      ["Kettlebell se vzdaluje", "Uber zátěž a přibliž jej k hrudníku."],
      ["Kolena se sbíhají", "Zkrať rozsah a veď kolena za špičkami."],
    ],
    safety: "Použij hloubku, v níž udržíš rovnováhu a oporu.",
    sources: [nasm("goblet-squat")],
  },
  "reverse-lunge": {
    name: "Výpad vzad s jednoručkami",
    equipment: "Dvě jednoručky",
    muscles: "Čtyřhlavý sval stehenní a hýžďové svaly",
    load: "per-hand",
    side: true,
    setup: "Drž jednoručky podél těla a postav chodidla zhruba na šířku boků.",
    phases: [
      [
        "Krok dozadu",
        "Jednou nohou vykroč přímo vzad, přední chodidlo zůstává na zemi.",
      ],
      [
        "Pokles",
        "Pokrč obě kolena. Přední koleno drž ve směru špičky, zadní koleno nad zemí.",
      ],
      [
        "Návrat",
        "Odtlač se hlavně předním chodidlem a vrať zadní nohu do stoje.",
      ],
    ],
    breathing: "Nadechni se při sestupu, vydechni při návratu.",
    check: "Přední pata drží podlahu a trup se neotáčí.",
    errors: [
      ["Zadní noha kříží osu těla", "Kroku dej vlastní stopu."],
      ["Náraz kolenem do podlahy", "Uber hloubku a zpomal."],
    ],
    safety: "Nacvič stabilitu bez činek, než je přidáš.",
    sources: [lunge],
  },
  "lateral-lunge": {
    name: "Boční výpad",
    equipment: "Volný prostor a rovná podlaha",
    muscles: "Hýžďové svaly, čtyřhlavý sval stehenní a přitahovače kyčle",
    load: "bodyweight",
    side: true,
    setup: "Postav se vzpřímeně se špičkami vpřed a rukama před hrudníkem.",
    phases: [
      [
        "Krok do strany",
        "Polož celé chodidlo do strany a druhé nech na původním místě.",
      ],
      [
        "Přenesení váhy",
        "Pokrč koleno vykročené nohy a posuň pánev dozadu. Druhá noha zůstává dlouhá.",
      ],
      ["Návrat", "Zatlač vykročeným chodidlem a klidně se vrať do středu."],
    ],
    breathing: "Nadechni se při kroku, vydechni při návratu.",
    check: "Váha jde do vykročené nohy se zachovanou oporou paty.",
    errors: [
      [
        "Koleno se propadá dovnitř",
        "Zkrať krok a udrž koleno ve směru špičky.",
      ],
      ["Pohyb se přehání do strany", "Zastav dřív a udrž rovnováhu."],
    ],
    safety: "Zvětšuj rozsah postupně, zvlášť při návratu po pauze.",
    sources: [lunge],
  },
  "leg-extension": {
    name: "Předkopávání na stroji",
    equipment: "Stroj na předkopávání",
    muscles: "Čtyřhlavý sval stehenní",
    load: "total",
    setup:
      "Nastav opěradlo a vyrovnej osu otáčení stroje s kolenem. Válec nastav před dolní část holeně nad kotník.",
    phases: [
      ["Opora", "Opři záda, drž madla a začni s pokrčenými koleny."],
      ["Předkopnutí", "Plynule narovnávej kolena do pohodlného rozsahu."],
      [
        "Kontrolovaný návrat",
        "Spusť válec bez pádu závaží a nech kolena znovu pokrčit.",
      ],
    ],
    breathing: "Vydechni při natažení, nadechni se při návratu.",
    check: "Pánev zůstává v sedáku a pohyb vychází z kolen.",
    errors: [
      ["Válec je na chodidle", "Nastav ho nad kotník na holeň."],
      ["Šviháš trupem", "Uber zátěž a zpomal."],
    ],
    safety: "Zkontroluj nastavení stroje a používej bezbolestný rozsah.",
    sources: [
      [
        "Life Fitness · Nastavení stroje Axiom",
        "https://www.lftechsupport.com/c/document_library/get_file?folderId=11636425&name=DLFE-121428.pdf",
      ],
    ],
  },
  "calf-raise-single": {
    name: "Výpon jednonož s oporou",
    equipment: "Rovná podlaha a pevná opora",
    muscles: "Dvojhlavý lýtkový sval a hluboký lýtkový sval",
    load: "bodyweight",
    side: true,
    setup:
      "Přidrž se lehce pevného stojanu a přenes váhu na jedno chodidlo. Druhou nohu odlehči.",
    phases: [
      ["Pata dole", "Pracovní chodidlo měj celé na zemi a koleno měkké."],
      ["Výpon", "Zvedni patu rovně nahoru přes přední část chodidla."],
      ["Spuštění", "Polož patu pomalu a bez odrazu zpět na zem."],
    ],
    breathing: "Při výponu vydechni a při návratu se nadechni.",
    check: "Kotník se nekácí do stran a ruka slouží k rovnováze.",
    errors: [
      ["Vytahuješ se oporou", "Povol úchop a zkrať rozsah."],
      ["Poskakuješ", "Vrať patu pomalu na zem."],
    ],
    safety: "Použij pevnou oporu a neklouzavou rovinu.",
    sources: [
      [
        "ACE · Výpony u stěny",
        "https://www.acefitness.org/resources/everyone/exercise-library/73/standing-calf-raises-wall/",
      ],
    ],
  },
  "glute-roller-curl": {
    name: "Zakopávání vleže na glute ham rolleru",
    equipment: "Glute ham roller, podložka a čistá rovná podlaha",
    muscles: "Hamstringy a hýžďové svaly",
    load: "bodyweight",
    setup:
      "Lehni na záda s pažemi na podlaze. Opři obě paty o roller, pokrč kolena a zvedni pánev do nízkého mostu.",
    phases: [
      ["Most", "Zpevni břicho a rozlož oporu rovnoměrně pod obě paty."],
      ["Výsun pat", "Pomalu posouvej roller od těla bez propadnutí pánve."],
      [
        "Zakopnutí",
        "Přitáhni obě paty k tělu a udrž pánev souměrně nad podlahou.",
      ],
    ],
    breathing: "Při přitažení vydechni, při výsunu dýchej plynule.",
    check: "Roller jede rovně a bedra nemění tvar.",
    errors: [
      ["Pánev padá při výsunu", "Zkrať dráhu nebo sniž most."],
      ["Paty ujíždějí nerovnoměrně", "Zpomal a zkontroluj osazení pat."],
    ],
    safety:
      "Začni krátkým výsunem. Ověř, že kolečka jedou hladce a paty mají stabilní oporu.",
    sources: [
      legCurl,
      [
        "Sorinex · Glute Ham Roller",
        "https://www.sorinex.com/products/glute-ham-roller",
      ],
    ],
  },
  "kickstand-rdl": {
    name: "Rumunský tah s předsazenou pracovní nohou",
    equipment: "Dvě jednoručky",
    muscles: "Hamstringy a hýždě přední nohy, svaly trupu",
    load: "per-hand",
    side: true,
    setup:
      "Drž dvě jednoručky před stehny. Jedno chodidlo je celé na podlaze, druhá špička kousek za ním slouží k rovnováze.",
    phases: [
      [
        "Přenesení váhy",
        "Rozlož většinu váhy na celou přední nohu a zpevni trup.",
      ],
      [
        "Kyčle dozadu",
        "Posuň pánev dozadu a spusť činky blízko přední nohy. Přední koleno drž lehce ohnuté.",
      ],
      ["Vzpřímení", "Zatlač přední nohou do země a vrať boky pod trup."],
    ],
    breathing: "Nádech do zpevnění, výdech při vzpřímení.",
    check: "Boky zůstávají rovnoběžné a zadní špička pomáhá s rovnováhou.",
    errors: [
      ["Otáčíš pánev", "Zkrať předklon a sniž zátěž."],
      ["Pomáháš si zadní nohou", "Přenes větší část váhy na přední chodidlo."],
    ],
    safety:
      "Zvol lehké činky a rozsah, v němž bezpečně stojíš na předním chodidle.",
    sources: [rdl],
  },
  "floor-glute-bridge": {
    name: "Hýžďový most na zemi",
    equipment: "Podložka",
    muscles: "Velký hýžďový sval a hamstringy",
    load: "bodyweight",
    setup:
      "Lehni na záda, pokrč kolena, opři chodidla o zem a polož paže vedle těla.",
    phases: [
      ["Pánev dole", "Zpevni břicho a rovnoměrně zatěž obě chodidla."],
      [
        "Zvednutí",
        "Zatlač do chodidel a zvedni pánev, dokud trup a stehna tvoří přímku.",
      ],
      ["Spuštění", "Kontrolovaně polož pánev a obnov oporu chodidel."],
    ],
    breathing: "Vydechni při zvednutí, nadechni se při spuštění.",
    check: "Chodidla drží oporu a pohyb končí bez prohnutí beder.",
    errors: [
      ["Zvedáš boky záklonem beder", "Zpevni břicho a zastav dřív."],
      ["Kolena padají dovnitř", "Veď je ve směru chodidel."],
    ],
    safety: "Zátěž zvyšuj až po stabilním provedení s vlastní vahou.",
    sources: [nasm("floor-bridge")],
  },
  "bench-hip-thrust": {
    name: "Hip thrust s osou a oporou o lavici",
    equipment: "Pevná zajištěná lavice, osa, vycpávka a podle zátěže kotouče",
    muscles: "Velký hýžďový sval a hamstringy",
    load: "total",
    setup:
      "Opři horní záda o zajištěnou lavici, chodidla polož rovně a vypolstrovanou osu drž v ohybu kyčlí.",
    phases: [
      [
        "Spodní poloha",
        "Boky drž pod úrovní lavice a hlavu v prodloužení trupu.",
      ],
      [
        "Zdvih boků",
        "Zatlač chodidly do podlahy a zvedni pánev bez prohnutí beder.",
      ],
      ["Návrat", "Po krátkém zpevnění spusť pánev kontrolovaně dolů."],
    ],
    breathing: "Nádech dole, výdech při zvednutí.",
    check: "Nahoře jsou holeně přibližně svislé a žebra nad pánví.",
    errors: [
      ["Lavice se posouvá", "Použij stabilní lavici zajištěnou vůči posunu."],
      [
        "Pohyb dokončuješ záklonem",
        "Zastav v prodloužení kyčlí a udrž žebra dole.",
      ],
    ],
    safety: "Před přidáním osy nacvič bezpečný nástup a použití vycpávky.",
    sources: [
      [
        "Catalyst Athletics · Most o lavici",
        "https://www.catalystathletics.com/exercise/727/Bench-Supported-Glute-Bridge/",
      ],
    ],
  },
  "cable-pull-through": {
    name: "Protahování lana mezi nohama na spodní kladce",
    equipment: "Spodní kladka a dvojité lano",
    muscles: "Hýžďové svaly, hamstringy a svaly trupu",
    load: "total",
    setup:
      "Postav se zády ke spodní kladce. Oběma rukama uchop lano, které vede mezi nohama, a udělej krok od kladky.",
    phases: [
      [
        "Vzpřímení",
        "Drž chodidla pevně, lano volně v natažených pažích a břicho zpevněné.",
      ],
      [
        "Předklon",
        "Posuň pánev dozadu, kolena jen lehce pokrč a nech lano projít dozadu mezi stehny.",
      ],
      ["Návrat boků", "Silou hýždí se vzpřim. Paže pouze drží lano."],
    ],
    breathing: "Nadechni se před předklonem, vydechni při vzpřímení.",
    check: "Lano vede rovně mezi nohama a trup se nahoře nezaklání.",
    errors: [
      ["Taháš rukama", "Nech lokty dlouhé a práci veď kyčlemi."],
      ["Kladka tě táhne dozadu", "Uber váhu a uprav vzdálenost."],
    ],
    safety: "Před zahájením zkontroluj karabinu a volnou dráhu lana.",
    sources: [rdl],
  },
  "db-floor-press": {
    name: "Tlaky jednoruček vleže na zemi s neutrálním úchopem",
    equipment: "Dvě jednoručky a podložka",
    muscles: "Prsní svaly, triceps a přední část deltového svalu",
    load: "per-hand",
    setup:
      "Lehni na záda, pokrč kolena a drž jednoručky nad hrudníkem s dlaněmi proti sobě.",
    phases: [
      ["Stabilní opora", "Chodidla, pánev a horní záda drž na zemi."],
      [
        "Spuštění",
        "Veď lokty šikmo vedle trupu a jemně přibliž nadloktí k podlaze.",
      ],
      [
        "Tlak",
        "Tlač vzhůru s předloktím pod činkami a bez odrazu paží od země.",
      ],
    ],
    breathing: "Nadechni se při spouštění, vydechni při tlaku.",
    check: "Nadloktí dosedají lehce a obě činky se pohybují souměrně.",
    errors: [
      ["Narážíš lokty do země", "Zpomal a odlož váhu měkce."],
      ["Vykláníš zápěstí", "Zarovnej činku s předloktím."],
    ],
    safety:
      "Použij činky, se kterými bezpečně zaujmeš polohu a vrátíš je na zem.",
    sources: [
      [
        "ACE · Tlakové cviky na hrudník",
        "https://www.acefitness.org/resources/pros/expert-articles/8972/be-a-chest-day-champion-an-evidence-based-approach-to-training-the-chest/",
      ],
    ],
  },
  "incline-push-up": {
    name: "Klik s rukama na zajištěné lavici",
    equipment: "Pevná lavice zajištěná proti posunu",
    muscles: "Prsní svaly, triceps a přední část deltového svalu",
    load: "bodyweight",
    setup:
      "Opři dlaně o lavici zhruba na šířku ramen, odkroč a zpevni přímku od hlavy po paty.",
    phases: [
      [
        "Vysoký vzpor",
        "Drž boky v prodloužení hrudníku a chodidla na špičkách.",
      ],
      ["Klesání", "Pokrč lokty šikmo dozadu a přibliž hrudník k opěře."],
      ["Tlak od opěry", "Plynule se vytlač vzhůru, trup zůstává zpevněný."],
    ],
    breathing: "Nádech dolů, výdech vzhůru.",
    check: "Ramena a boky klesají i stoupají společně.",
    errors: [
      ["Boky se propadají", "Použij vyšší oporu nebo menší rozsah."],
      ["Lokty trčí do stran", "Veď je šikmo dozadu a zpomal."],
    ],
    safety: "Zkontroluj stabilitu lavice před opřením.",
    sources: [nasm("incline-push-up")],
  },
  "landmine-press-half-kneel": {
    name: "Jednoruční tlak s landmine v polokleku",
    equipment: "Pevný landmine adaptér, osa a podložka",
    muscles: "Přední část deltového svalu, triceps a pilovitý sval",
    load: "landmine-plates",
    side: true,
    setup:
      "Klekni na koleno na straně tlačící ruky, druhou nohu dej vpřed. Volný konec osy drž před ramenem.",
    phases: [
      ["Poloklek", "Srovnej žebra nad pánev a stabilizuj opěrné chodidlo."],
      [
        "Tlak šikmo vzhůru",
        "Tlač konec osy v oblouku dopředu a vzhůru bez otáčení trupu.",
      ],
      ["Návrat k rameni", "Kontrolovaně vrať osu stejnou drahou."],
    ],
    breathing: "Vydechni při tlaku a nadechni se při spouštění.",
    check: "Pánev i hrudník míří stejným směrem.",
    errors: [
      ["Rotuješ za osou", "Sniž zátěž a drž pánev rovně."],
      ["Vysouváš žebra vzhůru", "Zkrať dosah a zpevni břicho."],
    ],
    safety:
      "Nejdřív zkus prázdnou osu v rozsahu bez bolesti a ověř upevnění adaptéru.",
    sources: [
      [
        "Prehab Guys · Tlak v polokleku",
        "https://theprehabguys.com/vimeo-video/half-kneeling-single-arm-shoulder-press-landmine/",
      ],
    ],
  },
  "db-row-chest-supported": {
    name: "Přítah jednoruček s oporou hrudníku",
    equipment: "Šikmá lavice a dvě jednoručky",
    muscles: "Široký sval zádový, mezilopatkové svaly a ohybače lokte",
    load: "per-hand",
    setup:
      "Opři hrudník o šikmou lavici a chodidla o podlahu. Jednoručky nech viset pod rameny.",
    phases: [
      ["Natažené paže", "Hlavu drž v prodloužení trupu a zátěž pod rameny."],
      ["Přítah", "Veď oba lokty dozadu a činky k dolním žebrům."],
      ["Spuštění", "Plynule narovnej paže bez odlepování hrudníku od lavice."],
    ],
    breathing: "Výdech při přítahu, nádech při spuštění.",
    check: "Hrudník drží oporu a obě činky se pohybují souměrně.",
    errors: [
      ["Zvedáš hrudník", "Uber zátěž a zachovej oporu."],
      ["Ramena stoupají k uším", "Zkrať rozsah a táhni lokty dozadu."],
    ],
    safety: "Před přítahy zkontroluj stabilitu a zámek lavice.",
    sources: [
      [
        "NSCA · Technika přítahu jednoručky s oporou",
        "https://www.nsca.com/education/videos/exercise-technique-bent-over-rowsingle-arm/",
      ],
    ],
  },
  "cable-row-standing": {
    name: "Jednoruční přítah spodní kladky ve stoje",
    equipment: "Spodní kladka a jednoruční madlo",
    muscles: "Široký sval zádový, mezilopatkové svaly, ohybače lokte a trup",
    load: "total",
    side: true,
    setup:
      "Stůj čelem ke kladce v mírném výpadu. Madlo drž jednou rukou a srovnej hrudník a pánev.",
    phases: [
      ["Dlouhá paže", "Udrž napnuté lano s loktem před trupem."],
      ["Přítah k boku", "Přitáhni madlo k dolním žebrům a veď loket dozadu."],
      ["Návrat", "Nech paži pomalu narovnat a drž stejnou polohu trupu."],
    ],
    breathing: "Výdech při tahu, nádech při návratu.",
    check: "Trup se neotáčí a chodidla zůstávají zatížená.",
    errors: [
      ["Rotuješ za madlem", "Uber zátěž nebo zvětši oporu chodidel."],
      ["Krčíš rameno", "Zkrať rozsah a stáhni loket k boku."],
    ],
    safety: "Použij zátěž, která tě z postoje nevytáhne.",
    sources: [
      [
        "NSCA · Varianty tahů a přítahů",
        "https://www.nsca.com/contentassets/1cf6f81b246549cfa07473dbd8516ff1/ptq-9.4.3-resistance-training-progressions-for-the-older-adult-pulls-and-rows.pdf",
      ],
    ],
  },
  "straight-arm-pulldown": {
    name: "Stahování lana nataženými pažemi",
    equipment: "Horní kladka a dvojité lano",
    muscles: "Široký sval zádový a velký oblý sval",
    load: "total",
    setup:
      "Stůj čelem ke kladce s mírným předklonem. Uchop oba konce lana a lokty nech lehce ohnuté.",
    phases: [
      ["Paže před tělem", "Nastav napětí a výchozí výšku v pohodlném rozsahu."],
      ["Oblouk ke stehnům", "Stáhni lano směrem dolů bez změny úhlu loktů."],
      [
        "Návrat vzhůru",
        "Vracej paže pomalu, drž hrudník i pánev ve stejné poloze.",
      ],
    ],
    breathing: "Vydechni při stahování, nadechni se při návratu.",
    check: "Paže opisují oblouk a trup se nehýbe.",
    errors: [
      ["Přitahuješ lokty k žebrům", "Ponech lehké ohnutí loktů a uber zátěž."],
      ["Pomáháš si záklonem", "Udrž žebra nad pánví."],
    ],
    safety: "Zvol dosah bez nepříjemné polohy v rameni.",
    sources: [
      [
        "Catalyst Athletics · Straight-arm pulldown",
        "https://catalystathletics.com/exercise/907/Straight-Arm-Pulldown/",
      ],
    ],
  },
  "pull-up-neutral": {
    name: "Shyb neutrálním úchopem",
    equipment: "Pevná hrazda s rovnoběžnými madly",
    muscles: "Široký sval zádový, mezilopatkové svaly a biceps",
    load: "bodyweight",
    setup:
      "Z pevného stupínku uchop rovnoběžná madla s dlaněmi proti sobě. Odlehči chodidla a ustal vis.",
    phases: [
      [
        "Kontrolovaný vis",
        "Udrž ramena stabilní a paže dlouhé v pohodlném rozsahu.",
      ],
      ["Přítah", "Veď lokty dolů k bokům a táhni hrudník vzhůru."],
      [
        "Spuštění",
        "Pomalu narovnej paže bez kopání nohama nebo záklonu hlavy.",
      ],
    ],
    breathing: "Výdech při tahu, nádech při spuštění.",
    check: "Úchop se nemění a tělo necestuje švihem.",
    errors: [
      ["Kopeš nohama", "Zastav houpání nebo zvol asistenci."],
      ["Bradu zvedáš záklonem", "Drž hlavu v prodloužení páteře."],
    ],
    safety: "Ověř upevnění madel a při nejistém úchopu sestup na stupínek.",
    sources: [
      [
        "Canadian Sport Institute Ontario · Neutrální shyb",
        "https://csiontario.ca/resource/sc-with-csio-neutral-grip-pull-ups/",
      ],
    ],
  },
  "db-concentration-curl": {
    name: "Koncentrovaný bicepsový zdvih vsedě",
    equipment: "Jednoručka a lavice",
    muscles: "Dvojhlavý sval pažní a hluboký sval pažní",
    load: "per-hand",
    side: true,
    setup:
      "Sedni na okraj lavice s chodidly na zemi. Opři nadloktí o vnitřní stranu stehna těsně nad kolenem.",
    phases: [
      [
        "Paže volně dolů",
        "Činku drž dlaní vzhůru se zápěstím v prodloužení předloktí.",
      ],
      ["Zdvih", "Pokrč loket a veď činku k rameni, kontakt se stehnem drž."],
      ["Spuštění", "Pomalu spusť činku a plynule narovnej loket."],
    ],
    breathing: "Při zdvihu vydechni, při spuštění se nadechni.",
    check: "Nadloktí zůstává na stehně a rameno nezvedáš.",
    errors: [
      ["Opíráš loket o čéšku", "Opři nadloktí o měkkou část vnitřního stehna."],
      ["Trháš činkou", "Uber zátěž a zpomal návrat."],
    ],
    safety: "Zvedej jen tak těžkou činku, se kterou udržíš i stabilní zápěstí.",
    sources: [cable, curl],
  },
  "db-standing-curl": {
    name: "Bicepsový zdvih ve stoje s dlaněmi vzhůru",
    equipment: "Dvě jednoručky",
    muscles: "Dvojhlavý sval pažní a hluboký sval pažní",
    load: "per-hand",
    setup:
      "Stůj s chodidly na šířku boků. Drž činky podél těla dlaněmi vpřed a nadloktí u boků.",
    phases: [
      ["Dole", "Zpevni trup a začni s téměř nataženými pažemi."],
      ["Zdvih", "Pokrč lokty, zápěstí nech rovně a dlaně vzhůru."],
      ["Spuštění", "Spouštěj obě činky kontrolovaně bez záklonu."],
    ],
    breathing: "Výdech při zdvihu, nádech dolů.",
    check: "Lokty a ramena drží polohu, pohyb řídí předloktí.",
    errors: [
      ["Rozhoupáváš trup", "Uber váhu a opři chodidla celou plochou."],
      ["Přetáčíš zápěstí", "Drž zápěstí v linii předloktí."],
    ],
    safety: "Přizpůsob rozsah úchopu a loktům.",
    sources: [curl],
  },
  "db-hammer-curl": {
    name: "Kladivový zdvih s jednoručkami",
    equipment: "Dvě jednoručky",
    muscles: "Hluboký sval pažní, vřetenní sval a biceps",
    load: "per-hand",
    setup: "Drž jednoručky podél těla, palce dopředu a dlaně proti sobě.",
    phases: [
      ["Neutrální úchop", "Udrž lokty u boků a zápěstí rovná."],
      ["Zdvih palci vzhůru", "Pokrč lokty bez otáčení činek."],
      ["Spuštění", "Vrať činky stejnou drahou a zachovej úchop."],
    ],
    breathing: "Vydechni cestou vzhůru, nadechni se dolů.",
    check: "Palce vedou pohyb a nadloktí zůstává u boků.",
    errors: [
      ["Přetáčíš dlaně", "Ponech neutrální úchop."],
      ["Pomáháš si rameny", "Zkrať zdvih a uber váhu."],
    ],
    safety: "Při nejisté kontrole sniž váhu nebo pracuj střídavě.",
    sources: [curl, cable],
  },
  "cable-rope-curl": {
    name: "Bicepsový zdvih s lanem na spodní kladce",
    equipment: "Spodní kladka a dvojité lano",
    muscles: "Biceps, hluboký sval pažní a vřetenní sval",
    load: "total",
    setup:
      "Stůj čelem ke spodní kladce, uchop oba konce lana s dlaněmi proti sobě a odsuň se do lehkého napětí.",
    phases: [
      ["Stabilní stoj", "Lokty drž u těla, chodidla pevně na zemi."],
      ["Zdvih", "Pokrč lokty a přitáhni konce lana vzhůru."],
      ["Návrat", "Vracej lano pomalu dolů bez ztráty postoje."],
    ],
    breathing: "Výdech při zdvihu, nádech dolů.",
    check: "Trup zůstává vzpřímený a lokty neposouváš dopředu.",
    errors: [
      ["Zakláníš se", "Odlehči kladku a udrž žebra nad pánví."],
      ["Povolíš lano naráz", "Zpomal návrat."],
    ],
    safety: "Před přítahy ověř zajištění karabiny a stoj.",
    sources: [cable],
  },
  "rope-overhead-extension": {
    name: "Extenze tricepsu s lanem nad hlavou",
    equipment: "Horní kladka a dvojité lano",
    muscles: "Trojhlavý sval pažní",
    load: "total",
    setup:
      "Postav se zády ke kladce do mírného výpadu. Konce lana drž nad hlavou, paže směřují šikmo vpřed.",
    phases: [
      ["Pokrčené lokty", "Udrž žebra nad pánví a zvol pohodlnou polohu ramen."],
      [
        "Natažení",
        "Plynule natahuj lokty šikmo vpřed bez změny polohy nadloktí.",
      ],
      [
        "Návrat",
        "Pomalu pokrč lokty a vrať ruce za hlavu v kontrolovaném rozsahu.",
      ],
    ],
    breathing: "Výdech při natažení, nádech při návratu.",
    check: "Pohon vzniká v loktech a trup se neprohýbá.",
    errors: [
      ["Lokty prudce uhýbají", "Uber zátěž a zkrať rozsah."],
      ["Prohýbáš bedra", "Nastav delší výpad a zpevni trup."],
    ],
    safety: "Zvol malou zátěž a pohyb v bezbolestném rozsahu ramene.",
    sources: [cable],
  },
  "cable-single-pushdown": {
    name: "Jednoruční stlačování horní kladky",
    equipment: "Horní kladka a jednoruční madlo",
    muscles: "Trojhlavý sval pažní",
    load: "total",
    side: true,
    setup: "Stůj čelem ke kladce, uchop madlo jednou rukou a drž loket u boku.",
    phases: [
      ["Pokrčený loket", "Zpevni trup a nech předloktí mířit vpřed."],
      ["Stlačení", "Natáhni loket a veď madlo ke stehnu."],
      ["Návrat", "Plynule ohni loket bez posunu ramene nebo otočení těla."],
    ],
    breathing: "Vydechni dolů a nadechni se nahoru.",
    check: "Nadloktí zůstává u žeber a zápěstí v ose.",
    errors: [
      ["Otáčíš celý trup", "Zmenši zátěž a srovnej pánev."],
      ["Loket cestuje", "Drž nadloktí blíž k boku."],
    ],
    safety: "Zkontroluj madlo a zvol postupný návrat závaží.",
    sources: [cable],
  },
  "glute-roller-rollout": {
    name: "Výsun z kleku na glute ham rolleru",
    equipment:
      "Čtyřkolový roller výrobcem určený pro oporu rukou, podložka pod kolena",
    muscles: "Přímý a šikmé břišní svaly, svaly stabilizující ramena",
    load: "bodyweight",
    setup:
      "Klekni na podložku. Uchop obě protiskluzová madla podle návodu rolleru a postav je pod ramena.",
    phases: [
      [
        "Stabilní klek",
        "Zpevni břicho, drž žebra nad pánví a opři obě ruce stejně.",
      ],
      [
        "Krátký výsun",
        "Odtlač roller vpřed. Boky pohyb následují jen do rozsahu, v němž se bedra neprohýbají.",
      ],
      ["Přitažení", "Vrať roller pod ramena plynule a bez odrazu."],
    ],
    breathing: "Před výsunem se nadechni a zpevni, při návratu vydechni.",
    check: "Roller jede rovně bez skluzu rukou a trup drží stejný tvar.",
    errors: [
      ["Propadnou bedra", "Zkrať výsun a začínej z pevného kleku."],
      [
        "Ruce se opírají o pohyblivou kolejnici",
        "Použij jen madla určená výrobcem pro oporu.",
      ],
    ],
    safety:
      "Zařaď jen u konkrétního modelu schváleného pro oporu rukou. Ověř volný prostor v kleci a bezbolestný rozsah.",
    sources: [
      rollout,
      [
        "Power Lift · Roller určený i pro břicho",
        "https://www.powerliftusa.com/store/equipment/glute-ham-ab-roller",
      ],
    ],
  },
  "band-pallof": {
    name: "Pallof press s gumou",
    equipment: "Lehká guma a pevný úchyt zhruba ve výši hrudníku",
    muscles: "Šikmé a hluboké břišní svaly",
    load: "unmeasured",
    side: true,
    setup:
      "Stůj bokem k úchytu gumy. Drž její konec oběma rukama u hrudníku a udělej krok do lehkého napětí.",
    phases: [
      ["Opora", "Zatěž obě chodidla a srovnej hrudník nad pánev."],
      [
        "Tlak dopředu",
        "Tlač ruce rovně před sebe, zatímco guma táhne ze strany.",
      ],
      ["Návrat k hrudníku", "Vrať ruce zpět bez stočení ramen nebo boků."],
    ],
    breathing: "Výdech při natažení paží, nádech při návratu.",
    check: "Guma táhne ze strany a hrudník zůstává čelem vpřed.",
    errors: [
      ["Otáčíš se za gumou", "Přibliž se k úchytu nebo zvol lehčí odpor."],
      ["Zvedáš ramena", "Uvolni trapézy a zkrať dosah."],
    ],
    safety: "Před zatížením ověř pevnost úchytu a stav gumy.",
    sources: [
      [
        "NASM · Trénink trupu a odpor proti rotaci",
        "https://www.nasm.org/resource-center/blog/training/core-training-programming",
      ],
    ],
  },
  "reverse-crunch": {
    name: "Obrácené zkracovačky",
    equipment: "Podložka",
    muscles: "Přímý břišní sval a šikmé břišní svaly",
    load: "bodyweight",
    setup:
      "Lehni na záda, paže polož vedle těla a zvedni pokrčená kolena nad kyčle.",
    phases: [
      ["Pánev na podložce", "Zpevni břicho a zastav případné houpání nohou."],
      [
        "Podsazení",
        "Pomalu stoč pánev k žebrům a odlep kostrč jen o malý kousek.",
      ],
      ["Spuštění", "Pánev pokládej plynule, úhel v kolenou se výrazně nemění."],
    ],
    breathing: "Vydechni při podsazení a nadechni se při návratu.",
    check: "Nejdřív se pohne pánev a hlava s rameny mají oporu.",
    errors: [
      ["Šviháš nohama", "Zkrať pohyb a zastav v každém opakování."],
      ["Zvedáš se příliš vysoko", "Zůstaň jen u malého odlepení pánve."],
    ],
    safety: "Zvol rozsah, ve kterém pohodlně udržíš polohu beder.",
    sources: [
      [
        "ACE · Obrácené zkracovačky",
        "https://www.acefitness.org/resources/everyone/exercise-library/76/reverse-crunch/",
      ],
    ],
  },
  "forearm-side-plank": {
    name: "Boční prkno na předloktí",
    equipment: "Podložka",
    muscles: "Šikmé břišní svaly, hýžďové svaly a stabilizátory ramene",
    load: "bodyweight",
    side: true,
    repetitionUnit: "seconds",
    setup:
      "Lehni na bok, nastav opěrný loket pod rameno a natáhni nohy. Pro lehčí variantu pokrč kolena.",
    phases: [
      ["Opora", "Zatlač předloktím do podlahy a srovnej boky nad sebe."],
      ["Výdrž", "Zvedni pánev do přímky s trupem, dýchej a odolávej rotaci."],
      ["Položení", "Spusť bok kontrolovaně a vystřídej strany."],
    ],
    breathing: "Dýchej plynule po celou výdrž.",
    check: "Bok se nepropadá a podpírající rameno drží stabilní polohu.",
    errors: [
      ["Loket je daleko od ramene", "Přesuň ho přímo pod něj."],
      ["Otáčíš hrudník k zemi", "Zkrať výdrž nebo použij oporu kolen."],
    ],
    safety: "Při bolesti v opěrném rameni zvol jiný cvik na trup.",
    sources: [nasm("side-plank")],
  },
  "bird-dog": {
    name: "Bird dog",
    equipment: "Podložka",
    muscles: "Svaly trupu, hýžďové svaly a stabilizátory páteře",
    load: "bodyweight",
    side: true,
    setup: "Klekni na čtyři s dlaněmi pod rameny a koleny pod kyčlemi.",
    phases: [
      [
        "Čtyři opory",
        "Drž neutrální záda, hlavu v prodloužení trupu a klidné boky.",
      ],
      [
        "Dosah",
        "Natáhni jednu paži vpřed a opačnou nohu vzad bez otáčení pánve.",
      ],
      ["Návrat", "Vrať je pod tělo a vystřídej strany."],
    ],
    breathing: "Vydechni při dosahu, nadechni se při návratu.",
    check: "Hrnek položený na kříži by zůstal přibližně vodorovně.",
    errors: [
      ["Zvedáš nohu prohnutím beder", "Místo výšky se snaž o dlouhý dosah."],
      [
        "Přenášíš trup do strany",
        "Zkrať dosah nebo pohybuj jen jednou končetinou.",
      ],
    ],
    safety: "Při citlivé opoře o dlaň nebo rameno zvol cvik bez opory rukou.",
    sources: [nasm("bird-dog")],
  },
  "suitcase-carry": {
    name: "Chůze s jednostrannou zátěží",
    equipment: "Jedna jednoručka nebo kettlebell a rovná volná dráha",
    muscles: "Šikmé břišní svaly, úchop a stabilizátory kyčle",
    load: "total",
    side: true,
    repetitionUnit: "steps",
    setup:
      "Uchop závaží do jedné ruky, postav se vzpřímeně a nech paži přirozeně u těla.",
    phases: [
      ["Vzpřímení", "Srovnej ramena nad boky a dívej se vpřed."],
      ["Chůze", "Kráčej plynule bez vychylování trupu nebo houpání závaží."],
      [
        "Zastavení",
        "Zastav ve stabilním postoji, odlož zátěž kontrolovaně a vystřídej strany.",
      ],
    ],
    breathing: "Při chůzi dýchej plynule.",
    check: "Ramena i pánev zůstávají přibližně vodorovně.",
    errors: [
      ["Nakláníš se za závažím", "Uber hmotnost nebo zkrať trasu."],
      ["Činka se houpe", "Zpomal a nech paži klidnou."],
    ],
    safety: "Udrž volný průchod a při odložení použij kyčle a kolena.",
    sources: [
      [
        "NSCA · Programování chůze se zátěží",
        "https://www.nsca.com/contentassets/e67109d9615d42a788069d43aa1787f9/tsac-report-67.5-load-carriage-programming-for-special-operations-forces.pdf",
      ],
    ],
  },
};

export const expandedExercises: Record<string, ExerciseRecord> =
  Object.fromEntries(
    Object.entries(cards).map(([id, card]) => {
      const {
        name,
        equipment,
        muscles,
        load,
        side,
        repetitionUnit,
        sources,
        ...technique
      } = card;
      const source = ([label, url]: readonly [string, string]) => ({
        label,
        url,
      });
      return [
        id,
        {
          name,
          equipment,
          muscles,
          defaultLoad: load,
          perSide: side,
          repetitionUnit,
          alternatives: [],
          phaseIllustrations: newIllustrations[id],
          technique: {
            ...technique,
            sources: [source(sources[0]), ...sources.slice(1).map(source)],
          },
        },
      ];
    }),
  );
