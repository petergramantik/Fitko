# Předání relace

## Stav

Poslední funkční změnou na větvi `work` je V3.5 v commitu `0c90d3d`. V minulé relaci prošlo sestavení `npm run build`, všech 26 souborů jednotkových testů a celkem 64 testů v Chromiu a WebKitu. Změna nebyla nasazena. Zbývá ověřit instalaci na fyzickém zařízení s iOS a ovládání přes VoiceOver.

Uživatel po připomínkách schválil realizaci Tréninku včetně nového plánu, časovače, AUTO a ručního zápisu. Oproti původním ukázkám je nahoře jediný řádek s textovým vyhledáváním, hvězdičkou oblíbených a šipkou s počtem aktivních pokročilých filtrů. Pokročilé volby a nový trénink s importem jen po rozbalení. Kompaktní rozpis je pouze ke čtení. Pod variantami a nad cviky je Zahájit trénink a případně AUTO. Zápis výkonu patří až do spuštěného tréninku před celý automaticky zobrazený Plus.

## Rozpracováno

Výchozí stav `work` v commitu `4782b4d`. První uložení změn agentů je v `ed710e4`. Dokončena integrace v `src/features/training`, `src/style.css` a `e2e/data-safety.spec.ts`. Po upozornění na limit agentů převzal dokončení hlavní agent. Ověřeno mobilní rozložení 320, 360, 390 a 640 px. Sestavení a 12 cílených kontrol v Chromiu a WebKitu prošlo. Běží celá regresní sada včetně dalšího testu ručního zápisu v AUTO, jednotkové testy a audity. Zkontrolovat výsledky, doplnit [TODO](../TODO.md), srovnání obrazovek a [dokumentaci](architecture/training-ux.md). Nenasazovat bez IMP. Kalendář vyžaduje samostatný návrh. V3.6 zůstává odložena.

## Schválené pořadí

1. Trénink
2. Kalendář
3. Progres
4. Více
5. Knihovna cviků
6. Zdraví, výživa, vybavení a trenér
7. Nastavení a zálohy
8. Celková kontrola
