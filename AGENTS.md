# Fitko – závazná pravidla práce

Platí pro celý repozitář a všechny agenty. S uživatelem komunikuj česky.

## Začátek a pokračování práce

- Na začátku relace přečti [stav práce](docs/SESSION-HANDOFF.md) a [TODO](TODO.md). Ověř aktuální větev, poslední commity a neuložené změny. Při nesouladu vycházej z aktuálního zadání a skutečného stavu repozitáře.
- Před změnou předlož návrh a počkej na schválení uživatelem. Zapracuj jeho úpravy. V rámci schváleného rozsahu pokračuj samostatně.
- Samostatné **P** nebo **p** znamená pokračovat v aktuálním úkolu nebo schválit poslední předložený návrh v jeho uvedeném rozsahu. Schválení přípravy návrhu ještě nezahrnuje realizaci navržených změn.
- Samostatné **IMP** nebo **imp** znamená nasadit schválené změny do produkce. Samotné P nasazení nepovoluje. Při nasazení dodrž kontroly vydání a ověř výsledek.

## Rozdělení práce

- Hlavní agent odpovídá za plánování, rozdělení úkolů, rozhodování, integraci a konečnou kontrolu.
- Úkoly, které spolehlivě zvládne slabší model, deleguj na dostupné agenty s přiměřeně méně náročným modelem. Zadej jasný rozsah, soubory a podmínky dokončení. Nezávislé části můžeš zadat paralelně.
- Hlavní agent zkontroluje skutečné změny a ověří je odpovídajícími testy. Pokud vhodný model není dostupný, dokončí práci sám.

## Limity a předání práce

- Sleduj dostupné údaje o zbývající kapacitě a varování prostředí. Rozlišuj limit účtu, kontext relace a technické limity nástrojů. Pokud čerpání účtu není viditelné, neodhaduj procenta ani čas obnovení.
- U delších úkolů ulož plán a stav už na začátku, poté po každém uceleném kroku a před další náročnou etapou. Nečekej na varování. Při signálu blížícího se limitu dej přednost uložení práce před zahájením dalšího kroku.
- Zajisti uložení výsledků delegovaných úkolů. Dokončené změny průběžně ukládej do místních commitů na pracovní větvi. Rozpracované změny zachovej a přesně označ. Cizí změny do commitů nezahrnuj.
- Aktualizuj [stav práce](docs/SESSION-HANDOFF.md). Uveď cíl, rozsah schválení, větev, poslední relevantní commit, hotové a rozpracované části včetně souborů, výsledky kontrol, překážky a přesný další krok. Rozliš, co lze provést hned a co ještě čeká na souhlas. Neuváděj citlivá data.
- Ověř uložení přes `git status` a `git log`. Při přerušení sděl uživateli, kde je práce uložená a odkud navázat. V nové relaci neopakuj hotovou práci ani nevyžaduj již udělené schválení.
