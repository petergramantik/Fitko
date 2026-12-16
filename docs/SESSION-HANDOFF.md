# Předání relace

## Stav

Poslední funkční změnou na větvi `work` je V3.5 v commitu `0c90d3d`. V minulé relaci prošlo sestavení `npm run build`, všech 26 souborů jednotkových testů a celkem 64 testů v Chromiu a WebKitu. Změna nebyla nasazena. Zbývá ověřit instalaci na fyzickém zařízení s iOS a ovládání přes VoiceOver.

Uživatel po připomínkách schválil realizaci Tréninku včetně nového plánu, časovače, AUTO a ručního zápisu. Oproti původním ukázkám je nahoře jediný řádek s textovým vyhledáváním, hvězdičkou oblíbených a šipkou s počtem aktivních pokročilých filtrů. Pokročilé volby a nový trénink s importem jen po rozbalení. Kompaktní rozpis je pouze ke čtení. Pod variantami a nad cviky je Zahájit trénink a případně AUTO. Zápis výkonu patří až do spuštěného tréninku před celý automaticky zobrazený Plus.

## Rozpracováno

Výchozí stav `work` v commitu `4782b4d`. Práce probíhá v `src/features/training`, `src/style.css` a `e2e/data-safety.spec.ts`. První verze katalogu, ručního zápisu, AUTO, editoru a aktualizací původních testů je uložena. Agentům došel limit po zápisu souborů. Hlavní agent po dalším P převzal kontrolu a dokončení. TypeScript prošel, chybí styly katalogu a vizuální i funkční ověření. Před dokončením zkontrolovat změny, doplnit scénáře pro schválené chování, ověřit mobilní rozložení, spustit sestavení, jednotkové a prohlížečové testy, aktualizovat [TODO](../TODO.md) a [dokumentaci](architecture/training-ux.md). Nenasazovat bez IMP. Kalendář vyžaduje samostatný návrh. V3.6 zůstává odložena.

## Schválené pořadí

1. Trénink
2. Kalendář
3. Progres
4. Více
5. Knihovna cviků
6. Zdraví, výživa, vybavení a trenér
7. Nastavení a zálohy
8. Celková kontrola
