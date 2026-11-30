export type PhaseIllustrations = {
  asset: string;
  status: "reviewed";
  width: number;
  height: number;
  note: string;
  frames: {
    alt: string;
    crop: [number, number, number, number];
  }[];
};

export const reviewedIllustrations = {
  "db-row": {
    asset: "db-row-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Anatomická ilustrace zachycuje polohy popsané v jednotlivých fázích.",
    frames: [
      {
        alt: "Paže s jednoručkou visí pod ramenem, druhá dlaň a koleno jsou na lavici.",
        crop: [0, 202, 395, 439],
      },
      {
        alt: "Loket je za trupem a činka u dolních žeber. Opory se nezměnily.",
        crop: [802, 202, 398, 439],
      },
      {
        alt: "Činka prochází stejnou drahou podél trupu při pomalém spuštění.",
        crop: [399, 202, 398, 439],
      },
    ],
  },
  "db-overhead-press": {
    asset: "db-overhead-press-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Anatomická ilustrace zachycuje polohy popsané v jednotlivých fázích.",
    frames: [
      {
        alt: "Hýždě a záda jsou opřené, obě jednoručky jsou u ramen.",
        crop: [0, 183, 395, 573],
      },
      {
        alt: "Obě paže jsou téměř natažené nad hlavou se dvěma oddělenými jednoručkami.",
        crop: [799, 54, 401, 702],
      },
      {
        alt: "Jednoručky sestupují souměrně k ramenům, chodidla zůstávají na zemi.",
        crop: [399, 150, 398, 606],
      },
    ],
  },
  "sliding-leg-curl": {
    asset: "sliding-leg-curl-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Anatomická ilustrace zachycuje polohy popsané v jednotlivých fázích.",
    frames: [
      {
        alt: "Pokrčená kolena, zvednutá pánev a paty blízko těla na kluzné opěře.",
        crop: [805, 327, 389, 198],
      },
      {
        alt: "Paty jsou od těla a kolena téměř natažená. Pánev zůstává nad podlahou.",
        crop: [0, 363, 395, 164],
      },
      {
        alt: "Paty kloužou zpět k tělu a kolena se pokrčují.",
        crop: [403, 353, 396, 174],
      },
    ],
  },
  "rdl-db": {
    asset: "rdl-db-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Anatomická ilustrace zachycuje polohy popsané v jednotlivých fázích.",
    frames: [
      {
        alt: "Pánev se posouvá dozadu, kolena jsou měkká a obě činky míří podél stehen.",
        crop: [401, 38, 373, 737],
      },
      {
        alt: "Předklon vychází z kyčlí, záda drží polohu a dvě činky jsou blízko holení.",
        crop: [797, 147, 401, 628],
      },
      {
        alt: "Vzpřímený stoj s oběma činkami u stehen a bez záklonu.",
        crop: [28, 0, 353, 775],
      },
    ],
  },
  deadlift: {
    asset: "deadlift-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Anatomická ilustrace zachycuje polohy popsané v jednotlivých fázích.",
    frames: [
      {
        alt: "Kotouče leží na podlaze, kyčle jsou výš než kolena a paže natažené.",
        crop: [3, 196, 387, 568],
      },
      {
        alt: "Osa projíždí kolem kolen. Boky a ramena stoupají společně.",
        crop: [403, 103, 385, 661],
      },
      {
        alt: "Vzpřímený stoj s osou u stehen před plynulým odložením.",
        crop: [808, 27, 386, 737],
      },
    ],
  },
  lunge: {
    asset: "lunge-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Anatomická ilustrace zachycuje polohy popsané v jednotlivých fázích.",
    frames: [
      {
        alt: "Přední noha je po vykročení na podlaze, činky visí u boků.",
        crop: [390, 54, 399, 680],
      },
      {
        alt: "Obě kolena se ohýbají. Přední pata zůstává na podlaze a zadní koleno nad ní.",
        crop: [805, 134, 393, 600],
      },
      {
        alt: "Po odrazu předním chodidlem jsou obě chodidla znovu pod tělem.",
        crop: [0, 24, 381, 710],
      },
    ],
  },
  lat: {
    asset: "lat-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Anatomická ilustrace zachycuje polohy popsané v jednotlivých fázích.",
    frames: [
      {
        alt: "Obě ruce drží široké madlo nad hlavou, stehna mají oporu.",
        crop: [0, 0, 388, 800],
      },
      {
        alt: "Dlouhé madlo je před horní částí hrudníku a lokty směřují dolů.",
        crop: [799, 0, 401, 800],
      },
      {
        alt: "Madlo stoupá před obličejem a paže se postupně natahují.",
        crop: [401, 0, 396, 800],
      },
    ],
  },
  row: {
    asset: "row-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Anatomická ilustrace zachycuje polohy popsané v jednotlivých fázích.",
    frames: [
      {
        alt: "Stabilní předklon a osa zavěšená z natažených paží.",
        crop: [3, 96, 387, 658],
      },
      {
        alt: "Osa se přiblížila k dolnímu trupu a lokty za něj. Úhel předklonu drží.",
        crop: [805, 96, 393, 658],
      },
      {
        alt: "Lokty se při spouštění postupně narovnávají a trup zůstává v předklonu.",
        crop: [403, 96, 391, 658],
      },
    ],
  },
  "band-external-rotation": {
    asset: "band-external-rotation-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Anatomická ilustrace zachycuje polohy popsané v jednotlivých fázích.",
    frames: [
      {
        alt: "Pracovní ruka je před břichem, loket u těla. Guma vede k úchytu na opačné straně.",
        crop: [58, 241, 313, 157],
      },
      {
        alt: "Předloktí se otáčí ven. Loket podpírá malý ručník a ramena zůstávají rovně.",
        crop: [812, 237, 386, 164],
      },
      {
        alt: "Ruka se vrací k břichu, guma zůstává napnutá a loket u boku.",
        crop: [452, 238, 319, 160],
      },
    ],
  },
  knees: {
    asset: "knees-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Anatomická ilustrace zachycuje polohy popsané v jednotlivých fázích.",
    frames: [
      {
        alt: "Obě ruce drží hrazdu, paže jsou natažené a nohy visí z klidu.",
        crop: [0, 6, 393, 791],
      },
      {
        alt: "Kolena jsou přitažená k trupu a pánev je mírně stočená.",
        crop: [807, 6, 390, 568],
      },
      {
        alt: "Kolena klesají kontrolovaně a úchop ani poloha paží se nemění.",
        crop: [403, 6, 391, 668],
      },
    ],
  },
  "seated-leg-curl": {
    asset: "seated-leg-curl-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Anatomická ilustrace zachycuje polohy popsané v jednotlivých fázích.",
    frames: [
      {
        alt: "Záda jsou opřená, stehna pod opěrou a válec za dolní částí lýtek.",
        crop: [0, 126, 401, 548],
      },
      {
        alt: "Kolena se ohnula a válec se s lýtky posunul dolů. Pánev zůstává na sedadle.",
        crop: [815, 126, 385, 548],
      },
      {
        alt: "Lýtka se s válcem vracejí vzhůru. Stehna zůstávají pod opěrou.",
        crop: [411, 126, 396, 548],
      },
    ],
  },
  "pull-up": {
    asset: "pull-up-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Anatomická ilustrace zachycuje polohy popsané v jednotlivých fázích.",
    frames: [
      {
        alt: "Nadhmat a natažené paže v klidném visu pod hrazdou.",
        crop: [0, 38, 396, 746],
      },
      {
        alt: "Lokty táhnou dolů a brada je nad hrazdou, nohy zůstávají v klidu.",
        crop: [805, 38, 395, 746],
      },
      {
        alt: "Lokty se postupně narovnávají a tělo se bez švihu vrací pod hrazdu.",
        crop: [399, 38, 402, 746],
      },
    ],
  },
  "trx-row": {
    asset: "trx-row-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Anatomická ilustrace zachycuje polohy popsané v jednotlivých fázích.",
    frames: [
      {
        alt: "Tělo je ve zpevněném náklonu, obě paže natažené a popruhy napnuté.",
        crop: [0, 68, 411, 645],
      },
      {
        alt: "Lokty míří za trup a madla jsou u žeber. Chodidla zůstávají na podlaze.",
        crop: [824, 68, 376, 645],
      },
      {
        alt: "Trup se vrací do šikmé polohy. Paže se pod kontrolou narovnávají.",
        crop: [412, 68, 411, 645],
      },
    ],
  },
  "dead-bug": {
    asset: "dead-bug-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Anatomická ilustrace zachycuje polohy popsané v jednotlivých fázích.",
    frames: [
      {
        alt: "Záda se opírají o podložku, ruce míří vzhůru, kyčle a kolena jsou ohnuté.",
        crop: [0, 257, 369, 278],
      },
      {
        alt: "Jedna noha se natahuje vpřed a opačná paže za hlavu, druhá dvojice drží polohu.",
        crop: [777, 264, 423, 277],
      },
      {
        alt: "Paže a noha se vracejí ke střední poloze, pánev se neotáčí.",
        crop: [379, 257, 398, 278],
      },
    ],
  },
  "db-flat-press": {
    asset: "db-flat-press-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Anatomická ilustrace zachycuje polohy popsané v jednotlivých fázích.",
    frames: [
      {
        alt: "Obě jednoručky jsou nad hrudníkem a hlava, záda a pánev se opírají o lavici.",
        crop: [0, 197, 396, 502],
      },
      {
        alt: "Činky jsou u stran hrudníku, předloktí přibližně svisle a chodidla na podlaze.",
        crop: [805, 331, 395, 370],
      },
      {
        alt: "Paže se po stejné dráze napínají a jednoručky směřují nad hrudník.",
        crop: [404, 270, 392, 431],
      },
    ],
  },
  triceps: {
    asset: "triceps-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Anatomická ilustrace zachycuje polohy popsané v jednotlivých fázích.",
    frames: [
      {
        alt: "Každá ruka drží jeden konec lana. Lokty se opírají o oblast žeber.",
        crop: [0, 0, 390, 781],
      },
      {
        alt: "Předloktí směřují dolů a oba konce lana jsou podél stehen.",
        crop: [807, 0, 393, 781],
      },
      {
        alt: "Předloktí se zvedají, nadloktí a trup drží polohu.",
        crop: [403, 0, 393, 781],
      },
    ],
  },
  "side-lying-external-rotation": {
    asset: "side-lying-external-rotation-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Anatomická ilustrace zachycuje polohy popsané v jednotlivých fázích.",
    frames: [
      {
        alt: "Leh na boku s pokrčenými koleny, loket opřený o ručník a činka před břichem.",
        crop: [0, 292, 396, 350],
      },
      {
        alt: "Předloktí se otočilo vzhůru, loket zůstává opřený a trup se neotáčí.",
        crop: [805, 292, 395, 350],
      },
      {
        alt: "Činka se vrací před břicho po stejné dráze bez posunu lokte.",
        crop: [399, 292, 402, 350],
      },
    ],
  },
  "split-squat": {
    asset: "split-squat-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Anatomická ilustrace zachycuje polohy popsané v jednotlivých fázích.",
    frames: [
      {
        alt: "Stabilní postoj s jednou nohou vpředu. Zadní pata je zvednutá a činky u boků.",
        crop: [0, 14, 388, 724],
      },
      {
        alt: "Obě kolena se ohýbají mezi stojnými body. Přední pata zůstává na zemi.",
        crop: [802, 144, 396, 593],
      },
      {
        alt: "Trup se zvedá tlakem do předního chodidla. Obě chodidla zůstávají na svých místech.",
        crop: [401, 71, 393, 666],
      },
    ],
  },
  "db-incline-press": {
    asset: "db-incline-press-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Anatomická ilustrace zachycuje polohy popsané v jednotlivých fázích.",
    frames: [
      {
        alt: "Na šikmé lavici jsou hlava, záda a pánev opřené. Jednoručky jsou nad rameny.",
        crop: [0, 188, 399, 514],
      },
      {
        alt: "Činky jsou níž po stranách horní části hrudníku a předloktí přibližně svisle.",
        crop: [799, 325, 401, 380],
      },
      {
        alt: "Jednoručky míří vzhůru, chodidla a pánev drží oporu.",
        crop: [404, 268, 392, 437],
      },
    ],
  },
  "band-internal-rotation": {
    asset: "band-internal-rotation-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Anatomická ilustrace zachycuje polohy popsané v jednotlivých fázích.",
    frames: [
      {
        alt: "Guma vede od úchytu k bližší ruce. Pracovní loket je u žeber.",
        crop: [0, 194, 360, 177],
      },
      {
        alt: "Ruka s napnutou gumou se přiblížila k opačné straně břicha. Ramena zůstávají rovně.",
        crop: [804, 191, 364, 180],
      },
      {
        alt: "Předloktí se vrací k úchytu. Loket zůstává u boku.",
        crop: [403, 188, 363, 180],
      },
    ],
  },
  "askling-glider": {
    asset: "askling-glider-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Anatomická ilustrace zachycuje polohy popsané v jednotlivých fázích.",
    frames: [
      {
        alt: "Přední chodidlo je na podlaze, zadní na kluzné podložce. Ruka drží oporu.",
        crop: [24, 66, 347, 631],
      },
      {
        alt: "Zadní chodidlo klouže vzad a váha je hlavně na patě přední nohy.",
        crop: [369, 85, 395, 616],
      },
      {
        alt: "Obě ruce pomáhají s návratem. Zadní chodidlo se přisouvá k přednímu.",
        crop: [794, 88, 395, 616],
      },
    ],
  },
} satisfies Record<string, PhaseIllustrations>;
