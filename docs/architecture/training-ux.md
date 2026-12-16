# Trénink · ovládání na telefonu

Schválené změny jsou hotové na pracovní větvi `work`. [Pět obrazovek v PDF](training-ux-result.pdf) ukazuje skutečnou aplikaci s testovacími daty. Na první straně jsou pokročilé filtry a výběr varianty. Další čtyři strany srovnávají původní a výsledné rozhraní při šířce 360 px.

[Původní návrh](training-ux.pdf) zachycuje stav před připomínkami. Po jejich zapracování jsou vyhledávání a oblíbené na jednom řádku, zatímco nový plán a import se objeví až po rozbalení.

## Výsledky měření

V Chromiu se stejnými třemi zkušebními plány jsme změřili vzdálenost od začátku stránky k hornímu okraji prvku v CSS pixelech. První číslo je původní stav ve V3.5 a druhé výsledek po úpravě. Jde o konkrétní scénáře v češtině.

| Prvek | 320 × 568 | 360 × 800 | 390 × 844 |
| --- | ---: | ---: | ---: |
| První karta v seznamu | 291 → 163 | 291 → 163 | 291 → 163 |
| První karta při otevřených filtrech | 975 → 709 | 744 → 703 | 732 → 703 |
| Spuštění na druhé kartě, šest cviků | 1 122 → 420 | 1 122 → 420 | 1 082 → 402 |
| Stejné tlačítko po otevření prvního cviku s Plus | 3 272 → 420 | 3 280 → 420 | 3 246 → 402 |
| Zápis opakování při ručním cvičení | 3 387 → 317 | 3 273 → 317 | 3 182 → 317 |
| Potvrdit sérii u téhož cviku | 3 654 → 415 | 3 540 → 415 | 3 449 → 415 |

U bench pressu se dvěma sériemi po osmi opakováních a zátěží 20 kg jsou obě pole i potvrzení viditelné před otevřením klávesnice. Obsah Plus začíná hned za akcemi série. U delších názvů nebo poznámek se výška mění. Rozbalený panel filtrů na krátkém displeji vyžaduje posun.

## 1. Katalog, filtry a rozpis

- Vyhledávání, hvězdička pro oblíbené a šipka jsou na jediném řádku. Číslo u šipky udává počet aktivních skrytých filtrů. Nezapočítává text, oblíbené ani řazení.
- Šipka otevře podsekci s volbami sportu, AUTO a typu tréninku, dalšími filtry, řazením, doporučením pro dnešek a akcemi **Nový trénink** a **Importovat**. V prázdném katalogu je nápověda, jak je najít. Při nulovém výsledku lze filtry zrušit i bez otevření podsekce.
- Klepnutí na název nebo šipku karty ukáže varianty, spouštěcí tlačítka a kompaktní rozpis. Hvězdička a přidání na Dnes zůstávají dostupné jedním klepnutím.
- **Zahájit trénink** a u podporovaných variant **AUTO** jsou vedle sebe nad cviky. Rozpis je pouze ke čtení. Klepnutí na cvik zobrazí jeho popis a dostupný Plus. Zápis série a zátěže je k dispozici až ve spuštěném tréninku.
- Nabídka se třemi tečkami obsahuje úpravu vybrané varianty v JSON, sdílení a odstranění s potvrzením. Sdílet lze i celou skupinu. Pokud chybí knihovna cviků, je spuštění nedostupné. Import zachovává náhled před potvrzením, kontrolu vybavení i duplicit.

## 2. Ruční trénink

