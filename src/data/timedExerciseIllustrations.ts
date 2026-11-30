import type { PhaseIllustrations } from "./exerciseIllustrations.ts";

export const timedExerciseIllustrations: Record<string, PhaseIllustrations> = {
  "wall-ankle-mobility": {
    asset: "wall-ankle-mobility-phases",
    status: "reviewed",
    width: 1500,
    height: 750,
    note: "Ilustrace ukazují polohy v jednotlivých fázích.",
    frames: [
      {
        alt: "Přední chodidlo je u stěny a pata na zemi.",
        crop: [23, 0, 419, 743],
      },
      {
        alt: "Přední koleno se přibližuje ke stěně, pata je stále na zemi.",
        crop: [515, 32, 443, 713],
      },
      {
        alt: "Koleno se vrací, chodidlo zůstává opřené.",
        crop: [1038, 0, 423, 746],
      },
    ],
  },
  "seated-hip-90-90": {
    asset: "seated-hip-90-90-phases",
    status: "reviewed",
    width: 1500,
    height: 500,
    note: "Ilustrace ukazují polohy v jednotlivých fázích.",
    frames: [
      {
        alt: "Sed s oporou rukou, pokrčené nohy položené na jedné straně.",
        crop: [0, 2, 472, 494],
      },
      {
        alt: "Kolena se zvednou do středu nad chodidla.",
        crop: [500, 2, 476, 493],
      },
      {
        alt: "Pokrčené nohy jsou položené na druhé straně.",
        crop: [1020, 2, 480, 493],
      },
    ],
  },
  "half-kneeling-hip-flexor": {
    asset: "half-kneeling-hip-flexor-phases",
    status: "reviewed",
    width: 1500,
    height: 667,
    note: "Ilustrace ukazují polohy v jednotlivých fázích.",
    frames: [
      {
        alt: "Jedno koleno na podložce, druhé chodidlo vpředu a trup vzpřímený.",
        crop: [0, 35, 499, 589],
      },
      {
        alt: "Pánev je lehce posunutá vpřed, trup zůstává svislý.",
        crop: [500, 38, 500, 585],
      },
      {
        alt: "Pánev se vrací blíž k zadnímu kolenu.",
        crop: [1000, 35, 500, 589],
      },
    ],
  },
  "open-book-rotation": {
    asset: "open-book-rotation-phases",
    status: "reviewed",
    width: 1500,
    height: 500,
    note: "Ilustrace ukazují polohy v jednotlivých fázích.",
    frames: [
      {
        alt: "Leh na boku, pokrčená kolena jsou na sobě a paže před tělem.",
        crop: [7, 202, 493, 260],
      },
      {
        alt: "Horní paže se otevírá vzhůru, pokrčená kolena drží u sebe.",
        crop: [507, 2, 493, 463],
      },
      {
        alt: "Horní paže se vrací k dolní, kolena stále zůstávají u sebe.",
        crop: [1013, 204, 487, 258],
      },
    ],
  },
  "forearm-wall-slide": {
    asset: "forearm-wall-slide-phases",
    status: "reviewed",
    width: 1500,
    height: 750,
    note: "Ilustrace ukazují polohy v jednotlivých fázích.",
    frames: [
      {
        alt: "Obě předloktí jsou opřená o stěnu.",
        crop: [126, 46, 289, 680],
      },
      {
        alt: "Předloktí jsou výš, trup zůstává vzpřímený.",
        crop: [603, 0, 291, 726],
      },
      {
        alt: "Předloktí se vracejí na výchozí výšku.",
        crop: [1095, 45, 289, 681],
      },
    ],
  },
  "bodyweight-hip-hinge": {
    asset: "bodyweight-hip-hinge-phases",
    status: "reviewed",
    width: 1500,
    height: 750,
    note: "Ilustrace ukazují polohy v jednotlivých fázích.",
    frames: [
      {
        alt: "Vzpřímený stoj s pažemi zkříženými u hrudníku.",
        crop: [151, 0, 192, 740],
      },
      {
        alt: "Pánev je vzadu, kolena povolená a trup nakloněný v kyčlích.",
        crop: [533, 104, 358, 636],
      },
      {
        alt: "Postava se vrací do vzpřímení.",
        crop: [1126, 0, 192, 740],
      },
    ],
  },
  "kb-swing": {
    asset: "kb-swing-phases",
    status: "reviewed",
    width: 1500,
    height: 750,
    note: "Ilustrace ukazují polohy v jednotlivých fázích.",
    frames: [
      {
        alt: "Kettlebell je mezi stehny při předklonu v kyčlích.",
        crop: [83, 95, 350, 645],
      },
      {
        alt: "Při napřímení je kettlebell přibližně ve výšce hrudníku.",
        crop: [500, 0, 389, 741],
      },
      {
        alt: "Kettlebell klesá před tělem a paže zůstávají dlouhé.",
        crop: [1110, 0, 310, 741],
      },
    ],
  },
  "jumping-jack": {
    asset: "jumping-jack-phases",
    status: "reviewed",
    width: 1500,
    height: 750,
    note: "Ilustrace ukazují polohy v jednotlivých fázích.",
    frames: [
      {
        alt: "Chodidla u sebe, paže vedle těla.",
        crop: [134, 44, 229, 697],
      },
      {
        alt: "Chodidla od sebe, kolena měkká a paže nad hlavou.",
        crop: [535, 0, 421, 737],
      },
      {
        alt: "Chodidla a paže jsou zpět u těla.",
        crop: [1134, 44, 229, 697],
      },
    ],
  },
  "floor-push-up": {
    asset: "floor-push-up-phases",
    status: "reviewed",
    width: 1500,
    height: 500,
    note: "Ilustrace ukazují polohy v jednotlivých fázích.",
    frames: [
      {
        alt: "Vysoký vzpor na dlaních a špičkách se zpevněným trupem.",
        crop: [8, 99, 463, 278],
      },
      {
        alt: "Pokrčené lokty a hrudník těsně nad podlahou.",
        crop: [500, 234, 491, 145],
      },
      {
        alt: "Zpevněný trup je zpět ve vysokém vzporu.",
        crop: [1012, 99, 463, 278],
      },
    ],
  },
  "kb-snatch": {
    asset: "kb-snatch-phases",
    status: "reviewed",
    width: 1350,
    height: 900,
    note: "Ilustrace ukazují polohy v jednotlivých fázích.",
    frames: [
      {
        alt: "Předklon v kyčlích s kettlebellem v jedné ruce u stehen.",
        crop: [71, 187, 336, 682],
      },
      {
        alt: "Kettlebell je před trupem a loket se přirozeně pokrčuje.",
        crop: [516, 97, 321, 775],
      },
      {
        alt: "Pracovní paže je vzpřímená nad ramenem, kettlebell za předloktím.",
        crop: [997, 0, 286, 872],
      },
    ],
  },
  "kb-squat-press": {
    asset: "kb-squat-press-phases",
    status: "reviewed",
    width: 1500,
    height: 750,
    note: "Ilustrace ukazují polohy v jednotlivých fázích.",
    frames: [
      {
        alt: "Kettlebell v jedné ruce opřený u ramene ve stoji.",
        crop: [132, 52, 251, 691],
      },
      {
        alt: "Při dřepu zůstává kettlebell u ramene.",
        crop: [606, 208, 319, 533],
      },
      {
        alt: "Po napřímení je kettlebell v jedné ruce nad ramenem.",
        crop: [1136, 0, 257, 746],
      },
    ],
  },
  "bodyweight-reverse-lunge": {
    asset: "bodyweight-reverse-lunge-phases",
    status: "reviewed",
    width: 1500,
    height: 750,
    note: "Ilustrace ukazují polohy v jednotlivých fázích.",
    frames: [
      {
        alt: "Vzpřímený stoj, ruce v bok.",
        crop: [152, 0, 193, 740],
      },
      {
        alt: "Krok dozadu, přední chodidlo je na zemi a kolena jsou pokrčená.",
        crop: [500, 110, 500, 629],
      },
      {
        alt: "Po návratu jsou obě chodidla zase u sebe.",
        crop: [1163, 0, 193, 740],
      },
    ],
  },
};
