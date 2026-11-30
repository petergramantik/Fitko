import type { PhaseIllustrations } from "./exerciseIllustrations.ts";

export const newIllustrations: Record<string, PhaseIllustrations> = {
  "landmine-squat": {
    asset: "landmine-squat-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Ilustrace ukazují polohy z jednotlivých kroků.",
    frames: [
      {
        alt: "Obě ruce drží volný konec jedné osy před hrudníkem. Opačný konec je ve stojanu.",
        crop: [0, 61, 400, 672],
      },
      {
        alt: "Kolena a kyčle se ohýbají a osa zůstává před hrudníkem.",
        crop: [800, 266, 400, 468],
      },
      {
        alt: "Trup se vzpřimuje při stálé opoře chodidel.",
        crop: [400, 144, 400, 589],
      },
    ],
  },
  "calf-raise-single": {
    asset: "calf-raise-single-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Ilustrace ukazují polohy z jednotlivých kroků.",
    frames: [
      {
        alt: "Pracovní pata je na zemi a druhá noha je odlehčená. Ruka má pevnou oporu.",
        crop: [0, 13, 400, 768],
      },
      {
        alt: "Pata je zvednutá a váha zůstává na přední části pracovního chodidla.",
        crop: [800, 0, 400, 778],
      },
      {
        alt: "Pata se pomalu vrací k zemi.",
        crop: [400, 4, 400, 775],
      },
    ],
  },
  "suitcase-carry": {
    asset: "suitcase-carry-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Ilustrace ukazují polohy z jednotlivých kroků.",
    frames: [
      {
        alt: "Ve vzpřímeném postoji je závaží jen v jedné ruce.",
        crop: [0, 0, 400, 767],
      },
      {
        alt: "První krok se vzpřímeným trupem, zátěž visí u boku.",
        crop: [400, 0, 400, 768],
      },
      {
        alt: "Poslední krok před zastavením, ramena a boky zůstávají nad sebou.",
        crop: [800, 0, 400, 775],
      },
    ],
  },
  "reverse-crunch": {
    asset: "reverse-crunch-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Ilustrace ukazují polohy z jednotlivých kroků.",
    frames: [
      {
        alt: "Ramena i pánev jsou na podložce, kolena zvednutá nad kyčle.",
        crop: [0, 284, 400, 275],
      },
      {
        alt: "Pánev se lehce stočila k žebrům, ramena zůstávají na podložce.",
        crop: [800, 283, 400, 276],
      },
      {
        alt: "Pánev se vrací na podložku a kolena jsou stále pokrčená.",
        crop: [400, 287, 400, 272],
      },
    ],
  },
  "lateral-lunge": {
    asset: "lateral-lunge-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Ilustrace ukazují polohy z jednotlivých kroků.",
    frames: [
      {
        alt: "Jedno chodidlo vykročilo do strany a druhé zůstalo na původním místě.",
        crop: [302, 52, 430, 665],
      },
      {
        alt: "Váha se přesunula nad pokrčené koleno, druhá noha je dlouhá.",
        crop: [732, 143, 468, 574],
      },
      {
        alt: "Vzpřímený stoj po návratu do středu.",
        crop: [0, 36, 302, 681],
      },
    ],
  },
  "db-concentration-curl": {
    asset: "db-concentration-curl-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Ilustrace ukazují polohy z jednotlivých kroků.",
    frames: [
      {
        alt: "Paže je pod kolenem a nadloktí se opírá o vnitřní stranu stehna.",
        crop: [0, 105, 400, 595],
      },
      {
        alt: "Činka je u ramene a pracovní loket zůstává opřený.",
        crop: [800, 106, 400, 594],
      },
      {
        alt: "Předloktí se kontrolovaně spouští bez změny opěry.",
        crop: [400, 106, 400, 594],
      },
    ],
  },
  "kb-goblet-squat": {
    asset: "kb-goblet-squat-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Ilustrace ukazují polohy z jednotlivých kroků.",
    frames: [
      {
        alt: "Kettlebell je v obou rukou u hrudníku a chodidla drží podlahu.",
        crop: [0, 0, 400, 785],
      },
      {
        alt: "Boky klesly mezi chodidla, kolena směřují stejným směrem jako špičky.",
        crop: [800, 228, 400, 557],
      },
      {
        alt: "Trup se zvedá se stále opřenými patami.",
        crop: [400, 83, 400, 702],
      },
    ],
  },
  "glute-roller-rollout": {
    asset: "glute-roller-rollout-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Ilustrace ukazují polohy z jednotlivých kroků.",
    frames: [
      {
        alt: "Kolena jsou na podlaze a obě ruce drží madla vozíku pod rameny.",
        crop: [0, 229, 400, 340],
      },
      {
        alt: "Vozík se posunul vpřed. Trup drží tvar a kolena se neposouvají.",
        crop: [800, 291, 400, 279],
      },
      {
        alt: "Vozík se přibližuje zpět a pohyb kontrolují břišní svaly.",
        crop: [400, 255, 400, 315],
      },
    ],
  },
  "glute-roller-curl": {
    asset: "glute-roller-curl-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Ilustrace ukazují polohy z jednotlivých kroků.",
    frames: [
      {
        alt: "Kolena jsou pokrčená, paty na vozíku a pánev v mostu.",
        crop: [0, 315, 400, 230],
      },
      {
        alt: "Vozík je od těla, kolena téměř natažená a pánev nad podlahou.",
        crop: [800, 387, 400, 158],
      },
      {
        alt: "Paty přitahují vozík a kolena se pokrčují.",
        crop: [400, 342, 400, 202],
      },
    ],
  },
  "cable-single-pushdown": {
    asset: "cable-single-pushdown-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Ilustrace ukazují polohy z jednotlivých kroků.",
    frames: [
      {
        alt: "Jedna ruka drží madlo a loket je pokrčený u boku.",
        crop: [0, 0, 400, 800],
      },
      {
        alt: "Pracovní předloktí je téměř natažené, madlo u stehna.",
        crop: [800, 0, 400, 800],
      },
      {
        alt: "Loket se znovu ohýbá bez posunu horní paže.",
        crop: [400, 0, 400, 800],
      },
    ],
  },
  "cable-pull-through": {
    asset: "cable-pull-through-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Ilustrace ukazují polohy z jednotlivých kroků.",
    frames: [
      {
        alt: "Lano vede od nízké kladky za tělem mezi nohama do obou rukou.",
        crop: [0, 2, 400, 751],
      },
      {
        alt: "Pánev jde dozadu a lano prochází mezi stehny.",
        crop: [800, 2, 400, 751],
      },
      {
        alt: "Pánev se vrací pod trup a paže zůstávají dlouhé.",
        crop: [400, 2, 400, 751],
      },
    ],
  },
  "pull-up-neutral": {
    asset: "pull-up-neutral-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Ilustrace ukazují polohy z jednotlivých kroků.",
    frames: [
      {
        alt: "Paže jsou natažené a ruce drží rovnoběžná madla neutrálně.",
        crop: [0, 29, 400, 771],
      },
      {
        alt: "Lokty míří dolů a brada je u madel.",
        crop: [800, 1, 400, 799],
      },
      {
        alt: "Paže se plynule natahují bez rozkývání nohou.",
        crop: [400, 29, 400, 771],
      },
    ],
  },
  "kickstand-rdl": {
    asset: "kickstand-rdl-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Ilustrace ukazují polohy z jednotlivých kroků.",
    frames: [
      {
        alt: "Přední chodidlo je celé na zemi, zadní noha stojí na špičce a obě činky visí.",
        crop: [0, 0, 400, 790],
      },
      {
        alt: "Kyčle jsou vzadu a činky jsou blízko holeně přední nohy.",
        crop: [800, 135, 400, 655],
      },
      {
        alt: "Pánev se vrací pod trup s hlavní oporou na přední noze.",
        crop: [400, 37, 400, 753],
      },
    ],
  },
  "cable-rope-curl": {
    asset: "cable-rope-curl-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Ilustrace ukazují polohy z jednotlivých kroků.",
    frames: [
      {
        alt: "Paže jsou téměř natažené, každá ruka drží jeden konec lana od spodní kladky.",
        crop: [0, 32, 400, 725],
      },
      {
        alt: "Předloktí se zvedla a lokty zůstávají u těla.",
        crop: [800, 32, 400, 725],
      },
      {
        alt: "Lano se pomalu vrací dolů bez pohybu trupu.",
        crop: [400, 32, 400, 725],
      },
    ],
  },
  "db-floor-press": {
    asset: "db-floor-press-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Ilustrace ukazují polohy z jednotlivých kroků.",
    frames: [
      {
        alt: "Hlava a pánev mají oporu na zemi. Dvě činky jsou nad hrudníkem.",
        crop: [0, 229, 400, 348],
      },
      {
        alt: "Nadloktí jsou u podlahy a předloktí směřují vzhůru.",
        crop: [800, 344, 400, 233],
      },
      {
        alt: "Paže se natahují nad hrudník a boky drží podlahu.",
        crop: [400, 291, 400, 286],
      },
    ],
  },
  "straight-arm-pulldown": {
    asset: "straight-arm-pulldown-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Ilustrace ukazují polohy z jednotlivých kroků.",
    frames: [
      {
        alt: "Obě ruce drží napnuté lano před tělem a lokty jsou lehce ohnuté.",
        crop: [0, 18, 400, 747],
      },
      {
        alt: "Ruce jsou u stehen po oblouku dolů, trup drží stejný postoj.",
        crop: [800, 18, 400, 747],
      },
      {
        alt: "Ruce se po oblouku vracejí vzhůru.",
        crop: [400, 18, 400, 747],
      },
    ],
  },
  "bench-hip-thrust": {
    asset: "bench-hip-thrust-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Ilustrace ukazují polohy z jednotlivých kroků.",
    frames: [
      {
        alt: "Horní záda jsou na lavici, chodidla na podlaze a osa v ohybu kyčlí.",
        crop: [0, 238, 400, 418],
      },
      {
        alt: "Pánev je zvednutá a stehna navazují na trup.",
        crop: [800, 232, 400, 424],
      },
      {
        alt: "Boky kontrolovaně klesají při stálé opoře na lavici.",
        crop: [400, 233, 400, 423],
      },
    ],
  },
  "forearm-side-plank": {
    asset: "forearm-side-plank-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Ilustrace ukazují polohy z jednotlivých kroků.",
    frames: [
      {
        alt: "Předloktí leží na podložce přímo pod ramenem, bok je dole.",
        crop: [0, 313, 400, 276],
      },
      {
        alt: "Bok je zvednutý a ramena, kyčle i kotníky jsou v jedné linii.",
        crop: [800, 308, 400, 281],
      },
      {
        alt: "Pánev se kontrolovaně vrací k podložce.",
        crop: [400, 314, 400, 275],
      },
    ],
  },
  "leg-extension": {
    asset: "leg-extension-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Ilustrace ukazují polohy z jednotlivých kroků.",
    frames: [
      {
        alt: "Záda jsou opřená, kolena pokrčená a válec leží vpředu na holeních.",
        crop: [0, 138, 400, 507],
      },
      {
        alt: "Holeně se zvedly a kolena se přiblížila natažení.",
        crop: [800, 138, 400, 507],
      },
      {
        alt: "Válec klesá pohybem v koleni, pánev drží oporu.",
        crop: [400, 139, 400, 506],
      },
    ],
  },
  "band-pallof": {
    asset: "band-pallof-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Ilustrace ukazují polohy z jednotlivých kroků.",
    frames: [
      {
        alt: "Hrudník je čelem vpřed, ruce u hrudníku a guma táhne ze strany.",
        crop: [0, 38, 400, 730],
      },
      {
        alt: "Ruce jsou před tělem a ramena i boky zůstávají vpřed.",
        crop: [800, 37, 400, 731],
      },
      {
        alt: "Ruce se vracejí k hrudníku bez otočení trupu.",
        crop: [400, 38, 400, 730],
      },
    ],
  },
  "landmine-press-half-kneel": {
    asset: "landmine-press-half-kneel-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Ilustrace ukazují polohy z jednotlivých kroků.",
    frames: [
      {
        alt: "Jedno koleno se opírá o podložku a volný konec osy je u ramene.",
        crop: [0, 188, 400, 552],
      },
      {
        alt: "Pracovní paže je šikmo vzhůru a ostatní opory se nemění.",
        crop: [800, 188, 400, 550],
      },
      {
        alt: "Volný konec osy se vrací stejným obloukem k rameni.",
        crop: [400, 188, 400, 550],
      },
    ],
  },
  "rope-overhead-extension": {
    asset: "rope-overhead-extension-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Ilustrace ukazují polohy z jednotlivých kroků.",
    frames: [
      {
        alt: "Při pevném postoji jsou lokty pokrčené a obě ruce drží konce lana.",
        crop: [0, 58, 400, 685],
      },
      {
        alt: "Lokty jsou téměř natažené šikmo vpřed a ramena drží polohu.",
        crop: [800, 58, 400, 688],
      },
      {
        alt: "Předloktí se plynule vracejí k hlavě, trup se neprohýbá.",
        crop: [400, 58, 400, 687],
      },
    ],
  },
  "reverse-lunge": {
    asset: "reverse-lunge-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Ilustrace ukazují polohy z jednotlivých kroků.",
    frames: [
      {
        alt: "Zadní chodidlo vykročilo vzad a přední pata zůstala na podlaze.",
        crop: [368, 80, 406, 660],
      },
      {
        alt: "Zadní koleno se přiblížilo k zemi, přední chodidlo drží oporu.",
        crop: [774, 169, 426, 570],
      },
      {
        alt: "Vzpřímený stoj s oběma činkami u boků.",
        crop: [0, 51, 368, 694],
      },
    ],
  },
  "bird-dog": {
    asset: "bird-dog-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Ilustrace ukazují polohy z jednotlivých kroků.",
    frames: [
      {
        alt: "Obě dlaně jsou pod rameny a kolena pod kyčlemi.",
        crop: [0, 334, 400, 266],
      },
      {
        alt: "Jedna paže dosahuje dopředu a protilehlá noha dozadu.",
        crop: [400, 335, 400, 263],
      },
      {
        alt: "Paže se vrací do opory a pánev zůstává rovně.",
        crop: [800, 336, 400, 263],
      },
    ],
  },
  "db-standing-curl": {
    asset: "db-standing-curl-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Ilustrace ukazují polohy z jednotlivých kroků.",
    frames: [
      {
        alt: "Činky jsou u boků s dlaněmi vpřed.",
        crop: [0, 0, 400, 798],
      },
      {
        alt: "Předloktí se zvedla k ramenům, trup zůstává rovně.",
        crop: [800, 0, 400, 798],
      },
      {
        alt: "Činky se pomalu vracejí dolů stejnou drahou.",
        crop: [400, 0, 400, 798],
      },
    ],
  },
  "cable-row-standing": {
    asset: "cable-row-standing-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Ilustrace ukazují polohy z jednotlivých kroků.",
    frames: [
      {
        alt: "Jedna ruka drží madlo od dolní kladky a obě nohy mají oporu.",
        crop: [0, 3, 400, 725],
      },
      {
        alt: "Pracovní loket je u trupu a madlo u dolních žeber.",
        crop: [800, 3, 400, 725],
      },
      {
        alt: "Pracovní paže se narovnává bez přetočení hrudníku.",
        crop: [400, 3, 400, 724],
      },
    ],
  },
  "db-hammer-curl": {
    asset: "db-hammer-curl-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Ilustrace ukazují polohy z jednotlivých kroků.",
    frames: [
      {
        alt: "Obě činky jsou u boků a dlaně míří k sobě.",
        crop: [0, 0, 400, 799],
      },
      {
        alt: "Činky jsou nahoře a palce vedou zdvih.",
        crop: [800, 0, 400, 799],
      },
      {
        alt: "Obě činky sestupují v neutrálním úchopu.",
        crop: [400, 0, 400, 799],
      },
    ],
  },
  "db-row-chest-supported": {
    asset: "db-row-chest-supported-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Ilustrace ukazují polohy z jednotlivých kroků.",
    frames: [
      {
        alt: "Hrudník je na šikmé lavici a obě činky visí pod rameny.",
        crop: [0, 151, 400, 540],
      },
      {
        alt: "Lokty jsou za trupem, obě činky u žeber a hrudník se stále opírá.",
        crop: [800, 150, 400, 542],
      },
      {
        alt: "Paže se postupně natahují pod rameny.",
        crop: [400, 151, 400, 541],
      },
    ],
  },
  "incline-push-up": {
    asset: "incline-push-up-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Ilustrace ukazují polohy z jednotlivých kroků.",
    frames: [
      {
        alt: "Ruce jsou na pevné lavici a nohy na špičkách. Trup drží přímku.",
        crop: [0, 142, 400, 517],
      },
      {
        alt: "Hrudník je u okraje lavice, lokty jsou pokrčené šikmo dozadu.",
        crop: [800, 292, 400, 367],
      },
      {
        alt: "Paže tlačí tělo vzhůru a boky drží stejnou linii.",
        crop: [400, 210, 400, 449],
      },
    ],
  },
  "floor-glute-bridge": {
    asset: "floor-glute-bridge-phases",
    width: 1200,
    height: 800,
    status: "reviewed",
    note: "Ilustrace ukazují polohy z jednotlivých kroků.",
    frames: [
      {
        alt: "Pánev je na zemi, kolena pokrčená a obě chodidla se opírají.",
        crop: [0, 343, 400, 216],
      },
      {
        alt: "Boky se zvedly do linie se stehny a horní záda jsou na zemi.",
        crop: [800, 345, 400, 214],
      },
      {
        alt: "Pánev se pomalu vrací k podložce.",
        crop: [400, 345, 400, 214],
      },
    ],
  },
};
