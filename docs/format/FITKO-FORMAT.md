# FITKO Portable Training Package — specifikace 2.0.0 (návrh)

**Stav:** normativní návrh pro implementaci. Stav ověřený v PR #34, commit `9fa536b36143d2f317a72df290efeaa1c08f773b`: formát v1 je JSON `{format:"fitko-plan",version:1,type:"strength"|"timed",plan:...}` bez médií, s limitem 1 000 000 znaků. V2 není tímto dokumentem implementována. Referenční zdroj: https://github.com/petergramantik/Fitko/pull/34.

## 1. Účel a normativní pojmy
Soubor `.fitko` je samostatný přenositelný předpis tréninku libovolného sportu, nikoli záloha uživatele. MUSÍ obsahovat vše potřebné k zobrazení a provedení deklarovaných podporovaných úseků offline, včetně grafiky. NESMÍ obsahovat historii, zdravotní data, měření, účty, osobní kalendář, přístupové údaje ani spustitelný kód. Cílová zátěž a seznam doporučeného vybavení jsou součástí předpisu; autor má zkontrolovat, zda neprozrazují jeho osobní údaje. MUSÍ / NESMÍ jsou závazné; MĚL BY je doporučení.

## 2. Kontejner a identifikace
Standardní ZIP (PKZIP), přípona `.fitko`, MIME pro přenos `application/zip` (doporučený budoucí vlastní typ `application/vnd.fitko+zip`, neregistrovaný). UTF-8 názvy, komprese STORE/DEFLATE, bez šifrování, bez vnořených archivů. Kořenový `manifest.json` UTF-8 bez BOM, ostatní soubory v `assets/`. Manifest je jediným zdrojem metadat. Žádné externí URL nejsou potřebné k běhu.

```
training.fitko
  manifest.json
  assets/icon.png
  assets/squat-start.webp
  assets/squat-finish.webp
  assets/technique.mp4  # volitelné
```

Příjemce určuje formát podle obsahu, nikoli přípony: ZIP s manifestem = v2+, JSON s `format:fitko-plan,version:1` = v1. V2 nesmí být vydávána za soubor kompatibilní se současnou aplikací.

## 3. Manifest
Autoritativní strojová definice: `fitko-v2.schema.json` (JSON Schema Draft 2020-12). Přiložený `example.fitko` je syntetický testovací balíček, nikoli doporučený trénink. `format` je `fitko-package`, `version` je SemVer (2.0.0), `packageId` je stabilní UUID, `revision` kladné celé číslo; změna obsahu zvyšuje revizi. `locale` je BCP 47, například cs-CZ. `requiredFeatures` deklaruje nezbytné schopnosti přehrávače; `optionalFeatures` nepovinné. `plan`, `exercises`, `assets` jsou povinné. `extensions` je objekt jmenných prostorů (např. `cz.fitko.reaction`). Vlastní ID uvnitř balíčku jsou krátké ASCII identifikátory, jedinečné v rámci své kolekce; odkazy jsou přes ID, nikoli názvy či indexy. Import vytváří nové lokální ID a zachovává původní packageId/revision pro provenienci; přepsání existujícího plánu pouze po výslovném potvrzení.

### 3.1 Plán a varianty
`plan`: id, name, sport (otevřený slug, např. table-tennis, running, climbing, swimming, strength), category (otevřený slug), scheduleMode (regular/one-off), iconAssetId, description, goals, equipment, safetyNotes, variants. Volitelné `author` (pseudonym), `license`, `tags`, `recommendedFrequency` (informativní, nikdy automaticky nevytváří termíny). Každá varianta má vlastní id, name, description, blocks a volitelný odhad délky v sekundách. Jedna varianta = přímé otevření, více = výběr. Varianty sdílejí definice cviků a média, ale mají vlastní pořadí a dávkování. `regular` znamená návrh opakovaného použití, nikoli konkrétní kalendář. Kategorie řídí vzhled, nikoli způsob měření.

