# Codex Cloud – předání překladu V3.4

## Cíl a výchozí stav
Repozitář `petergramantik/Fitko`, výchozí větev `feature/v34-localization`.
Výchozí překlady jsou v commitu `ac56c06c982605bb0b5ddc3bbb7cd2b043f10bcc`; další commit obsahuje toto zadání a kontrolní nástroje. **Pracuj z vývojové větve, nikoli main.**
Před zahájením přečti `docs/architecture/localization-v34.md`, `public/spec/catalog-base.json`, všechny existující JSONy v `build/localization/cs/`, nativní schéma `public/spec/openset/1.2/exercise-library.schema.json` a plán `docs/localization/work-plan.json`.
Přelož zbývajících 612 cviků Free Exercise DB. Výchozí stav: 50/50 OpenSet, 275/887 FEDB, 45 vlastních českých definic podle dosavadního sestavení katalogu. Cílový součet: 937/937 převzatých + 45 vlastních = 982/982 lokalizovaných názvů, s překladem všech existujících popisů. Tento úkol je výhradně překlad a jeho kontrola; není to nasazení ani integrace do runtime.

## Závazný překladatelský standard
- Individuálně přelož skutečný anglický název, kompletní popis a všechny existující aliasy každého cviku. Nepřidávej aliasy tam, kde je zdroj nemá. Žádné generické šablony, zkrácené souhrny, pouhé slovníkové nahrazování ani prázdné zástupné texty.
- Odborná přesnost a srozumitelnost i pro úplného začátečníka. Ryze odborné, latinské a medicínské názvosloví vyjádři nejprve laicky, užitečný odborný ekvivalent uveď při prvním použití v závorce (např. svaly zadní strany stehen (hamstringy), stažení lopatek k sobě (retrakce), ohýbání paže v lokti (flexe)).
- Přirozená čeština, jednotná terminologie, přímé instrukce ve druhé osobě jednotného čísla. Zachovej pořadí a obsah všech fází, počty opakování, doby výdrže, dýchání, směr a rozsah pohybu, bezpečnostní upozornění a varianty.
- Imperiální jednotky převeď na přiměřeně zaokrouhlené metrické a zachovej původní hodnoty v závorce. Zachovej význam; neodvozuj nové údaje ani technické instrukce.
- Původní zdroj může obsahovat rozpory, překlepy, rizikové nebo zastaralé rady. Nesprávný termín či sporné tvrzení nepředkládej jako ověřený fakt. Jasně označ původní doporučení nebo rozpor v překladu a zaznamenej důvod pod přesným ID v příslušném review souboru. Zjevné překlepy oprav pouze s evidencí. U nejednoznačných nebo rizikových pokynů nehádej bezpečné provedení; označ nutnost odborné revize. Překlad není zdravotní doporučení ani doložená lidská odborná recenze.
- Dosavadní překlady jsou vzor struktury a stylu. Nepřepisuj je bez doloženého důvodu; případné nalezené nedostatky zaznamenej pro následnou revizi. Dodrž licenci a původ dat. Nepřebírej nový text ani multimédia z internetu.

## Ověřená výjimka: pět chybějících zdrojových popisů
Následující cviky mají již v originálu `description.en: ""`:
- `fedb_iron_cross`
- `fedb_one_arm_kettlebell_swings`
- `fedb_push_press`
- `fedb_side_bridge`
- `fedb_side_jackknife`
U těchto pěti přelož název, zachovej `source.description: ""` i české `description: ""`, eviduj chybějící zdrojový návod v review. Nevymýšlej popis. Nejde o nedokončený překlad existujícího textu. Nový návod lze připravit až v samostatné odborné etapě Plus Technique; při integraci nesmí být prázdný popis vydáván za hotový návod. Cílem je 612 zbývajících názvů a 607 skutečných popisů, tedy celkem 937 názvů a 932 dostupných popisů převzatých položek.

