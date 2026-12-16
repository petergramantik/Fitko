# Předání relace

## Stav

Na větvi `work` je hotové schválené UX Tréninku. Po V3.5 (`0c90d3d`) a původním návrhu (`4782b4d`) následovaly změny v `ed710e4`, `0c8736a` a `7d30810`. Výsledek je v `9d74b93`. Uživatel schválil nasazení přes **IMP**. Výchozí produkce je `1239e2e` (V3.3.2). Vydání spojuje lokalizaci V3.4, Plus V3.5 a Trénink. Při navázání ověřit stav workflow „Deploy Fitko to GitHub Pages“ a shodu [release.json](https://petergramantik.github.io/Fitko/release.json) s vydávaným commitem na `main`.

- V `src/features/training` a `src/style.css` je jeden řádek pro hledání, oblíbené a rozbalení filtrů. Vytvoření plánu a import jsou až po rozbalení. Pod variantami jsou ruční start a případně AUTO. Rozpis je pouze ke čtení.
- Ruční zápis je po startu před obsahem Plus. Editor má samostatné vyhledávání pro každý cvik, kontrolu polí a ochranu rozepsaného JSON. AUTO odlišuje připravený a pozastavený trénink, souhrn a zrušení bez uložení.
- [Popis a měření](architecture/training-ux.md) a [PDF ze skutečné aplikace](architecture/training-ux-result.pdf) zachycují výsledek po připomínkách. První PDF s návrhem slouží pouze jako historický podklad.

## Kontroly

Prošlo sestavení, 26 souborů jednotkových testů, audit distribuce a audit zdrojových závislostí. Vite upozorňuje na hlavní balík větší než 500 kB. V Chromiu a WebKitu prošla celá sada 70 testů. Po úpravě CSS pro zvětšené písmo a rozšíření `e2e/data-safety.spec.ts` prošlo 12 cílených kontrol včetně nového scénáře ochrany JSON. Ověřeno rozložení na šířkách 320, 360 a 390 px a AUTO na 640 × 360 px. Instalace, systémová klávesnice a VoiceOver na fyzickém iPhonu zbývají pro celkovou kontrolu.

## Další krok

V Tréninku není rozpracovaná žádná změna. Podle [TODO](../TODO.md) následuje při dalším **P** příprava návrhu UX Kalendáře podle vzoru Dnes. Před realizací vyčkat na schválení návrhu. V3.6 a nový obsah Plus zůstávají odložené. Platí pravidla v [AGENTS.md](../AGENTS.md).

## Schválené pořadí

1. Trénink
2. Kalendář
3. Progres
4. Více
5. Knihovna cviků
6. Zdraví, výživa, vybavení a trenér
7. Nastavení a zálohy
8. Celková kontrola
