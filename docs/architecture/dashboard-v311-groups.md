# Dashboard V3.1.1 — funkční mapa skupin

- Dnes → `nativeChoices` → jedna doporučená varianta na skupinu, silové plány nadále v dosavadní rotaci.
- Lokální plány → volitelné `app_fitko_variant_group` (`id`, `label`, `minutes`, `area`: upper/lower/general), nastavitelné v editoru. Stejná kategorie a ID tvoří skupinu. Pro již importované plány bez metadat se použije společný základ názvu a koncový údaj délky; plány se nepřepisují. Explicitní ID má přednost. Pro přechod na explicitní ID nastav stejné ID u všech variant.
- Denní stav, historie, kalendář → doporučení kratší/plné varianty; při nemoci a relevantním zdravotním omezení se automatické doporučení skupiny vynechá. Neúplný stav preferuje kratší variantu. Lokální zátěž se odhaduje jen z dostupných údajů, bez domýšlení měření.
- Rozbalená karta → změna varianty, aktualizace náhledu cviků a skutečné spuštění zvoleného plánu; doporučení se uchovává pouze v lokálním snapshotu absolvovaného tréninku (`app_fitko_daily_recommendation`).
- Dokončení jedné varianty potlačí doporučení ostatních variant skupiny pro daný den. Explicitní kalendářové záznamy se nemění. Oblíbené a ruční spuštění z knihovny zůstávají dostupné.
- Záloha → zachovává OpenSet dokumenty a snapshoty bez změny schématu IndexedDB. Distribuce neobsahuje soukromé plány.
- Budoucí vazby: samostatná evidence lokální svalové únavy; přesnější zátěžové profily a skupiny v kalendáři. Prahy doporučení jsou konzervativní aplikační heuristika, nikoli klinický model.

## Oprava V3.1.1 – obě cesty dashboardu

- Lokalizované názvy bez klíče `cs` nebo `en` se čtou stejně jako zobrazený název; neplatná starší metadata dovolují odvození z názvu.
- Dnes seskupuje také varianty navázané na kalendář. Při výběru se předá reference skutečně zvolené aktivity. Jedna explicitně naplánovaná varianta se nemění; při více variantách se doporučí jedna. Dokončení potlačí doporučení ostatních členů skupiny pro daný den, ale nemění kalendářové záznamy.

## V3.1.2 — detaily Dnes

- Já → datum posledního skutečného tělesného měření (libovolná evidovaná metrika, bez budoucích dat). Vodorovně uprostřed spodní části dlaždice. Stáří 0–14 dní neutrální, 15–30 oranžové, nad 30 červené; bez dat neutrální.
- Dnešní trénink → každý řádek cviku je samostatné tlačítko akordeonu s `aria-expanded`. Otevřený pouze jeden řádek na kartu, výchozí stav sbalený. Přepnutí délky resetuje výběr; změna cviku obnoví jeho popis bez poznámky původního cviku.
- Text používá existující definici cviku, případně kompatibilní Fitko Plus (příprava a první fáze) a poznámku k původnímu cviku. Načítá se až při otevření, bez změny uložených dat; bez dostupného Plus zůstane základní popis. Pokud zdroj nemá český text, použije se jeho dostupný jazyk.

## V3.1.3 — úplné instrukce cviků

- Dnes → akordeon načítá kompletní dostupný základní popis, kompatibilní Fitko Plus (všechny fáze, dýchání, kontroly, chyby a nápravy, detaily, bezpečnost a další textové části) a příslušné poznámky plánu včetně sérií. Návod se nezkracuje, média se v tomto textovém náhledu nezobrazují.
- Duplicity mezi základním popisem, Plus a poznámkami se odstraňují konzervativním porovnáním normalizovaného textu a odvozením názvového prefixu. Delší úplný popis má přednost, odlišné bezpečnostní pokyny zůstávají. Pokyny vázané na jednotlivé série zachovávají jejich označení.
- Výhradně změna čtecího zobrazení; lokální knihovny, plány, zálohy ani historie se nepřepisují. Bez dostupných instrukcí se zobrazí informace o chybějícím popisu.

## V3.1.4 — aplikační menu variant cviků

- Dnes → ikona výměny cviku otevře vlastní nabídku pod řádkem, nikoli systémový select. Výchozí i alternativní cviky, vybavení s českými názvy známých typů a aktuální výběr. Pouze jedna nabídka na kartu; volba ji uzavře, náhled techniky zůstává nezávislý a okamžitě aktualizovaný.
- Výběr je pouze pro aktuální trénink; omezení a kontrola dostupného vybavení beze změny. Bez migrace dat.