## Rozdělení práce
`docs/localization/work-plan.json` obsahuje 325 již přeložených ID a 12 nepřekrývajících se skupin po 51 chybějících ID. Každá skupina má předem přidělený vlastní soubor `build/localization/cs/fedb-011.json` až `fedb-022.json` a samostatný soubor `docs/localization/reviews/Gxx.md`.
Pokud prostředí podporuje paralelní agenty, předej každému tento dokument a konkrétní skupiny. Jinak zpracuj skupiny postupně v téže úloze. Agenti smějí upravovat pouze své přidělené soubory; společnou dokumentaci aktualizuje koordinátor. Nepředpokládej dostupnost agentů, nepřidávej nové služby ani placená API. Každý soubor lze průběžně doplnit o hotové položky; neukládej placeholdery za nedokončené. Před zahájením skupiny zkontroluj existující záznamy, aby se práce neopakovala.

## Formát dat
Dodrž přesně stávající strukturu JSON: hlavička `locale:"cs"`, `sourceLibrary:"fitko-catalog"`, `sourceVersion:"0.1.0"`, objekt `entries` klíčovaný stabilními ID. U každé položky `source.name` a `source.description` obsahují nezměněné původní anglické řetězce (případně `source.aliases`, pokud existují). Vedle `source` ulož české `name`, `description` a případné `aliases`. Zachovej původní hodnoty v katalogu, taxonomické identifikátory a licence. Žádná změna původního anglického textu ani uživatelských dat. Používej UTF-8.
V každém review souboru zaznamenej zpracovaná ID, nalezené rozpory a případné nevyřešené odborné otázky; pokud žádné nebyly nalezeny, uveď tuto skutečnost. Zkontroluj každý přeložený popis proti originálu větu po větě a ověř terminologii. Rozdílný počet vět sám o sobě není chyba.

## Kontrola a pokračování
```sh
node scripts/check-localization.mjs
node scripts/check-localization.mjs --json
node scripts/check-localization.mjs --complete
```
První příkaz ověřuje i rozpracovaný stav, druhý vypíše přesná chybějící ID ve strojově čitelné podobě, třetí musí skončit nenulovým kódem, dokud není kompletních všech 937 převzatých cviků. Kontrola ověřuje ID, duplicity (i opakované JSON klíče), zdrojovou shodu názvu, popisu a aliasů, neprázdnost českých polí s výjimkou pěti doložených chybějících popisů a příslušnost ke skupině. **Neověřuje významovou správnost, medicínskou bezpečnost ani kvalitu jazyka**; to vyžaduje samostatnou kontrolu proti originálu a případnou odbornou revizi. Upozornění na shodný překlad s originálem zkontroluj ručně (např. legitimní mezinárodní název).
Koordinátor po každé dokončené skupině aktualizuje počet v `docs/architecture/localization-v34.md` podle výstupu skriptu, přidá odkazy na review soubory a průběžně ukládá změny do vlastní pracovní větve/commitů podle možností prostředí. Nevyžaduj další potvrzení. Pokud narazíš na časový nebo kontextový limit, ulož kompletní dosavadní překlady a přesný výstup s chybějícími ID; následující úloha musí pokračovat z těchto změn, nikoli z main.

## Podmínky ukončení
1. Všechny skupiny dokončeny, `node scripts/check-localization.mjs --complete` prochází s 50/50 OpenSet a 887/887 FEDB, 932/932 dostupnými popisy; žádné duplicity, žádné chybějící překlady dostupných textů ani změny zdrojového obsahu.
2. Provedena významová kontrola a sjednocení terminologie; nejasnosti přiznány a zdokumentovány, bez nepravdivého tvrzení o lidské odborné recenzi.
3. Aktualizována architektura a evidence stavu. Souhrn uvádí skutečný počet přeložených položek, výsledek kontrol, zbývající rizika, pět chybějících zdrojových popisů a případně nedokončená ID. Počet 45 vlastních českých definic a celkových 982 je nutné ověřit při následné integraci sestaveného katalogu; kontrolní skript pracuje s 937 převzatými definicemi.
4. Výstup předlož jako změny k revizi. **Nemerguj do main, nenasazuj, nespouštěj produkční workflow.** Neupravuj runtime, migrace, fingerprinty, Plus balíčky, starší tréninky ani zálohy. Tyto etapy budou řešeny následně.
