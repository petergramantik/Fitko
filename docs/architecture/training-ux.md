# Trénink · návrh úprav UX

**Stav** – návrh k posouzení. Schválené je pořadí prací v [TODO](../../TODO.md). Rozhraní V3.5 zůstává beze změn.

[Čtyři porovnání obrazovek v PDF](training-ux.pdf) ukazují vlevo současnou aplikaci a vpravo statický návrh při šířce 360 px.

## Co zdržuje uživatele

Karta Dnes ukazuje nejdůležitější akci přímo pod názvem tréninku. V katalogu je spuštění až za celým rozpisem. V ručním režimu je mezi názvem cviku a zápisem výsledku celý návod včetně ilustrací a zdrojů. Čím bohatší je Plus, tím dál uživatel roluje při každé sérii.

Kontrola proběhla v Chromiu na lokálním sestavení V3.5 z větve `work` s českým nastavením. Použily se tři zkušební plány. Čísla jsou svislé vzdálenosti v CSS pixelech od začátku stránky k hornímu okraji prvku. Vždy jde o jeden konkrétní scénář.

| Současná obrazovka | 320 × 568 | 360 × 800 | 390 × 844 |
| --- | ---: | ---: | ---: |
| První karta v seznamu | 291 | 291 | 291 |
| První karta s otevřenými pokročilými filtry | 975 | 744 | 732 |
| Spustit na druhé kartě, šest cviků | 1 122 | 1 122 | 1 082 |
| Stejné tlačítko po otevření prvního cviku s Plus | 3 272 | 3 280 | 3 246 |
| Zápis opakování při ručním cvičení, bench press | 3 387 | 3 273 | 3 182 |
| Potvrdit sérii u téhož cviku | 3 654 | 3 540 | 3 449 |

Při šířce 360 px zabírá spodní navigace posledních 72 px obrazovky. Po otevření filtrů tak první výsledek úplně zmizí z dohledu. Otevření detailu cviku přidá ke vzdálenosti k tlačítku Spustit dalších 2 158 px. Testovací plán pro ruční zápis měl dvě série po osmi opakováních se zátěží 20 kg. Údaje slouží pouze k porovnání rozložení.

## 1. Katalog, filtry a rozpis

**Cíl** – uživatel najde trénink, zkontroluje variantu a může jej spustit i s otevřeným návodem.

- Zachovat horní lištu, spodní navigaci a rychlé přidání jako na Dnes. Pod horní lištu dát vyhledávání, tlačítko **Nový** a nabídku s importem. V prázdném katalogu zobrazit rovnou dvě akce **Nový trénink** a **Importovat**. Skrýt filtry, pokud není co filtrovat.
- Zachovat na jednom řádku oblíbené, AUTO, sport a tlačítko filtrů. Pod nimi ponechat volby Všechny, Pravidelné a Jednorázové. Sjednotit jejich výšku, pozadí a zaoblení s kartou Dnes. Aktivní volbu vyznačit také tvarem a stavem pro čtečku.
- Pokročilé filtry otevřít ve stávajícím typu aplikačního dialogu. Ponechat všech šest voleb včetně řazení a volbu Vhodné na dnes. Filtrování zůstává průběžné. Tlačítko **Zobrazit výsledky** s aktuálním počtem zavře dialog. Zpět jej také zavře. U aktivních filtrů nabídnout viditelnou možnost **Zrušit filtry** i při nulovém výsledku. Po návratu zachovat dosavadní ukládání filtrů.
- Na sbalené kartě zachovat název, sport, délku, náročnost, příznak AUTO a případný počet variant. Hvězdička a Přidat na Dnes zůstanou dostupné jedním klepnutím. Klepnutí na název nebo šipku rozbalí tutéž kartu. Celý název se může zalomit.
- Nahoře v rozbalené kartě ukázat nejprve dostupné délky, pak **Zahájit trénink** a u podporovaných plánů **AUTO**. Stejné názvy a vzhled jako na Dnes. Až pod nimi budou cviky. Rozbalením cviku se tlačítka neposunou. Seznam má vždy jen jednu rozbalenou kartu a v ní jeden otevřený cvik.
- Upravit, Sdílet a Odstranit seskupit do nabídky u rozbalené karty. Ujasnit, které varianty se akce týká. Zachovat sdílení celé skupiny a potvrzení odstranění. Odstranění plánu musí zůstat odlišné od odebrání z Dnes.
- Pokud chybí knihovna, uvést to u akce spuštění a zabránit startu neproveditelného plánu. U importu zachovat náhled před potvrzením, upozornění na vybavení i kontrolu duplicit.