- Nahoře je název plánu, postup, aktuální série, název cviku a dostupné ikony Plus. U kruhového tréninku se zobrazuje i kolo. Poznámky k sérii jsou před potvrzením.
- Předepsaný cíl je oddělený od skutečného výkonu. **Opakování** a **Zátěž (kg)** začínají prázdné. U zátěže se podle předpisu rozlišuje hmotnost na jednu činku a celkem.
- **Hodnocení série** sdružuje volitelné RPE, RIR a potvrzení stabilní techniky. Po sbalení zůstávají zadané hodnoty včetně nuly v souhrnu.
- Časovač podle stavu nabízí spuštění, pozastavení nebo pokračování. U cviku na obě strany měří čas na jednu stranu. **Vyplnit naměřený čas** doplní pole. Série se uloží až tlačítkem **Potvrdit sérii**. Přeskočená série nepřidá výkon.
- Základní popis, technika, dostupné ilustrace a zdroje se zobrazují automaticky pod zápisem. Při další sérii se pohled vrací k zápisu. Pravidla AMRAP, EMOM a FOR_TIME zůstávají stejná.

## 3. Editor a import

- Pokud je k dispozici více knihoven, lze před vytvořením plánu zvolit knihovnu. Nový plán začíná názvem a prvním rozbaleným cvikem. Každý cvik má vlastní vyhledávací dotaz.
- Sbalený cvik ukazuje název a předpis. Po rozbalení jsou vedle sebe počet sérií a typ, minimum a maximum, zátěž a pauza. Změna typu, která přepíše cíle, vyžaduje potvrzení.
- Za cviky jsou **Přidat cvik**, kategorizace a skupina variant. **Uložit trénink** a **Zrušit** zůstávají při posunu nad spodní navigací. Při chybě se otevře první neplatný cvik a zaměří se chybné pole.
- U uloženého plánu je dostupné **Upravit v JSON**. U nového je JSON v pokročilých možnostech. Formulář a ručně změněný JSON mají samostatné rozpracované verze. Uloží se právě otevřená verze. Nahrazení upraveného JSON nově vygenerovaným dokumentem vyžaduje potvrzení. Editor nepřevádí libovolný OpenSet JSON zpět do formuláře.

## 4. AUTO

- Vedle kruhového časovače je vidět postup, zbývající čas časovaných částí a příští cvik. Před prvním spuštěním se zobrazuje **Připraveno** a **Spustit**. Po přerušení se stav změní na **Pozastaveno** a **Pokračovat**.
- **Znovu** a **Přeskočit** jsou po stranách hlavního ovladače. Před potvrzením aplikace vysvětlí, že skutečný čas zůstane zaznamenán. Při nedostatku výšky se zmenší mezery a průměr kruhu. Delší obsah lze posunout.
- **Technika cviku** pozastaví čas a zobrazí dostupný obsah Plus. Po zavření návodu, návratu z nastavení nebo z pozadí pokračuje trénink až na pokyn uživatele.
- **Přejít k souhrnu** ukáže dosavadní výkon. Teprve potvrzení uložení zapíše historii. Samostatná červená volba **Zrušit bez uložení** vyžaduje potvrzení.

## Rozsah kontroly

Regresní scénáře pokrývají ruční zápis, dostupnost Plus, časovač, změnu variant, přidání na Dnes, vytvoření plánu, návrat k chybnému poli, import, práci offline a zrušení tréninku bez uložení. Ověření probíhá v Chromiu a WebKitu. AUTO na 640 × 360 px zobrazuje čas vlevo a ovládání vpravo.

Při další kontrole v Chromiu na šířce 320 px bylo písmo zvětšeno na 125 % a výška okna zmenšena na 360 px pro simulaci omezeného prostoru při psaní. Skutečná softwarová klávesnice, instalace a VoiceOver na fyzickém iPhonu zbývají k ověření.

### Podklady

- [Dnes](../../src/features/today/Dashboard.tsx), [katalog](../../src/features/training/TrainingCatalog.tsx) a [pravidla pro varianty a dialogy](training-v33.md)
- [Ruční trénink a import](../../src/features/training/OpenSetPlans.tsx), [editor](../../src/features/training/OpenSetEditor.tsx) a [přehrávač AUTO](../../src/features/training/AutoPlayer.tsx)
- [Plus V3.5](plus-v35.md), [chování při rušení tréninku](daily-training-v321.md) a [regresní scénáře](../../e2e/data-safety.spec.ts)