### 3.2 Cviky
`exercises[]`: id, name, instruction, equipment (ID vybavení z plan.equipment), technique (uspořádané položky s assetId, caption, alt), safetyNotes, volitelně `libraryId` pro mapování na katalog Fitka. Lokální definice je autoritativní i bez katalogu; nelze spoléhat pouze na `libraryId`. U cviků, kde vizuální výuka dává smysl, MUSÍ být přiložené skutečné obrázky vhodných fází, zpravidla 2–4 (výchozí poloha, pohyb, konec). U jednoduchých pokynů lze uvést prázdné technique a důvod v `mediaOmissionReason`. Každý obrázek má alternativní text a popis konkrétní fáze; nejde o pouhou dekoraci. Ikona plánu je vždy povinná.

### 3.3 Jednotný program
`blocks[]` je strom v pořadí provádění. Každý blok má `id`, `type`, `title`, `phase` (warmup/work/rest/cooldown), volitelný `exerciseId`, `instruction`. Typy v jádře:

| type | Povinné parametry | Význam |
|---|---|---|
| sets | exerciseId, sets, repsMin, repsMax | Série s evidencí opakování; volitelná zátěž, RIR, pauza |
| timed | durationSec | Časovaný úsek včetně práce a pauz |
| distance | distanceM | Úsek na vzdálenost, ruční potvrzení nebo budoucí senzor |
| manual | instruction | Technický či kvalitativní úkol potvrzený uživatelem |
| repeat | repeatCount, blocks | Opakovaná sekvence (okruh, intervaly, supersérie) |

Společné volitelné cíle: `intensity` s RPE 0–10, RIR 0–10, tepem v bpm, výkonem W, tempem s/km; `load` s hodnotou a jednotkou (kg-total, kg-per-hand, kg-assistance, kg-landmine-plates, bodyweight, unmeasured). Kilogramy u asistence znamenají pomoc, nikoli odpor. `restSec` je pauza mezi sériemi, ne po poslední sérii. `durationSec` znamená délku v sekundách; vzdálenost v metrech. `repsMin` ≤ `repsMax`; nulová zátěž je platná, chybějící hodnota znamená neznámou/nepředepsanou. `repeat` má nejvýše 5 úrovní zanoření a po rozvinutí nejvýše 2000 úseků. Pauzy jsou explicitní bloky nebo restSec, bez dvojího počítání. Bloky stejné varianty mají unikátní ID i v podstromech. Pro odhad délky se sčítají časované úseky a pauzy, série/vzdálenost bez odhadu nelze vydávat za přesnou délku. `estimatedDurationSec` je pouze odhad.

### 3.4 Hodnocení a rozšíření
`feedback[]` může definovat číselné škály (např. RPE, napětí úchopu), boolean či text, včetně label, min/max a jednotky. Výsledky se ukládají jen lokálně do záznamu provedení, ne do sdíleného balíčku. Standardní RPE 0–10 je dostupné pro všechny tréninky. `extensions` může popsat např. náhodné hlasové povely, plavecká tempa, trasy či senzory. Nový typ bloku vyžaduje nový identifikátor ve `requiredFeatures` a dohodnutou verzi rozšíření; nikdy nesmí obsahovat skript. Neznámý povinný typ se nesmí tiše přeskočit. Neznámý volitelný prvek lze ignorovat při běhu, ale při reexportu zachovat. V2.0 schéma přijímá pouze jádrové typy; budoucí rozšíření vyžaduje rozšířené schéma a interpret. Neznámý major odmítnout nebo otevřít pouze jako informaci bez spuštění; minor podporovat jen pokud jsou všechny povinné schopnosti známé. Patch nesmí měnit význam existujících polí.

## 4. Média a integrita
`assets[]`: id, path, mime, bytes, sha256 (hex 64 znaků), role (icon/technique/other), alt, volitelně width/height, credit/license. Každý odkaz musí existovat a každý deklarovaný soubor musí být v ZIP; SHA-256 se počítá z nekomprimovaných bajtů souboru, velikost musí souhlasit. Každý asset má jedno ID, cesta unikátní, stejný soubor lze opakovaně odkazovat. Povolené formáty PNG, JPEG, WebP, MP4 (H.264 doporučené), WebM; GIF volitelně. Ikony čtvercové 256–512 px, transparentní pozadí vhodné; technika obvykle 640–1280 px, statické reálné fotografie nebo věcná instruktážní kresba, žádné povinné 3D animace. Video volitelné, nikdy jediný nezbytný návod. Používat vlastní nebo licenčně oprávněná média, uvést původ. Nepřijímat SVG/HTML/JS ani externí odkazy jako náhradu média. Manifest může obsahovat textové instrukce jako obyčejný text, nikdy interpretovaný HTML.