**Ověření** – v prázdné knihovně jsou obě vstupní akce. U naplněného katalogu je vyhledávání dostupné bez otevření filtrů. Při šířce 360 px je vidět první celá karta. Po rozbalení šestice cviků a otevření Plus zůstane spuštění nad rozpisem. Přidání vybrané varianty na Dnes ji nezdvojí.

## 2. Ruční trénink

**Cíl** – při další sérii má uživatel ihned po ruce plánované hodnoty, pole pro skutečný výkon a potvrzení.

- V horní části zobrazit název plánu, postup, název cviku a pod ním dostupné ikony Plus. Technické označení SEQUENTIAL nahradit srozumitelným údajem o postupu. U kruhového tréninku ponechat kolo. Zachovat pokyny ke konkrétní sérii a důležitá upozornění před potvrzením.
- Oddělit předepsaný cíl od skutečnosti. Místo označení `reps` a `load` použít **Opakování** a **Zátěž (kg)**. Zachovat konkrétní jednotky, rozsahy a rozlišení zátěže na jednu činku a celkem. Cíl se nestane automaticky zaznamenaným výkonem.
- U běžné silové série umístit dvě pole vedle sebe, pokud se vejdou. Volitelné RPE, RIR a potvrzení stabilní techniky seskupit do řádku **Hodnocení série**. Při vyplnění ukázat souhrn, zachovat i nulu. Pouhé sbalení nemění hodnoty ani souhlas.
- Hlavní tlačítko **Potvrdit sérii** odlišit od **Přeskočit sérii**. Pro časované cviky měnit Spustit, Pozastavit a Pokračovat podle stavu časovače. **Vyplnit naměřený čas** pouze doplní pole. Série se uloží až potvrzením. U cviku na obě strany zachovat informaci o času na stranu a počtu stran.
- Hned pod zápisem automaticky zobrazit základní popis, techniku i dostupné ilustrace. Žádné další rozbalení ani volba podmodulu. Zachovat zdroje, bezpečnostní pokyny a revize. Při přechodu na další sérii vrátit pohled na aktuální zápis.

**Ověření** – v uvedeném příkladu na 360 × 800 px jsou před otevřením klávesnice obě pole i potvrzení nad spodní navigací. Zaměřené pole nepřekryje klávesnice. Po obnovení offline zůstane uložený postup a stav časovače. Přeskočená série nepřidá vymyšlený výkon. Zachovat pravidla AMRAP, EMOM a FOR_TIME.

## 3. Editor a import

**Cíl** – nový plán začíná názvem a prvním cvikem. Pokročilé volby zůstanou dostupné, běžný zápis se zkrátí.

- U nového plánu nabídnout výběr knihovny jen při více možnostech a ještě před výběrem cviků. První cvik je rozbalený. Vyhledávání umístit k právě vybíranému cviku, aby změna dotazu neovlivnila další řádky.
- Hotový cvik shrnout do jednoho řádku s názvem a předpisem. Klepnutím jej lze znovu otevřít. Seskupit počet sérií s typem, minimum s maximem a zátěž s pauzou. Jednotky odvodit z typu. Před změnou typu, která by přepsala vyplněné cíle, upozornit na dopad.
- Za cviky ponechat **Přidat cvik**, sbalenou kategorizaci a skupinu variant. Akce **Uložit trénink** a **Zrušit** mají zůstat dostupné při dlouhém plánu. Chybu uvést u příslušného pole a přejít na první neplatný cvik.
- V současném editoru lze nový plán sestavit formulářem, zatímco úpravy existujících plánů otevírají JSON. Pro současnou etapu navrhuji otevřeně označit **Upravit v JSON** a u nového plánu přesunout přímou editaci do pokročilých možností. Před změnou způsobu editace vysvětlit, která data se použijí. Nikdy tiše nepřepsat novější vstup starší verzí. Plnohodnotný převod libovolného OpenSet dokumentu do formuláře je samostatné rozšíření mimo tento návrh.

