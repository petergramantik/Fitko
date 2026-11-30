import type { ExerciseRecord } from "./exercises.ts";
import type { Technique } from "./exerciseTechniques.ts";
import { timedExerciseIllustrations } from "./timedExerciseIllustrations.ts";

type Card = Omit<Technique, "sources"> & {
  name: string;
  equipment: string;
  muscles: string;
  source: [string, string];
  weighted?: boolean;
  perSide?: boolean;
  aliases?: string[];
  alternatives?: string[];
};
const cards: Record<string, Card> = {
  "wall-ankle-mobility": {
    name: "Kotníky u stěny",
    equipment: "Stěna, pevná podlaha",
    muscles: "Lýtko a pohyblivost hlezenního kloubu",
    perSide: true,
    setup:
      "Postav jedno chodidlo několik centimetrů od stěny. Druhá noha je vzadu a ruce se stěny lehce dotýkají.",
    phases: [
      ["Opora chodidla", "Nech patu i přední část chodidla na podlaze."],
      [
        "Koleno ke stěně",
        "Plynule veď koleno přes druhý až třetí prst ke stěně.",
      ],
      [
        "Zpět do opory",
        "Uvolni tlak a vrať koleno dozadu. Po úseku vystřídej strany.",
      ],
    ],
    breathing: "Dýchej klidně po celou dobu.",
    check: "Pata zůstává v kontaktu a koleno sleduje směr prstů.",
    errors: [
      ["Pata jde nahoru", "Posuň chodidlo blíž ke stěně."],
      ["Koleno padá dovnitř", "Zkrať dráhu a srovnej koleno s chodidlem."],
    ],
    safety: "Zvol rozsah bez bolesti a bez tlaku vpředu v kotníku.",
    source: [
      "NHS OPAL · Knee to wall",
      "https://www.opalreturntowork.nhs.uk/exercises/knee-to-wall-stretch/",
    ],
  },
  "seated-hip-90-90": {
    name: "Rotace kyčlí vsedě 90/90",
    equipment: "Podložka",
    muscles: "Rotátory kyčlí a stabilizátory trupu",
    setup:
      "Sedni s pokrčenýma nohama, chodidla dej od sebe a opři ruce o zem za tělem.",
    phases: [
      [
        "První strana",
        "Polož kolena k jedné straně. V pohodlném rozsahu se přibliž k pravému úhlu v obou kolenou.",
      ],
      [
        "Průchod středem",
        "Vedle sebe zvedni kolena nad chodidla. Chodidla se smějí volně otáčet.",
      ],
      [
        "Druhá strana",
        "Plynule přesuň kolena na druhou stranu a opři se stejně jako na začátku.",
      ],
    ],
    breathing: "Vydechni při pokládání kolen, dýchej při přechodu.",
    check: "Pohyb vychází z kyčlí a přetočení netlačí do kolen.",
    errors: [
      ["Tlačíš koleno k podlaze", "Ponech ho v přirozené výšce."],
      ["Přetáčíš přes bolest", "Zkrať dráhu a více se opři rukama."],
    ],
    safety: "Cvik nemá vyvolávat ostrou bolest v tříslech ani v koleni.",
    source: [
      "Cleveland Clinic · Mobilita kyčlí 90/90",
      "https://health.clevelandclinic.org/90-90-stretch",
    ],
  },
  "half-kneeling-hip-flexor": {
    name: "Přední strana kyčle v polokleku",
    equipment: "Podložka pod koleno",
    muscles: "Ohybače kyčle zadní nohy a svaly trupu",
    perSide: true,
    setup:
      "Klekni na jedno koleno. Druhé chodidlo je celou plochou vpředu. Trup drž vzpřímený.",
    phases: [
      ["Poloklek", "Srovnej chodidlo, koleno a bok přední nohy."],
      [
        "Napětí vpředu v kyčli",
        "Lehce podsaď pánev, zatni hýždi zadní nohy a posuň pánev kousek vpřed.",
      ],
      ["Uvolnění", "Pomalu vrať pánev nad zadní koleno a vystřídej strany."],
    ],
    breathing: "Volně dýchej i v krajní poloze.",
    check: "Tah je vpředu v kyčli zadní nohy a bedra zůstávají klidná.",
    errors: [
      ["Prohýbáš bedra", "Stáhni žebra a zkrať posun dopředu."],
      ["Koleno tlačí do tvrdé podlahy", "Použij měkkou podložku."],
    ],
    safety: "Při bolestivém kleku zvol jinou variantu mobility.",
    source: [
      "Hospital for Special Surgery · Hip flexor stretch",
      "https://www.hss.edu/health-library/move-better/hip-flexor-stretch",
    ],
  },
  "open-book-rotation": {
    name: "Rotace hrudníku vleže na boku",
    aliases: ["Open book"],
    equipment: "Podložka, případně opora pod hlavu",
    muscles: "Hrudní páteř, šikmé břišní svaly a ramenní pletenec",
    perSide: true,
    setup:
      "Lehni na bok. Pokrč kolena a polož je na sebe. Obě paže polož před hrudníkem dlaněmi k sobě.",
    phases: [
      ["Paže před hrudníkem", "Opři spodní bok a kolena a uvolni krk."],
      [
        "Otevření hrudníku",
        "Horní paží pomalu opiš oblouk a otoč za ní hrudník. Kolena drž u sebe.",
      ],
      ["Zavření", "Vrať horní paži k dolní a pak vystřídej strany."],
    ],
    breathing: "Vydechni při otevření, nadechni se při návratu.",
    check: "Pánev zůstává na boku a rotace je v hrudníku.",
    errors: [
      ["Horní koleno se odlepuje", "Zkrať rotaci a podlož si kolena."],
      ["Tlačíš ruku na podlahu", "Zastav v pohodlném rozsahu."],
    ],
    safety: "Nepokračuj, pokud pohyb vyvolává bolest v rameni nebo vyzařování.",
    source: [
      "NHS · Rotace hrudní páteře",
      "https://dynamichealth.nhs.uk/help-and-advice/mid-back-pain/",
    ],
  },
  "forearm-wall-slide": {
    name: "Klouzání předloktí po stěně",
    equipment: "Stěna",
    muscles: "Pilovitý sval a stabilizátory lopatek",
    setup:
      "Stůj čelem ke stěně. Opři o ni předloktí rovnoběžně a srovnej žebra nad pánev.",
    phases: [
      [
        "Předloktí na stěně",
        "Dovol lopatkám volně klouzat a předloktími zatlač lehce do stěny.",
      ],
      [
        "Posun vzhůru",
        "Plynule klouzej předloktími vzhůru. Pohyb ukonči dřív, než se začnou prohýbat bedra.",
      ],
      ["Návrat dolů", "Předloktí vrať pomalu do výchozí výšky."],
    ],
    breathing: "Vydechni při posunu nahoru a nadechni se při návratu.",
    check: "Krk je uvolněný a předloktí mají jemný kontakt se stěnou.",
    errors: [
      ["Vysouváš žebra dopředu", "Zkrať zdvih a srovnej hrudník nad pánev."],
      ["Tlačíš silou", "Zmenši tlak předloktí a zpomal."],
    ],
    safety: "Pracuj v bezbolestném rozsahu, zejména při zvedání paží.",
    source: [
      "NHS · Ramenní cviky proti stěně",
      "https://www.southtees.nhs.uk/resources/shoulder-loading-against-a-wall/",
    ],
  },
  "bodyweight-hip-hinge": {
    name: "Pomalý předklon v kyčlích",
    equipment: "Pevná podlaha",
    muscles: "Hamstringy, hýždě, stabilizátory páteře",
    setup:
      "Stůj na šířku boků a lehce povol kolena. Ruce můžeš zkřížit na hrudi.",
    phases: [
      [
        "Vzpřímený postoj",
        "Opři celé chodidlo a drž hlavu v prodloužení páteře.",
      ],
      [
        "Boky dozadu",
        "Pošli pánev dozadu. Trup se naklání jako celek a kolena zůstanou mírně pokrčená.",
      ],
      ["Boky vpřed", "Zatlač chodidly do podlahy a vrať se do vzpřímení."],
    ],
    breathing: "Nadechni se před předklonem, vydechni při návratu.",
    check: "Pánev cestuje vzad a cítíš mírné napětí vzadu na stehnech.",
    errors: [
      ["Měníš předklon ve dřep", "Zpomal a posuň boky víc dozadu."],
      ["Kulatíš záda", "Ukonči předklon o něco dřív."],
    ],
    safety: "Nacvičuj bez zátěže a bez bolesti.",
    source: [
      "ACE · Nácvik předklonu v kyčlích",
      "https://www.acefitness.org/continuing-education/certified/january-2025/8788/the-ace-do-it-better-series-the-two-handed-kettlebell-swing/",
    ],
  },
  "kb-swing": {
    name: "Kettlebell swing",
    equipment: "Kettlebell, volný prostor",
    muscles: "Hýždě, hamstringy a svaly trupu",
    weighted: true,
    alternatives: ["bodyweight-hip-hinge"],
    setup:
      "Postav kettlebell trochu před sebe, chodidla dej zhruba na šířku ramen a uchop madlo oběma rukama.",
    phases: [
      [
        "Nápřah",
        "Švihni činkou vysoko mezi stehna. Pošli boky dozadu a kolena nech měkká.",
      ],
      [
        "Výbušné napřímení",
        "Napřim kyčle a nech činku vyplout zhruba k úrovni hrudníku. Stůj bez záklonu.",
      ],
      [
        "Návrat činky",
        "Nech činku klesat a pošli boky dozadu, až se nadloktí přiblíží k trupu.",
      ],
    ],
    breathing: "Krátce vydechni při napřímení a nadechni se při návratu.",
    check: "Pohyb řídí kyčle a madlo se pohybuje s dlouhými pažemi.",
    errors: [
      ["Zvedáš kettlebell rameny", "Uber zátěž a nacvič předklon v kyčlích."],
      [
        "Nahoře se zakláníš",
        "Stáhni žebra nad pánev a nech činku vystoupat jen setrvačností.",
      ],
    ],
    safety:
      "Začni s lehkou činkou a volným prostorem. Kettlebell po sérii kontrolovaně postav.",
    source: [
      "ACE · Dvouruční kettlebell swing",
      "https://www.acefitness.org/continuing-education/certified/january-2025/8788/the-ace-do-it-better-series-the-two-handed-kettlebell-swing/",
    ],
  },
  "jumping-jack": {
    name: "Jumping jacks",
    equipment: "Pevná podlaha, prostor nad hlavou",
    muscles: "Lýtka, svaly stehen, hýždě a ramena",
    setup: "Stůj s chodidly u sebe a s pažemi volně podél těla.",
    phases: [
      ["Připravený postoj", "Povol kolena a připrav se k malému výskoku."],
      [
        "Rozkročení",
        "Skoč chodidly do stran, paže veď obloukem vzhůru a měkce dopadni.",
      ],
      ["Spojení", "Malým výskokem vrať chodidla k sobě a spusť paže."],
    ],
    breathing: "Dýchej přirozeně v tempu pohybu.",
    check: "Dopady jsou tiché a kolena míří stejným směrem jako špičky.",
    errors: [
      ["Dopadáš tvrdě", "Zmenši skok nebo vykračuj bez skoku."],
      ["Ramena dráždí pohyb nad hlavou", "Zkrať oblouk paží nebo cvik vynech."],
    ],
    safety: "Použij neklouzavou plochu a ponech si prostor do stran.",
    source: [
      "NASM · Jumping jacks",
      "https://www.nasm.org/resource-center/exercise-library/jumping-jacks",
    ],
  },
  "floor-push-up": {
    name: "Klik na zemi",
    aliases: ["Kliky", "Push-up"],
    equipment: "Pevná podlaha",
    muscles: "Prsní svaly, triceps, přední část deltového svalu a trup",
    alternatives: ["incline-push-up"],
    setup:
      "Opři se o dlaně a špičky. Dlaně dej pod ramena nebo kousek šíř. Zpevni břicho.",
    phases: [
      ["Pevný vzpor", "Drž tělo v jedné linii od hlavy k patám."],
      [
        "Hrudník dolů",
        "Pokrč lokty šikmo dozadu a kontrolovaně spusť hrudník.",
      ],
      ["Tlak vzhůru", "Odtlač podlahu. Hrudník a boky stoupají současně."],
    ],
    breathing: "Nádech při klesání. Výdech při tlaku vzhůru.",
    check: "Boky a hlava drží polohu a pohyb je stejně plynulý dolů i vzhůru.",
    errors: [
      ["Propadají se boky", "Zkrať rozsah nebo použij vyvýšenou oporu."],
      ["Lokty jdou přímo do stran", "Veď je trochu dozadu a sniž náročnost."],
    ],
    safety: "Pokud použiješ lavici, ověř, že se neposouvá.",
    source: [
      "NASM · Push-up",
      "https://www.nasm.org/resource-center/exercise-library/push-up",
    ],
  },
  "kb-snatch": {
    name: "Kettlebell snatch",
    equipment: "Lehký kettlebell, volný prostor nad hlavou",
    muscles: "Hýždě, hamstringy, rameno a trup",
    weighted: true,
    perSide: true,
    alternatives: ["kb-swing"],
    setup:
      "Postav se zhruba na šířku ramen, uchop kettlebell jednou rukou a zaujmi stabilní postoj.",
    phases: [
      [
        "Nápřah mezi stehna",
        "Pošli boky dozadu a nech činku projít vysoko mezi stehny.",
      ],
      [
        "Přitažení blízko těla",
        "Výbušně napřim kyčle a veď činku blízko trupu. Loket se přirozeně pokrčí.",
      ],
      [
        "Stabilní poloha nad hlavou",
        "Provlékni ruku madlem a dokonči s činkou opřenou o zadní stranu předloktí. Pro návrat ji veď blízko těla.",
      ],
    ],
    breathing:
      "Krátce vydechni při napřímení. Nadechni se při kontrolovaném návratu.",
    check:
      "Kettlebell se nepřeklápí s nárazem a nahoře stojíš pevně bez záklonu.",
    errors: [
      [
        "Kettlebell letí daleko od těla",
        "Sniž zátěž a nacvič dráhu blíž k trupu.",
      ],
      [
        "Zvon naráží do předloktí",
        "Nacvič načasování provlečení ruky s lehkou činkou.",
      ],
    ],
    safety:
      "Pro rychlé intervaly použij snatch až po osvojení techniky v pomalejším tempu.",
    source: [
      "CrossFit · Kettlebell snatch",
      "https://www.crossfit.com/essentials/the-kettlebell-snatch",
    ],
  },
  "kb-squat-press": {
    name: "Dřep s tlakem kettlebellu",
    equipment: "Jeden kettlebell, volný prostor nad hlavou",
    muscles: "Stehna, hýždě, ramena, triceps a trup",
    weighted: true,
    perSide: true,
    alternatives: ["kb-goblet-squat"],
    setup:
      "Drž kettlebell v jedné ruce u ramene. Opři ho o předloktí, zápěstí drž rovně a chodidla pohodlně rozkroč.",
    phases: [
      ["Činka u ramene", "Zpevni břicho a rozlož tlak rovnoměrně na chodidla."],
      [
        "Dřep",
        "Pokrč kyčle a kolena. Drž kettlebell u ramene a kolena ve směru špiček.",
      ],
      [
        "Napřímení s tlakem",
        "Zatlač chodidly do země, plynule se zvedni a vytlač kettlebell vzhůru. Před dalším dřepem jej vrať k rameni.",
      ],
    ],
    breathing: "Nadechni se před dřepem a vydechni při tlaku vzhůru.",
    check:
      "Chodidla drží oporu a nahoře je paže nad ramenem bez prohnutí beder.",
    errors: [
      [
        "Dřep bezprostředně opakuješ s činkou nad hlavou",
        "Nejdřív vrať kettlebell k rameni.",
      ],
      ["Otáčíš nebo vykláníš trup", "Uber zátěž nebo odděl dřep a tlak."],
    ],
    safety:
      "Začni zátěží, kterou můžeš kontrolovaně vrátit k rameni i při únavě.",
    source: [
      "CrossFit · Přechod z dřepu do tlaku",
      "https://www.crossfit.com/essentials/the-thruster",
    ],
  },
  "bodyweight-reverse-lunge": {
    name: "Střídavé výpady vzad",
    equipment: "Pevná podlaha",
    muscles: "Přední strana stehen, hýždě a svaly trupu",
    perSide: true,
    alternatives: ["reverse-lunge"],
    setup:
      "Stůj na šířku boků. Můžeš mít ruce v bok nebo je použít k vyrovnání.",
    phases: [
      ["Stabilní stoj", "Zpevni trup a přenes váhu na stojnou nohu."],
      [
        "Krok dozadu",
        "Kroč druhou nohou vzad a pokrč obě kolena. Přední chodidlo zůstává celé na zemi.",
      ],
      [
        "Návrat a vystřídání",
        "Tlakem přes přední chodidlo se zvedni do stoje a vystřídej nohy.",
      ],
    ],
    breathing: "Nadechni se při klesání a vydechni při návratu.",
    check: "Přední koleno sleduje směr chodidla a pánev se neotáčí.",
    errors: [
      [
        "Kročíš přímo za přední chodidlo",
        "Rozšiř krok přibližně na šířku boků.",
      ],
      ["Přední pata se zvedá", "Zmenši hloubku a opři celé chodidlo."],
    ],
    safety: "Začni pomalu a případně použij zajištěnou oporu.",
    source: [
      "NSCA · Varianty výpadů",
      "https://www.nsca.com/education/articles/ptq/the-undervalued-lunge/",
    ],
  },
};

export const timedExerciseCards: Record<string, ExerciseRecord> =
  Object.fromEntries(
    Object.entries(cards).map(
      ([
        id,
        {
          name,
          equipment,
          muscles,
          source,
          weighted,
          perSide,
          aliases,
          alternatives,
          ...guide
        },
      ]) => [
        id,
        {
          name,
          equipment,
          muscles,
          perSide,
          aliases,
          defaultLoad: weighted ? "total" : "bodyweight",
          alternatives: alternatives ?? [],
          technique: {
            ...guide,
            sources: [{ label: source[0], url: source[1] }],
          },
          phaseIllustrations: timedExerciseIllustrations[id],
        },
      ],
    ),
  );