## 5. Bezpečný import a limity
Navržené limity v2: ZIP max 50 MiB, rozbalený součet 100 MiB, manifest 1 MiB, max 500 souborů, obrázek max 8 MiB a 4096×4096 px, video max 30 MiB, 100 cviků, 30 variant. Kontrolovat limity před alokací a během rozbalování, skutečný typ podle signatury, rozměry před dekódováním, hash a velikost. Zakázat absolutní cesty, `..`, zpětná lomítka, symlinky, duplicitní a case-fold kolidující cesty, neohlášené soubory a ZIP bomb. Hash potvrzuje integritu, nikoli důvěryhodnost autora. Validovat schéma a sémantické vazby, žádné dynamické vyhodnocování, nezapisovat nic do aktivních dat před úspěšnou kontrolou a souhlasem. Import a uložení médií atomicky (např. IndexedDB), rollback při chybě/kvótě; export a záloha musí zahrnovat i média, sdílená úložiště deduplikovat podle hashe. Obsah uchovat lokálně offline, žádné automatické uploady.

## 6. Společný životní cyklus přehrávače
Výběr varianty → vytvoření neměnného snímku plánu a médií → přehled → start → průběžný záznam / pauza / pokračování / přeskočení → souhrn a hodnocení → uložení, nebo zrušení bez uložení s potvrzením. Uživatel může upravovat budoucí úseky v aktivním snímku, nikoli původní plán či již potvrzené údaje. Doporučení podle zdravotního stavu pouze varuje, neblokuje ruční zahájení podporovaného plánu; neznámá povinná schopnost je technická překážka, ne zdravotní zákaz. Při novém typu bloku se přidá interpretace úseku, nikoliv nový systém správy/sdílení. Historie uchová snapshot a identitu původní revize. Záloha aplikace a balíček plánu jsou různé formáty.

## 7. Migrace v1 → v2
Strength: `workout.exercises` → definice cviků a bloky sets; textové reps bezpečně zachovat v instruction, převést na číselný rozsah pouze pokud jednoznačný, jinak manual a výzva k revizi. `slot A/B` pouze doporučení pravidelnosti, nepřenášet vazbu na osobní kalendář. Timed: `steps` → timed bloky se stejnou délkou, pořadím a fází; zachovat round jako informativní údaj nebo zrekonstruovat repeat pouze při identické sekvenci. `kind` není omezením sportu. `group` → skupina variant po výslovném výběru, neslučovat podle názvu automaticky. V1 neobsahuje média: doplnit z oprávněného lokálního katalogu, jinak označit jako neúplný a neexportovat jako plně vybavený v2. V1 nadále číst; v2 exportovat až po implementaci validátoru a multimédií. Staré záznamy a rozpracované tréninky nemigrovat destruktivně.

## 8. Kontrolní seznam pro budoucí generování AI
1. Definuj cíl, sport, vybavení, vhodné dávkování, bezpečnost a varianty.
2. Vytvoř jednoznačné definice cviků a bloky; nevyžaduj existující katalog.
3. Vytvoř či opatři legální ikonu a věcně správné vizuální návody. Nevymýšlej existující soubory ani odkazy; pokud média chybí, označ návrh za neúplný.
4. Zapiš manifest, skutečné soubory médií, hash a velikosti; validuj schéma, odkazy, rozsahy a ZIP limity.
5. Ověř čitelnost offline, varianty, přehled, možnost zrušení, import jako kopii a round-trip bez ztráty dat.
6. Uveď verzi formátu a skutečnou kompatibilitu cílové aplikace. Nepřikládej osobní deník, zdravotní údaje ani tajné údaje.

## 9. Implementační akceptace
Import/export všech základních typů, směs typů v jedné variantě, více variant, vlastní cvik s médiem, neznámá povinná funkce, poškozený hash, zip traversal, limit rozbalení, duplicitní ID, chybějící asset, offline otevření po restartu, zrušení bez historie, úprava snapshotu, zachování staré zálohy, opakovaný import bez přepsání a reexport s médii. Povinné testy na Chromium i WebKit; zvlášť fyzický Android a iOS pro sdílení souborů. Tato specifikace není důkazem splnění těchto testů.
