# FITKO Visual Standard 1.0.0
Normativní pravidla pro všechny sporty. Technická věrnost má přednost před estetickou jednotností. Generování AI není odborné ověření. Před publikací použij FITKO-IMAGE-QA.md a FITKO-IMAGE-PROMPT.md.

## Identita
Realistická anatomická grafitová kresba, jednolité pozadí #F7F5F0, přirozené proporce dospělého sportovce, neutrální výraz, jednoduché antracitové sportovní oblečení, bez log a dekorací. V rámci sekvence stejná postava, proporce, oděv, obuv, vybavení, pracovní strana, měřítko a kamera. Anatomický nákres může mít neutrální figurínu. Žádné 3D animace jako náhrada instruktážních snímků.
- Grafitová anatomie #777777; hlavní svaly #71964B; pomocné svaly #C8A457; chyby #C74444; směr pohybu #3679B8. Barvu vždy doplnit textovou legendou nebo symbolem.
- Svalové zvýraznění je kvalitativní anatomický přehled, nikoli měření EMG, síly nebo rizika. U mobility rozlišit protahovanou tkáň od aktivně pracujícího svalu. U technických úloh nezvýrazňovat svaly bez důvodu. Hluboké svaly ukázat samostatným výřezem či schématem, nikoli překreslením povrchového svalu. Role svalů mohou záviset na fázi a variantě.

## Moduly
A – správné provedení: zpravidla 2–4 samostatné snímky v logickém pořadí, více pro složitý pohyb. Výchozí nastavení, rozhodující fáze, konec či návrat dle techniky. Izometrie může mít jedinou polohu a detail. V každém snímku viditelné relevantní klouby, úchop, opory a pomůcky. Šipky jen tam, kde zpřesňují význam.
B – chyby: typicky 2–3 nejdůležitější dvojice správně/chybně, každá izoluje jednu chybu, stejná kamera a stejná fáze. Chybná verze explicitně označena slovem Chyba a křížkem v aplikaci; správná symbolem a slovem Správně. Nesmí se zaměnit s fází správného provedení. Ke každé chybě konkrétní oprava, žádná nepodložená univerzální pravidla.
C – svalová mapa: samostatný pohled zepředu/zezadu nebo relevantní detail, hlavní a pomocné svaly/stabilizátory s českými a případně latinskými názvy. Nezabarvovat klouby nebo šlachy jako sval. V hlavních fázích jen střídmé zvýraznění.
D – kritické detaily: úchop, zápěstí, loket, chodidlo, nastavení náčiní, opora, kontakt s míčem apod. Podle sportu také pohled shora pro pohyb nohou, let míče nebo prostorové postavení. Kamera podle didaktické potřeby; doplňkový úhel označit.

## Soubory a integrace
WebP 1200×1200 pro fázi/mapu, 1600×900 pro široké polohy, 1000×1000 pro detail; jiný poměr je možný, pokud jinak zanikne zásadní informace. Ikona PNG 512×512, transparentní pozadí, jednoduchá silueta sportu čitelná na 48 px. Popisky, šipky a značky přednostně jako samostatná data nebo kontrolovaná grafická vrstva. Každý snímek vlastní soubor s rozměry, MIME, SHA-256, popiskem, alt textem, licencí a původem. Offline. Nepřidávat neplatná pole do manifestu 2.0.0.
Navržené rozšíření cz.fitko.visual (dosud nepodporované UI): metadata v kořenovém extensions, version=1.0.0, exerciseId, module=phase/error/muscles/detail, assetId, order, view, side, caption, pairId a correctness pro dvojice chyb; muscleRoles, sourceReferences a QA záznam s hashem obrázku. Chybové obrázky NESMÍ být v běžném technique seznamu, dokud UI neumí jednoznačně zobrazit označení chyby; používat textové opravy nebo nepovinné rozšíření. Neznámá metadata nepovažovat za ověřenou správnost. Změnu schématu a vykreslení schválit a otestovat samostatně.

## Odborná konzultace (nezávazné upozornění)
V rozšíření cz.fitko.visual lze u položky uvést expertConsultationRecommended: true (boolean). Aplikace zobrazí u dotčeného cviku jednou upozornění „Správnost provedení tohoto cviku je vhodné konzultovat s odborníkem.“ Bez modálního potvrzení, bez blokování importu, grafiky nebo spuštění. Výchozí hodnota není tvrzením o odborném schválení. Zjevné technické vady nadále podléhají opravě.
