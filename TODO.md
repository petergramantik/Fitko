# Fitko – stav vývoje

## 29. 11. 2026

- Výchozí stav: `main` na `a333e99`. Sestavené CSS a JavaScript měly stejné kontrolní součty jako soubory na GitHub Pages. Výchozí stav prošel 12 testy.
- PR #12: úvodní stav `248742c` byl slučitelný a prošel CI i místním sestavením. Revize našla oddělený zápis historie a smazání draftu, volbu náhradního plánu při chybějícím ID, migraci logů podle živého plánu a nedostupnou cestu k předimportní kopii.
- Úpravy: rozpracovaný trénink a historie se ukládají společně pod stávajícím klíčem. Draft má svůj plán a datum. Historie uchovává snapshot; u starších záznamů je odvozený plán označen. Nastavení umožňuje stažení a obnovu stavu před posledním importem nebo resetem. Čtení poškozeného úložiště nepřepisuje původní obsah.
- Ověření: čisté `npm ci`, 18 jednotkových testů, produkční build, Chromium na 360 a 1440 px. Syntetická data pokryla reload, druhou kartu, selhání zápisu při dokončení, následné uložení, neplatný import a obnovení původního stavu.

## Priorita další práce

1. PWA. Precache musí zahrnout hashované soubory sestavení. Ověřit instalaci, první offline reload, aktualizaci otevřených karet a obnovu po návratu sítě.
2. Rozhraní. Pět navigačních položek bez posuvu. Přístupné formuláře, náhrada generických animací textem, postupné rozdělení App.tsx.
3. Trénink. Stabilní ID katalogu, přehled a režim jednoho cviku, potvrzování sérií, jednotky zátěže, alternativy, editace plánů, časovač, RIR.
4. Kalendář a doporučení. Jedna projekce výskytů, úprava výskytu a série, skutečná zátěž, check-in a konzervativní vysvětlitelná pravidla.
5. Progres a výživa. Oddělit historické jednotky, grafy, období, zdroje a chybějící hodnoty. Export mimo zařízení a případná synchronizace Google Drive vyžadují samostatný návrh přístupu.
6. Ilustrace. Ověřit varianty u tlaků s jednoručkami, hamstring glide, rotátorů a RDL. Přidávat jednotlivé anatomické karty po kontrole úchopu, poloh, vybavení a drah.

Na testy používat syntetická data. Soukromé exporty uložit mimo repozitář.

## PWA a navigace

- PR #12 sloučen do `ca98e13`. GitHub Pages deploy prošel. Produkční HTML odkazovalo na JavaScript sestavený z této změny.
- PWA cachuje úplnou sadu souborů sestavení a odkládá aktivaci aktualizace do zavření starých karet. Přidané PNG ikony byly odvozeny ze stávající ikony Fitko.
- Navigace Dnes / Trénink / Kalendář / Progres / Více má pět viditelných položek. Sekce Více odkazuje na nastavení, zdraví, výživu a knihovnu. Generické animace byly odstraněny.
- Chromium ověřilo rozvržení na 320, 360 a 1440 px, navigaci, instalovatelnost v běžném profilu, offline reload s draftem a výměnu service workeru při otevřené kartě. Automatická kontrola axe A/AA prošla v hlavních sekcích.
- Safari, iOS instalace a manuální prověření čtečky obrazovky jsou otevřené.

## Tréninkový režim

- Jeden cvik na obrazovce, přehled, potvrzování sérií, jednotky zátěže, RIR, pauza, přeskočení a úprava počtu sérií. Draft i aktivní cvik a pauza přežijí reload. Editor plánu nemění probíhající ani uložený trénink.
- Stabilní ID variant v katalogu a zpětné mapování názvů starších A/B. U nejasných položek nabídne aplikace explicitní výběr. Názvy a cíle původních plánů zůstávají dostupné.
- Technické texty k bench pressu a RDL byly revidovány podle [NSCA](https://www.nsca.com/contentassets/116c55d64e1343d2b264e05aaf158a91/basics_of_strength_and_conditioning_manual.pdf) a [ACE](https://www.acefitness.org/continuing-education/certified/may-2025/8865/the-ace-do-it-better-series-the-romanian-deadlift/). U zhoršující se bolesti ramene vychází formulace z [NHS](https://www.nhs.uk/symptoms/shoulder-pain/). U katalogu zatím chybí schválené anatomické soubory.
- Chromium ověřilo variantu Roller / kolena, desetinnou asistenci, RIR 0, offline reload s časovačem, editaci plánu a snapshot skutečného cviku. Kontrola axe WCAG A/AA na mobilním tréninku bez nálezů.

## Kalendář a denní doporučení

- Jednotná projekce výskytů pro dashboard i kalendář. Jednotlivý výskyt má datum, stav a vlastní plán i skutečné údaje. Série lze měnit a časově ukončit. Původní actualDates zůstávají čitelné jako absolvované výskyty s neznámou skutečnou délkou.
- Uložení tréninku může odkazovat na konkrétní výskyt v kalendáři. Projekce zobrazí propojené posilování jednou a oddělí plán od skutečnosti. Ukazatel zátěže = skutečné minuty × zaznamenané RPE; nulové RPE je platné. [Foster a kol.](https://pubmed.ncbi.nlm.nih.gov/11708692/)
- Denní check-in eviduje spánek, únavu, bolest a nemoc. Doporučení reaguje také na nedávné posilování, vysokou skutečnou zátěž a plánovaný zápas či ponor. Hodnoty 6 hodin spánku, únava 4/5 a RPE 7/10 jsou konzervativní aplikační pravidla. Pořadí výchozích plánů A/B je organizační volba. [ACSM](https://pubmed.ncbi.nlm.nih.gov/41843416/)
- Pro silový trénink kolem ponorů app používá doporučení DAN a vykládá kalendářní dny konzervativně. Přesný odstup vyžaduje čas ponoru. [DAN](https://dan.org/health-medicine/health-resources/diseases-conditions/juggling-physical-exercise-and-diving/)
- Ověření: 26 testů včetně přechodu letního času, přesunu výskytu přes okraj období, duplicity silového tréninku a různých vstupů doporučení. Chromium prošlo editací série, zrušením a přesunem výskytu, zhoršenou bolestí, propojením tréninku a výpočtem zátěže. Axe A/AA bez nálezů v kalendáři.
