# Dashboard V3.1.1 — funkční mapa skupin

- Dnes → `nativeChoices` → jedna doporučená varianta na skupinu, silové plány nadále v dosavadní rotaci.
- Lokální plány → volitelné `app_fitko_variant_group` (`id`, `label`, `minutes`, `area`: upper/lower/general), nastavitelné v editoru. Stejná kategorie a ID tvoří skupinu. Pro již importované plány bez metadat se použije společný základ názvu a koncový údaj délky; plány se nepřepisují. Explicitní ID má přednost. Pro přechod na explicitní ID nastav stejné ID u všech variant.
- Denní stav, historie, kalendář → doporučení kratší/plné varianty; při nemoci a relevantním zdravotním omezení se automatické doporučení skupiny vynechá. Neúplný stav preferuje kratší variantu. Lokální zátěž se odhaduje jen z dostupných údajů, bez domýšlení měření.
- Rozbalená karta → změna varianty, aktualizace náhledu cviků a skutečné spuštění zvoleného plánu; doporučení se uchovává pouze v lokálním snapshotu absolvovaného tréninku (`app_fitko_daily_recommendation`).
- Dokončení jedné varianty potlačí doporučení ostatních variant skupiny pro daný den. Explicitní kalendářové záznamy se nemění. Oblíbené a ruční spuštění z knihovny zůstávají dostupné.
- Záloha → zachovává OpenSet dokumenty a snapshoty bez změny schématu IndexedDB. Distribuce neobsahuje soukromé plány.
- Budoucí vazby: samostatná evidence lokální svalové únavy; přesnější zátěžové profily a skupiny v kalendáři. Prahy doporučení jsou konzervativní aplikační heuristika, nikoli klinický model.