**Ověření** – přidání a změna druhého cviku neovlivní první. U dlouhého plánu musí být celé tlačítko Uložit trénink dostupné nad spodní navigací a poslední pole lze posunout nad něj. Při neplatném vyplnění zůstane formulář zachovaný. Uložení zachová verzi knihovny, identitu plánu, jeho podporovaná metadata, historii a nezávislou kopii již zahájeného tréninku.

## 4. AUTO

**Cíl** – při pohybu je nejvýraznější čas a nejbližší bezpečná akce.

- Zachovat velký kruhový časovač, pořadí úseku, zbývající čas, příští cvik a barevné rozlišení fází doplněné textem. Před prvním spuštěním použít **Připraveno** a **Spustit**. Po přerušení zobrazit **Pozastaveno** a **Pokračovat**. Texty platí i pro čtečku.
- **Znovu** a **Přeskočit** ponechat po stranách hlavního ovladače. V potvrzení vysvětlit, že dosavadní skutečný čas zůstane zaznamenán. Při nedostatku výšky nejprve zmenšit mezery a průměr kruhu. Ovládání musí zůstat dosažitelné.
- Zachovat **Technika cviku**. Po otevření dialogu se ihned zobrazí celý obsah Plus a čas se pozastaví. Zavření návodu, návrat z nastavení nebo z pozadí trénink samy nerozběhnou.
- Místo dvou stejně červených tlačítek oddělit neutrální **Přejít k souhrnu** od červené volby **Zrušit bez uložení**. Souhrn ukáže dosavadní výkon. Teprve potvrzení uložení zapíše historii. Zrušení nadále vyžaduje potvrzení.

**Ověření** – ovladače se vejdou na krátký displej i s delším názvem cviku. Ověřit přípravu, časovanou sérii, pauzu, ruční potvrzení, odchod do pozadí, návrat, opakování, přeskočení i nevratné zrušení. Zachovat stávající pravidla dostupnosti AUTO a přesnost naměřeného času.

## Doporučený postup

Začít katalogem a ručním zápisem. Zde se během jednoho cvičení opakovaně prochází nejvíc obsahu. Poté upravit editor a AUTO. Při každém kroku zachovat chování karty Dnes, výběr variant a vazby na kalendář i historii. Není potřeba měnit datový formát ani přidávat obsah.

Po schválení ověřit změny na šířkách 320, 360 a 390 px v Chromiu a WebKitu, na šířku, se zvětšeným písmem a klávesnicí. Zkontrolovat ovládání Zpět, čitelné názvy pro čtečku, viditelné zaměření a dotykové plochy alespoň 44 × 44 px u hlavních akcí. Spustit jednotkové testy, sestavení a regresní testy. Instalace a VoiceOver na fyzickém iPhonu zůstávají samostatnou kontrolou.

### Podklady

- [Dnes](../../src/features/today/Dashboard.tsx), [katalog](../../src/features/training/TrainingCatalog.tsx) a [pravidla pro varianty a dialogy](training-v33.md)
- [Ruční trénink a import](../../src/features/training/OpenSetPlans.tsx), [editor](../../src/features/training/OpenSetEditor.tsx) a [přehrávač AUTO](../../src/features/training/AutoPlayer.tsx)
- [Plus V3.5](plus-v35.md), [chování při rušení tréninku](daily-training-v321.md) a [regresní scénáře](../../e2e/data-safety.spec.ts)
