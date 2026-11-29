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
