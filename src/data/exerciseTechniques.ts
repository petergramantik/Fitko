export type TechniqueSource = { label: string; url: string };

export type Technique = {
  setup: string;
  phases: [
    position: [string, string],
    movement: [string, string],
    finish: [string, string],
  ];
  breathing: string;
  check: string;
  errors: [mistake: string, correction: string][];
  safety: string;
  sources: [TechniqueSource, ...TechniqueSource[]];
};

const ace = (id: number, name: string, label: string): TechniqueSource => ({
  label: `ACE · ${label}`,
  url: `https://www.acefitness.org/resources/everyone/exercise-library/${id}/${name}/`,
});

const rdl = {
  label: "ACE · Rumunský mrtvý tah a varianta s jednoručkami",
  url: "https://www.acefitness.org/continuing-education/certified/may-2025/8865/the-ace-do-it-better-series-the-romanian-deadlift/",
};
const rotator = {
  label: "AAOS · Technika rotací ramene",
  url: "https://www.orthoinfo.org/bodypart/shoulder/rotator-cuff-and-shoulder-conditioning-program/",
};

export const exerciseTechniques = {
  "db-row": {
    setup:
      "Nohu na straně činky postav pevně na podlahu. Opačnou dlaní a kolenem se opři o lavici. Záda drž v přirozené poloze a činku uchop s dlaní k tělu.",
    phases: [
      [
        "Činka pod ramenem",
        "Nech paži volně nataženou. Ramena a boky směřují k podlaze, hlava navazuje na páteř.",
      ],
      [
        "Přítah k boku",
        "Veď loket dozadu blízko trupu a činku k dolním žebrům. Konec tahu určuje poloha, ve které rameno a bok ještě neotáčíš.",
      ],
      [
        "Kontrolované spuštění",
        "Nech paži opět narovnat. Než začne další opakování, činka je znovu pod ramenem.",
      ],
    ],
    breathing: "Při přítahu vydechni a při spouštění se nadechni.",
    check: "Záběr je plynulý, hrudník i pánev směřují po celou dobu dolů.",
    errors: [
      [
        "Otáčíš se za činkou.",
        "Zkrať přítah a udrž tlak opěrné dlaně i kolena do lavice.",
      ],
      ["Rameno stoupá k uchu.", "Sniž zátěž a veď pohyb loktem k boku."],
    ],
    safety: "Ověř stabilitu lavice a vrať činku na podlahu kontrolovaně.",
    sources: [
      ace(126, "single-arm-row", "Přítah jednoručky s oporou"),
      {
        label: "NSCA · Video přítahu jednoručky",
        url: "https://www.nsca.com/education/videos/exercise-technique-bent-over-rowsingle-arm/",
      },
    ],
  },
  "pull-up": {
    setup:
      "Z bezpečného stupínku uchop hrazdu nadhmatem o něco šířeji než ramena. Palce obemknou hrazdu. Zaujmi klidný vis s nataženými pažemi v rozsahu, který v ramenou sneseš.",
    phases: [
      [
        "Klidný vis",
        "Zpevni břicho a nech nohy v klidu. Před přítahy vyčkej, až ustane houpání.",
      ],
      [
        "Přítah těla",
        "Táhni lokty dolů. Přibliž horní hrudník k hrazdě a dostaň bradu k její úrovni nebo nad ni bez záklonu hlavy.",
      ],
      [
        "Návrat do visu",
        "Spouštěj se plynule, dokud se paže v pohodlném rozsahu nenarovnají. Další opakování začni z klidu.",
      ],
    ],
    breathing: "Vydechni cestou nahoru a nadechni se při spouštění.",
    check:
      "Výšku získáváš přitažením trupu. Hlava zůstává v prodloužení páteře.",
    errors: [
      [
        "Pomáháš si kopáním nebo švihem.",
        "Začínej z klidu a použij menší rozsah nebo asistenci, kterou zvládáš řídit.",
      ],
      [
        "Přes hrazdu se snažíš dostat zakloněním.",
        "Veď vzhůru hrudník a zakonči v dosažitelné výšce.",
      ],
    ],
    safety:
      "Zkontroluj upevnění hrazdy. Při ztrátě úchopu použij stupínek a sérii ukonči.",
    sources: [ace(191, "pull-ups", "Shyb nadhmatem")],
  },
  bench: {
    setup:
      "Lehni si s očima přibližně pod osou a celými chodidly na podlaze nebo pevné podložce. Hlava, horní záda a hýždě spočívají na lavici. Lopatky stáhni a osu uchop souměrně nadhmatem s palci kolem osy. Šířku úchopu uprav podle stability ramen a předloktí.",
    phases: [
      [
        "Osa nad rameny",
        "Vyjmi osu ze stojanu do stabilní pozice nad ramenními klouby. Zápěstí drž nad předloktím a hýždě na lavici.",
      ],
      [
        "Kontrolované spuštění",
        "Spouštěj osu k dolní části hrudníku. Z polohy nad rameny se osa posune mírně směrem k nohám. Lokty zůstanou šikmo od trupu a z čelního pohledu přibližně pod zápěstími. Lehký dotyk je vhodný, pokud ho zvládneš bez bolesti a ztráty opory.",
      ],
      [
        "Tlak vzhůru a zpět",
        "Z dolní polohy tlač osu vzhůru a mírně zpět nad ramena. Dokonči se stabilními zápěstími a zachovanou oporou. Do stojanu ji vrať až po stabilizaci nahoře.",
      ],
    ],
    breathing:
      "Nadechni se a zpevni před spuštěním. Při tlaku postupně vydechni, jakmile udržíš stabilní trup.",
    check:
      "Hýždě a chodidla mají oporu ve všech třech fázích. Zápěstí nese osu přímo nad předloktím.",
    errors: [
      [
        "Hýždě se při tlaku odlepí.",
        "Uprav polohu chodidel a sniž zátěž, dokud udržíš hýždě na lavici.",
      ],
      [
        "Osa se odráží od hrudníku.",
        "Zpomal sestup a do tlaku přejdi plynule.",
      ],
      [
        "Osa láme zápěstí dozadu.",
        "Opři ji nízko v dlani nad předloktím a udrž zavřený úchop.",
      ],
    ],
    safety:
      "Před sérií vyzkoušej výšku bezpečnostních dorazů s prázdnou osou nebo se domluv na dopomoci. Při zhoršení bolesti přeruš sérii.",
    sources: [
      {
        label: "Miami Dade College · Technika bench pressu s osou",
        url: "https://www.mdc.edu/wolfsonfitness/virtual-trainer/chest-muscle-group-part-2/",
      },
      {
        label: "Oklahoma State University · Video bench pressu",
        url: "https://video.okstate.edu/media/Trainer%2BTalk%2BTuesday%2B-%2BBench%2BPress/1_20p342ar",
      },
      {
        label:
          "Noteboom a kol. · Šířka úchopu a poloha lopatek při bench pressu",
        url: "https://www.frontiersin.org/journals/physiology/articles/10.3389/fphys.2024.1393235/full",
      },
    ],
  },
  "rdl-barbell": {
    setup:
      "Začni vzpřímeně s osou před stehny, chodidly přibližně na šířku boků a úchopem těsně mimo stehna. Kolena mírně pokrč a břicho zpevni.",
    phases: [
      [
        "Pohyb v kyčlích",
        "Posuň boky dozadu. Předklon vzniká v kyčlích a mírné pokrčení kolen se výrazně nemění.",
      ],
      [
        "Osa podél nohou",
        "Veď osu těsně podél stehen a holení. Zastav při napnutí zadní strany stehen a před ztrátou polohy zad. Výška osy závisí na rozsahu kyčlí.",
      ],
      [
        "Návrat do stoje",
        "Zatlač chodidly do podlahy, posuň boky vpřed a narovnej se do vzpřímeného postoje.",
      ],
    ],
    breathing: "Před spouštěním se nadechni a zpevni. Vydechuj při návratu.",
    check: "Osa se drží u nohou a celý pohyb začíná i končí ve stoji.",
    errors: [
      [
        "Z pohybu se stává dřep.",
        "Posílej boky dozadu a nech holeně přibližně svislé.",
      ],
      [
        "Snažíš se dostat osu až na podlahu.",
        "Zastav dřív, než se zakulatí záda nebo se osa vzdálí od nohou.",
      ],
    ],
    safety:
      "Techniku nacvič s lehkou osou a pro zahájení série použij stojan ve vhodné výšce.",
    sources: [
      rdl,
      {
        label: "NSCA · Technika rumunského mrtvého tahu",
        url: "https://dxpprod.nsca.com/education/articles/kinetic-select/romanian-deadlift-rdl/",
      },
    ],
  },
  "rdl-db": {
    setup:
      "Drž po jedné čince v každé ruce před stehny. Chodidla dej přibližně na šířku boků, kolena lehce pokrč a zpevni trup.",
    phases: [
      [
        "Boky dozadu",
        "Posuň pánev dozadu a nech činky klesat těsně před stehny, zatímco kolena zůstávají lehce pokrčená.",
      ],
      [
        "Kontrolovaný předklon",
        "Přibližuj činky k holeni ve stejném rozsahu po obou stranách. Pokračuj, dokud cítíš napnutí zadní strany stehen a udržíš polohu zad.",
      ],
      [
        "Vzpřímený stoj",
        "S tlakem celých chodidel do podlahy přesuň boky pod trup. Zakonči vzpřímeně s činkami u stehen.",
      ],
    ],
    breathing: "Před předklonem se nadechni a zpevni. Vydechuj při zvedání.",
    check:
      "Činky jedou spolu blízko nohou a váha zůstává rozložená na celých chodidlech.",
    errors: [
      [
        "Činky utíkají dopředu.",
        "Nech paže viset a zkrať předklon, dokud je udržíš u nohou.",
      ],
      [
        "Pohyb končí záklonem v bedrech.",
        "Zastav, jakmile jsou kyčle a trup ve vzpřímeném postoji.",
      ],
    ],
    safety:
      "Pokud činky nedokážeš bezpečně zvednout do výchozí polohy, použij stabilní odkládací plochu nebo menší zátěž.",
    sources: [rdl],
  },
  "db-flat-press": {
    setup:
      "Lehni na rovnou lavici. Opři hlavu, horní záda a hýždě o lavici a chodidla pevně o zem. Madla drž zavřeným úchopem a srovnej zápěstí nad předloktí.",
    phases: [
      [
        "Činky nad rameny",
        "Zaujmi horní polohu s činkami pod kontrolou přibližně nad rameny.",
      ],
      [
        "Spuštění po stranách hrudníku",
        "Rozjeď činky mírně do stran a dolů. Lokty vedou šikmo od trupu pod zápěstími. Rozsah skončí tam, kde máš ramena pod kontrolou.",
      ],
      [
        "Tlak vzhůru",
        "Vytlač obě činky plynule vzhůru nad ramena. Zakonči stabilně bez srážení činek.",
      ],
    ],
    breathing: "Nadechni se při spouštění a vydechni při tlaku.",
    check:
      "Obě činky mají souměrnou dráhu a hýždě i chodidla zůstávají opřené.",
    errors: [
      [
        "Lokty se při spouštění široce rozjedou.",
        "Veď je šikmo od trupu a drž předloktí pod činkami.",
      ],
      [
        "Ramena se ve spodní poloze odvalují dopředu.",
        "Zkrať rozsah a nech horní záda opřená.",
      ],
    ],
    safety:
      "Použij zátěž, se kterou bezpečně zaujmeš i opustíš výchozí polohu. U těžších sérií si domluv dopomoc.",
    sources: [ace(19, "chest-press", "Tlaky s jednoručkami na rovné lavici")],
  },
  "db-incline-press": {
    setup:
      "Zajisti opěradlo v šikmé poloze. Opři hlavu, záda a hýždě, chodidla zapři o podlahu. Uchop jednoručky zavřeným úchopem.",
    phases: [
      [
        "Činky nad rameny",
        "V horní pozici jsou činky nad ramenními klouby a zápěstí nad předloktím.",
      ],
      [
        "Spuštění k hornímu hrudníku",
        "Spouštěj činky po obou stranách horního hrudníku a veď lokty šikmo od trupu. Zastav v kontrolovaném, pohodlném rozsahu.",
      ],
      [
        "Tlak ke stropu",
        "Tlač vzhůru ke stropu a lehce k sobě do stabilní polohy nad rameny. Udrž hýždě na sedáku.",
      ],
    ],
    breathing: "Nádech při sestupu, výdech při tlaku.",
    check:
      "Dráha se řídí směrem ke stropu a pod činkami zůstávají předloktí. Záda mají stálou oporu.",
    errors: [
      [
        "Pro snadnější tlak odlepuješ záda.",
        "Zpevni trup, opři chodidla a sniž zátěž.",
      ],
      [
        "Spouštíš činky až za linii, v níž udržíš ramena.",
        "Ukonči sestup dřív a zkontroluj zápěstí nad lokty.",
      ],
    ],
    safety:
      "Ověř zámek opěradla před nasazením činek. Zvol rozsah bez zhoršení bolesti.",
    sources: [
      ace(25, "incline-chest-press", "Tlaky s jednoručkami na šikmé lavici"),
    ],
  },
  "db-overhead-press": {
    setup:
      "Sedni si s oporou zad, chodidly na zemi a hýžděmi na sedáku. Činky drž u ramen, lokty mírně před trupem a zápěstí nad předloktím.",
    phases: [
      [
        "Příprava u ramen",
        "Zpevni břicho a udrž žebra nad pánví. Nech lokty a zápěstí pod činkami.",
      ],
      [
        "Tlak nad hlavu",
        "Tlač plynule nahoru do rozsahu, v němž udržíš oporu zad. Nech lopatky přirozeně rotovat s pažemi.",
      ],
      [
        "Návrat k ramenům",
        "Spouštěj činky stejnou drahou a přiveď lokty opět mírně před trup.",
      ],
    ],
    breathing: "Vydechni při tlaku, nadechni se při spouštění.",
    check:
      "Pohyb vzniká v rameni a lokti. Při zvedání se nemění poloha žeber vůči pánvi.",
    errors: [
      [
        "Výšku doháníš záklonem.",
        "Použij lehčí činky a zakonči dřív, než se výrazně prohnou bedra.",
      ],
      [
        "Předloktí se vyklánějí a zápěstí přepadávají.",
        "Veď činky nad lokty a zkrať rozsah podle kontroly.",
      ],
    ],
    safety: "Zajisti opěradlo a přeruš sérii, pokud se bolest ramene zhoršuje.",
    sources: [
      ace(45, "seated-overhead-press", "Tlak s jednoručkami nad hlavu vsedě"),
    ],
  },
  "sliding-leg-curl": {
    setup:
      "Lehni na záda, polož obě paty na kluzné podložky a ruce opři o zem. S pokrčenými koleny zvedni pánev do kontrolovaného mostu.",
    phases: [
      ["Most s oporou pat", "Zpevni břicho a rozlož tlak na obě paty."],
      [
        "Klouzání pat od těla",
        "Nech obě paty pomalu klouzat dopředu. Pohyb zkrať dřív, než se pánev propadne nebo se prohnou bedra.",
      ],
      [
        "Přitažení pat",
        "Přitáhni paty plynule zpět pod kolena a udrž pánev souměrně nad podlahou.",
      ],
    ],
    breathing: "Dýchej plynule. Při přitažení pat vydechni.",
    check: "Paty kloužou souměrně a pánev se naklání co nejméně.",
    errors: [
      [
        "Paty vystřelují dopředu a pánev padá.",
        "Zkrať dráhu a zpomal vysouvání.",
      ],
      [
        "Výšku mostu doháníš prohnutím zad.",
        "Zpevni trup a zvol nižší výchozí most.",
      ],
    ],
    safety:
      "Použij rovnou plochu a podložky, které kloužou předvídatelně. Při ostré bolesti na zadní straně stehna přeruš.",
    sources: [
      {
        label: "UCSF Sports Medicine · Video Hamstring Sliders",
        url: "https://sportsrehab.ucsf.edu/hamstring",
      },
    ],
  },
  "askling-glider": {
    setup:
      "Vzpřímeně se postav u pevné opory do mírně rozkročeného postoje s chodidly za sebou. Jednou rukou se přidrž. Váhu přenes na patu přední pracovní nohy a koleno pokrč zhruba o 10 až 20 stupňů. Druhé chodidlo se může klouzat.",
    phases: [
      [
        "Zatížení stojné nohy",
        "Zatěž patu přední nohy. Chodidlo zůstává na místě a druhá noha je odlehčená.",
      ],
      [
        "Skluz vzad",
        "Pomalu posuň nezatíženou nohu vzad, až vznikne kontrolované napnutí zadní strany stehna pracovní nohy. Zastav před bolestí.",
      ],
      [
        "Návrat s oporou rukou",
        "Vrať se za pomoci obou paží na opoře. Přisuň klouzající nohu zpět bez odrazu pracovní nohou.",
      ],
    ],
    breathing: "Po celou dobu dýchej plynule.",
    check:
      "Opora a váha zůstávají na pracovní noze; pohyb vede klouzající noha vzad.",
    errors: [
      [
        "Přenášíš váhu na klouzající nohu.",
        "Zkrať skluz a drž hlavní tlak pod patou pracovní nohy.",
      ],
      [
        "Při návratu se odrážíš zatíženou nohou.",
        "Vrať se s pomocí rukou a pevné opory.",
      ],
    ],
    safety:
      "Tato karta popisuje rehabilitační variantu. Rozsah a použití po poranění řiď podle pokynu fyzioterapeuta.",
    sources: [
      {
        label: "Askling a kol. · Původní popis Glideru, obrázek 3",
        url: "https://tampereenurheiluakatemia.fi/wp-content/uploads/2020/05/Askling-et-al..pdf#page=3",
      },
    ],
  },
  roller: {
    setup:
      "Klekni si na podložku a oběma rukama uchop kolečko pod rameny. Paže drž dlouhé, lehce stáhni dolní žebra k pánvi a zpevni břicho.",
    phases: [
      [
        "Kolečko pod rameny",
        "Udrž stabilní oporu o kolena, trup a pánev připrav na pohyb vpřed.",
      ],
      [
        "Odvalení vpřed",
        "Posouvej kolečko před sebe spolu s rameny a boky. Zastav před propadem beder. Velikost rozsahu určuje kontrola trupu.",
      ],
      [
        "Přitažení kolečka",
        "Přitáhni kolečko zpět silou břicha a pohybem v kyčlích. Vrať se pod ramena bez švihu.",
      ],
    ],
    breathing: "Dýchej průběžně, při návratu pomalu vydechni.",
    check:
      "Tvar trupu se nemění do hlubokého prohnutí, ani když je kolečko nejdál.",
    errors: [
      [
        "Pánev padá a bedra se prohýbají.",
        "Začni s kratší dráhou a zastav kolečko ještě před ztrátou kontroly.",
      ],
      [
        "Kolečko se vrací až po prudkém odsunutí boků.",
        "Zpomal a nech se kolečko i trup vracet plynule společně.",
      ],
    ],
    safety:
      "Kolečko používej na neklouzavém povrchu. Při nové nebo zhoršující se bolesti zad či ramene sérii ukonči.",
    sources: [
      {
        label: "Catalyst Athletics · Technika a video odvalování kolečka",
        url: "https://www.catalystathletics.com/exercise/135/Ab-Rollout/",
      },
    ],
  },
  deadlift: {
    setup:
      "Postav se k ose nad středem chodidel. Předkloň se v kyčlích, pokrč kolena a uchop osu nadhmatem těsně vně nohou. Zpevni trup a zatěž celé chodidlo.",
    phases: [
      [
        "Napnutí před zdvihem",
        "Přibliž holeně k ose. Vytvoř napětí v pažích a trupu, dokud kotouče ještě leží na podlaze.",
      ],
      [
        "Zdvižení osy",
        "Zatlač nohama do podlahy. Boky a ramena začnou stoupat společně. Osa zůstává blízko holení a stehen.",
      ],
      [
        "Stoj a odložení",
        "Vzpřim se bez záklonu. Při spouštění nejprve posuň boky dozadu, pak pod úrovní kolen více pokrč kolena a polož osu.",
      ],
    ],
    breathing:
      "Před odlepením se nadechni a zpevni. Vydechni v kontrolovaném stoji a znovu se připrav před dalším zdvihem.",
    check:
      "Osa zůstává blízko nohou. V nejvyšší poloze jsou trup a pánev vzpřímené.",
    errors: [
      [
        "Boky vystřelí dřív než ramena.",
        "Vytvoř napětí před zdvihem a uber zátěž, dokud se zvedají společně.",
      ],
      [
        "Osa obchází kolena širokým obloukem.",
        "Při sestupu posuň boky dozadu dřív, než výrazně pokrčíš kolena.",
      ],
    ],
    safety:
      "Pokud nevytvoříš stabilní výchozí polohu u podlahy, zvedni osu na rovné pevné bloky.",
    sources: [
      ace(6, "deadlift", "Mrtvý tah s osou"),
      {
        label: "ACE · Podrobný postup klasického mrtvého tahu",
        url: "https://www.acefitness.org/continuing-education/certified/december-2024/8762/the-ace-do-it-better-series-the-deadlift/",
      },
    ],
  },
  lunge: {
    setup:
      "Stůj přibližně na šířku boků a drž jednoručky volně podél těla. Zvol lehkou zátěž, dokud se dokážeš při kroku stabilizovat.",
    phases: [
      [
        "Krok vpřed",
        "Vykroč, jako by obě chodidla šla po vlastních kolejích. Přední chodidlo se pevně opře celé o zem.",
      ],
      [
        "Pokles mezi chodidla",
        "Pokrč obě kolena, zadní se přiblíží k podlaze. Přední koleno sleduje směr chodidla. Trup může být lehce nakloněný, pokud je stabilní.",
      ],
      [
        "Návrat do stoje",
        "Zatlač do podlahy předním chodidlem a vrať vykročenou nohu k druhé. Před dalším opakováním obnov rovnováhu.",
      ],
    ],
    breathing: "Nadechni se při klesání, vydechni při návratu.",
    check:
      "Přední pata zůstává na zemi a koleno vede ve stejném směru jako chodidlo.",
    errors: [
      [
        "Krok kříží střed těla.",
        "Rozšiř postoj tak, aby každé chodidlo mělo vlastní oporu.",
      ],
      [
        "Přední koleno padá dovnitř.",
        "Zkrať hloubku a sniž zátěž, dokud udržíš směr kolena.",
      ],
    ],
    safety:
      "Nacvič krok bez zátěže. Zvol délku a hloubku, ve kterých udržíš jistou oporu.",
    sources: [
      {
        label: "NSCA · Technika výpadu vpřed a jeho varianty",
        url: "https://www.nsca.com/education/articles/ptq/the-undervalued-lunge/",
      },
    ],
  },
  squat: {
    setup:
      "Nastav dorazy stojanu a polož osu na horní část trapézů. Osa spočívá na svalech horní části zad. Vystup krátkými kroky a zvol stabilní šířku postoje.",
    phases: [
      [
        "Zpevněný stoj",
        "Zatěž patu, palcovou i malíkovou část chodidla, nadechni se a zpevni trup.",
      ],
      [
        "Kontrolovaný sestup",
        "Pokrč kolena i kyčle a veď kolena ve směru chodidel. Klesni tak hluboko, jak udržíš oporu chodidel a kontrolu trupu.",
      ],
      [
        "Návrat vzhůru",
        "Zatlač celými chodidly do země a zvedej boky i hrudník společně. Zakonči v klidném stoji.",
      ],
    ],
    breathing:
      "Nadechni se a zpevni před sestupem. Při vstávání vydechuj, jakmile udržíš stabilní trup.",
    check:
      "Tlak zůstává na celých chodidlech a pánev ani hrudník se prudce nepřeklápějí.",
    errors: [
      [
        "Paty se odlepují.",
        "Zkrať hloubku, zkus vhodnější šířku postoje a ověř stabilitu s lehkou osou.",
      ],
      [
        "Kolena se při sestupu vychylují dovnitř.",
        "Uprav zátěž i rozsah tak, aby kolena sledovala špičky.",
      ],
    ],
    safety:
      "Ověř výšku dorazů s prázdnou osou. Osu vracej až z vyrovnaného stoje do obou háků.",
    sources: [
      ace(11, "back-squat", "Dřep s osou na zádech"),
      {
        label: "NSCA · Rovnováha a technika variant dřepu",
        url: "https://www.nsca.com/education/articles/nsca-coach/stability-and-the-squat-front-loaded-versus-back-loaded-squattingpart-4/",
      },
    ],
  },
  lat: {
    setup:
      "Nastav opěrku tak, aby držela stehna dole a chodidla spočívala na zemi. Uchop dlouhé madlo nadhmatem přibližně na šířku ramen nebo o něco šíř. Trup drž vzpřímeně s malým stabilním záklonem.",
    phases: [
      [
        "Paže nahoře",
        "Začni s nataženými pažemi v pohodlném rozsahu a závažím pod kontrolou.",
      ],
      [
        "Přítah před hrudník",
        "Táhni lokty dolů a přibliž madlo k horní části hrudníku. Zachovej stejný sklon trupu.",
      ],
      [
        "Pomalé vypuštění",
        "Pozvolna natáhni paže vzhůru a nech lopatky přirozeně následovat pohyb.",
      ],
    ],
    breathing: "Vydechni při stažení, nadechni se při návratu.",
    check:
      "Madlo se pohybuje před tělem a dosedací opora drží stehna i trup na místě.",
    errors: [
      [
        "Pro stažení se prudce zakláníš.",
        "Uber zátěž a drž stejný mírný sklon.",
      ],
      ["Madlo vedeš za zátylek.", "Veď ho před obličejem k hornímu hrudníku."],
    ],
    safety:
      "Nastav opěrku a dosah madla tak, aby tě závaží nevytahovalo ze sedu.",
    sources: [ace(158, "seated-lat-pulldown", "Stahování horní kladky v sedu")],
  },
  "band-external-rotation": {
    setup:
      "Připevni lehkou gumu přibližně ve výšce lokte. Stůj bokem a gumu uchop rukou vzdálenější od úchytu. Pracovní loket drž u boku, ohnutý kolem 90 stupňů.",
    phases: [
      [
        "Předloktí před břichem",
        "Předloktí směřuje mírně k břichu a guma je lehce napnutá.",
      ],
      [
        "Zevní rotace",
        "S loktem u boku otáčej předloktí od břicha v pohodlném rozsahu. Trup a zápěstí zůstávají v klidu.",
      ],
      [
        "Kontrolovaný návrat",
        "Pozvolna nech předloktí vrátit k břichu a udrž lehké napětí gumy.",
      ],
    ],
    breathing: "Dýchej plynule, bez zadržování dechu.",
    check:
      "Pohybuje se předloktí kolem osy paže. Loket i trup zůstávají na místě.",
    errors: [
      [
        "Odlepuješ loket od boku.",
        "Zkrať rozsah a přidrž lehce srolovaný ručník mezi paží a bokem.",
      ],
      ["Obracíš k pohybu celý trup.", "Sniž odpor nebo stůj blíž k úchytu."],
    ],
    safety:
      "Ověř pevnost bodu uchycení i stav gumy. Při zhoršení bolesti cvičení přeruš.",
    sources: [rotator],
  },
  "band-internal-rotation": {
    setup:
      "Připevni lehkou gumu přibližně ve výšce lokte. Stůj k úchytu bokem, gumu drž bližší rukou. Loket u boku ohni přibližně do pravého úhlu.",
    phases: [
      [
        "Předloktí mírně od těla",
        "Začni s lehce napnutou gumou a volným prostorem před břichem.",
      ],
      [
        "Vnitřní rotace",
        "Otoč předloktí směrem přes břicho. Loket drž u boku, zápěstí udrž rovné.",
      ],
      [
        "Kontrolované otevření",
        "Nech předloktí plynule otočit zpět v bezpečném rozsahu a udrž polohu trupu.",
      ],
    ],
    breathing: "Dýchej plynule, bez zadržování dechu.",
    check: "Loket zůstává u boku; předloktí směřuje při tahu k břichu.",
    errors: [
      ["Paže uhýbá dopředu z ramene.", "Pohyb zmenši a ponech loket u boku."],
      [
        "Otáčíš trupem směrem od gumy.",
        "Sniž napětí gumy a udrž chodidla i hrudník ve stejném směru.",
      ],
    ],
    safety:
      "Ověř stav gumy a pevnost úchytu. Rozsah uprav podle bezbolestné kontroly.",
    sources: [rotator],
  },
  "side-lying-external-rotation": {
    setup:
      "Lehni na opačný bok, pokrč dolní končetiny a podlož hlavu. Horní loket polož k boku na složený ručník a ohni ho přibližně do pravého úhlu. Použij velmi lehkou činku nebo začni bez zátěže.",
    phases: [
      [
        "Předloktí před břichem",
        "Udrž ramena a boky nad sebou. Zápěstí navazuje na předloktí.",
      ],
      [
        "Rotace předloktí vzhůru",
        "Otáčej v rameni a veď předloktí vzhůru, zatímco loket leží u boku.",
      ],
      [
        "Spuštění",
        "Vrať předloktí pomalu před břicho. Trup a horní paže zachovají polohu.",
      ],
    ],
    breathing: "Vydechni při zvednutí, nadechni se při spouštění.",
    check: "Činka vychází vzhůru rotací v rameni. Loket se od opěrky nezvedá.",
    errors: [
      ["Zakláníš trup nebo odlepuješ loket.", "Zmenši rozsah a sniž zátěž."],
      [
        "Při zvedání stáčíš zápěstí.",
        "Uchop činku uprostřed a udrž zápěstí v ose s předloktím.",
      ],
    ],
    safety:
      "Použij jen zátěž, se kterou nekompenzuješ trupem. Při zhoršení bolesti sérii ukonči.",
    sources: [rotator],
  },
  row: {
    setup:
      "Uchop osu nadhmatem přibližně na šířku ramen. Lehce pokrč kolena a předkloň se v kyčlích se zpevněnými zády. Osa visí z natažených paží pod rameny.",
    phases: [
      [
        "Pevný předklon",
        "Rozlož váhu na celá chodidla a zpevni břicho. Hlava navazuje na páteř.",
      ],
      [
        "Přítah k dolnímu trupu",
        "Veď lokty vzhůru a dozadu a přitáhni osu k oblasti dolních žeber či horního břicha podle sklonu trupu.",
      ],
      [
        "Zpět pod ramena",
        "Pomalu narovnej lokty. Předklon a poloha kolen zůstávají stejné.",
      ],
    ],
    breathing: "Při přítahu vydechni, při spouštění se nadechni.",
    check: "Úhel předklonu se mezi tahem a spuštěním viditelně nemění.",
    errors: [
      [
        "Osa stoupá trhnutím celého těla.",
        "Sniž zátěž, přitahuj lokty a sestup zpomal.",
      ],
      [
        "Záda mění tvar při každém tahu.",
        "Zkrať rozsah nebo zvol přítah s oporou.",
      ],
    ],
    safety: "Pokud předklon s danou zátěží neudržíš, cvik přeruš a uber zátěž.",
    sources: [ace(12, "bent-over-row", "Přítah osy v předklonu")],
  },
  knees: {
    setup:
      "Se stabilní oporou pro nástup uchop hrazdu nadhmatem se zavřeným úchopem. Nastav se do pohodlného visu s pažemi nataženými a nohama v klidu.",
    phases: [
      [
        "Klidný vis",
        "Zapoj břicho a udrž ramena pod kontrolou. Houpání zastav ještě před zvednutím.",
      ],
      [
        "Kolena vzhůru",
        "Pokrč kolena a přitáhni je k trupu. Nahoře pánev jemně stoč k žebrům v rozsahu, který udržíš bez švihu.",
      ],
      [
        "Pomalé spuštění",
        "Kontrolovaně vrať pánev a spusť nohy do výchozí polohy. Před dalším opakováním obnov klidný vis.",
      ],
    ],
    breathing: "Vydechni při zvednutí, nadechni se při spouštění.",
    check:
      "Kolena stoupají bez rozkývání těla. Horní část trupu a úchop zůstávají pod kontrolou.",
    errors: [
      [
        "Kolena vykopáváš švihem.",
        "Začni z klidu, zkrať rozsah a zpomal cestu dolů.",
      ],
      [
        "V dolní poloze se propadáš do prohnutí zad.",
        "Zakonči návrat o něco dřív a udrž lehce zpevněné břicho.",
      ],
    ],
    safety:
      "Zkontroluj hrazdu a prostor pod ní. Při ztrátě úchopu nebo zhoršení bolesti ramene sérii ukonči.",
    sources: [
      {
        label: "Swim England · Zvedání pokrčených kolen ve visu",
        url: "https://www.swimming.org/~widgets/Grant%20Turner%27s%20Gym%20Exercises.pdf#page=5",
      },
    ],
  },
  triceps: {
    setup:
      "Připni lano k horní kladce, uchop oba konce s dlaněmi proti sobě a stůj stabilně. Nadloktí drž vedle trupu, předloktí začínají pokrčená.",
    phases: [
      [
        "Lokty u boků",
        "Mírně pokrč kolena, zpevni trup a udrž zápěstí v přirozené poloze.",
      ],
      [
        "Stlačení lana",
        "Natáhni lokty a veď konce lana vedle stehen. Nadloktí drž přibližně ve stejné poloze.",
      ],
      [
        "Pozvolný návrat",
        "Nech předloktí vrátit vzhůru do pokrčení, ve kterém ještě udržíš polohu loktů.",
      ],
    ],
    breathing: "Vydechni při stlačení a nadechni se při návratu.",
    check: "Lano pohánějí lokty. Poloha ramen a trupu se při stlačení nemění.",
    errors: [
      ["Pomáháš si nakláněním trupu.", "Uber zátěž a drž stálý postoj."],
      [
        "Lokty cestují dopředu a dozadu.",
        "Zkrať rozsah a udrž nadloktí vedle žeber.",
      ],
    ],
    safety: "Zkontroluj zapojení karabiny a stav lana. Závaží vracej plynule.",
    sources: [ace(185, "triceps-pushdowns", "Stlačování lana na kladce")],
  },
  "seated-leg-curl": {
    setup:
      "Nastav sedadlo tak, aby osa otáčení stroje přibližně procházela kolenem. Spodní válec opři o dolní část lýtek nad patami. Horním válcem zajisti stehna.",
    phases: [
      [
        "Výchozí poloha",
        "Opři záda o opěrku a začni s koleny téměř nataženými.",
      ],
      ["Zakopnutí", "Plynule pokrč kolena a přitáhni paty pod sedadlo."],
      ["Návrat", "Pomalu nech válec vrátit. Zastav před propnutím kolen."],
    ],
    breathing: "Při zakopnutí vydechni, při návratu se nadechni.",
    check: "Pánev zůstává v sedadle a pohyb vychází z kolen.",
    errors: [
      ["Zvedání pánve", "Sniž zátěž a zkontroluj polohu opěrky."],
      ["Válec tlačí do paty", "Posuň válec proti lýtkům těsně nad kotníky."],
    ],
    safety: "Začni s lehkou zátěží a vyber bezbolestný rozsah.",
    sources: [
      {
        label: "NASM · Zakopávání vsedě",
        url: "https://www.nasm.org/resource-center/exercise-library/seated-leg-curl",
      },
    ],
  },
  "split-squat": {
    setup:
      "Uchop jednoručky podél těla. Stoupni do rozkroku s jednou nohou vpředu a zadním chodidlem na špičce.",
    phases: [
      [
        "Stabilní postoj",
        "Obě chodidla drž na místě a trup mírně nakloň podle potřeby.",
      ],
      [
        "Klesání",
        "Pokračuj dolů ohnutím obou kolen. Přední koleno vede stejným směrem jako špička.",
      ],
      [
        "Zvednutí",
        "Tlač do podlahy celým předním chodidlem. Dokonči všechna opakování a vyměň strany.",
      ],
    ],
    breathing: "Nadechni se při klesání, vydechni při zvednutí.",
    check: "Patou přední nohy zůstáváš na podlaze a držíš rovnováhu.",
    errors: [
      ["Příliš úzký postoj", "Rozestav chodidla mírně do stran."],
      ["Koleno padá dovnitř", "Sniž zátěž a veď koleno nad chodidlem."],
    ],
    safety: "Při nejisté rovnováze začni bez jednoruček.",
    sources: [
      {
        label: "NSCA · Postavení nohou při výpadu",
        url: "https://www.nsca.com/education/articles/ptq/the-undervalued-lunge/",
      },
    ],
  },
  "dead-bug": {
    setup:
      "Lehni si na záda, zvedni paže a nastav kyčle a kolena přibližně do pravého úhlu.",
    phases: [
      ["Zpevnění", "S výdechem zpevni břicho a drž žebra nad pánví."],
      [
        "Dosah",
        "Pomalu natahuj jednu nohu a opačnou paži. Zastav dřív, než se změní poloha beder.",
      ],
      ["Návrat", "Vrať paži i nohu a vystřídej strany."],
    ],
    breathing: "Vydechuj při dosahu, nadechuj se při návratu.",
    check: "Pánev a hrudník se při střídání stran nehýbou.",
    errors: [
      ["Prohnutí v bedrech", "Zkrať dosah."],
      ["Zadržování dechu", "Zpomal a při natažení plynule vydechni."],
    ],
    safety: "Pokud vadí dosah paží, nech paže vzhůru a střídej jen nohy.",
    sources: [
      {
        label: "NASM · Dead bug",
        url: "https://www.nasm.org/resource-center/exercise-library/dead-bug",
      },
    ],
  },
  "trx-row": {
    setup:
      "Zkontroluj uchycení popruhů. Uchop obě madla, opři chodidla o podlahu a mírně se zakloň.",
    phases: [
      ["Výchozí poloha", "Natáhni paže a drž tělo v jedné linii."],
      ["Přítah", "Přitáhni hrudník k madlům a veď lokty blízko trupu."],
      ["Spuštění", "Plynule se vrať do natažení paží bez poklesu boků."],
    ],
    breathing: "Vydechni při přítahu a nadechni se při spuštění.",
    check: "Popruhy jsou napnuté a hlava, trup a boky se pohybují společně.",
    errors: [
      ["Propadlé boky", "Zvol vzpřímenější polohu a zpevni trup."],
      ["Ramena u uší", "Zmenši náklon a veď lokty dozadu."],
    ],
    safety:
      "Začni s malým náklonem a zvaž menší rozsah, pokud rameno reaguje bolestí.",
    sources: [ace(84, "trx-reg-back-row", "Přítah na TRX")],
  },
} satisfies Record<string, Technique>;
