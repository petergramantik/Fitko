# Předání relace

## Stav

Poslední funkční změnou na větvi `work` je V3.5 v commitu `0c90d3d`. V minulé relaci prošlo sestavení `npm run build`, všech 26 souborů jednotkových testů a celkem 64 testů v Chromiu a WebKitu. Změna nebyla nasazena. Zbývá ověřit instalaci na fyzickém zařízení s iOS a ovládání přes VoiceOver.

Pravidla spolupráce jsou v [AGENTS.md](../AGENTS.md). Uživatel schválil aktualizaci [TODO.md](../TODO.md) a přípravu návrhu UX karty Trénink. Změny rozhraní zatím neschválil.

## Další směr

Nejdřív doladit UX dalších karet podle karty Dnes. Rozšíření obsahu ve V3.6 a přidávání funkcí se odkládají.

Na větvi `work` je v commitu `2eeb311` aktualizované TODO a [návrh UX Tréninku](architecture/training-ux.md). Navazující dokumentace obsahuje [čtyři ukázky v PDF](architecture/training-ux.pdf). Současná aplikace byla změřena v Chromiu na šířkách 320, 360 a 390 px se zkušebními daty. Návrhy jsou statické. Proběhla vizuální kontrola PDF a kontrola odkazů. Aplikace se nezměnila.

Čeká se na schválení návrhu uživatelem. Samostatné **P** schvaluje realizaci návrhu karty Trénink. Začni katalogem a ručním zápisem, poté uprav editor a AUTO. Případné připomínky uživatele mají přednost. Zachovej automatické zobrazení Plus, chování Dnes, předpisy a historii. Proveď kontroly podle závěru návrhu. Před změnami Kalendáře připrav samostatný návrh. K nasazení je potřeba **IMP**.

## Schválené pořadí

1. Trénink
2. Kalendář
3. Progres
4. Více
5. Knihovna cviků
6. Zdraví, výživa, vybavení a trenér
7. Nastavení a zálohy
8. Celková kontrola
