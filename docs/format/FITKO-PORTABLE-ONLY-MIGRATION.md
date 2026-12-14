# Přechod na jediný formát tréninkových plánů

Cíl: čerstvá instalace bez tréninkových plánů, osobní plány výhradně v IndexedDB zařízení, sdílení aplikace bez osobních dat; samostatný export jednotlivého plánu jako .fitko. Knihovna cviků je obecný katalog.

## Bezpečný dvoufázový přechod
1. Převod pouze již existujících instalací. Zdroj zahrnuje explicitní uživatelské plány, archivované plány, efektivní implicitní časované plány a reset varianty, kalendářové odkazy, historii a případný aktivní trénink. Čistá instalace nesmí volat převod ani dostat výchozí plány.
2. Vyrobit a znovu validovat všechny balíčky. Skupiny se stejnou kategorií, režimem a archivním stavem spojit do variant. Nezaměnit Footwork za BH. Zdrojové ID zachovat v mapě na nové lokální ID a variantu. Dávka IndexedDB a žurnál se zapisují společně, bez přepisování již existujících importů.
3. Převést rozpracované tréninky bez ztráty rozepsaných sérií, časovače, hodnocení a kalendářové identity. Historické záznamy zachovat včetně snapshotů a původních jednotek. Při konfliktu rozpracovaných tréninků neprovádět destruktivní změnu.
4. Teprve po potvrzení integrity a shody zdroje zapsat nový formát místních dat, přesměrovat vazby kalendáře, odstranit aktivní zdrojové plány a potvrdit migrační checkpoint. Přerušení mezi úložišti nesmí vést k duplicitám ani k tichému smazání.
5. Přepnout všechny uživatelské plochy na přenosné plány: Dnes, Trénink, editor, kalendář, trenér, historie, nastavení, záloha. Odstranit ruční převod, starší JSON import plánu, legacy launchery, starší editory a osobní setup odkazy. Starší historické snapshoty nejsou aktivní plány.
6. Po potvrzeném převodu existujícího zařízení odstranit z distribuovaného kódu i migrační seed implicitních osobních plánů. Samotný migrační release musí být schopen rekonstruovat implicitní plány, které předchozí verze dosud neukládala.

## Stav této revize
Implementováno: příprava skupin/variant, rozlišení footwork, vazby původních ID na nové varianty, kontrola integrity ZIP, archivní metadata v lokálním úložišti a úplné záloze, transakční dávkový zápis a žurnál, nedestruktivní přesměrování kalendáře. Zatím nezapojeno do automatického startu. Nečistit ani neměnit produkční data před dokončením kroků 3–5 a E2E validací. Nová instalace stále používá předchozí produkční chování; není cílovým stavem.

## Druhá revize
Přidán převod snímku aktivního silového/časovaného tréninku do PortableRun. U silového jsou potvrzené série přiřazeny k rozvinutým krokům včetně jednotek; první nedokončená série zachovává rozepsané hodnoty, pozdější potvrzené kroky se při pokračování přeskočí. Kompletní původní průběh včetně RIR a dalších údajů zůstává soukromým záznamem běhu, nikoli součástí sdíleného balíčku. U časovaného tréninku se zachovává pozice a pozastavený zbývající čas; starší souhrn intervalů nedovoluje odvodit individuální výsledky, proto se nevymýšlejí. Přidán atomický zápis aktivního běhu v téže IDB transakci a kontrola hashů zdrojového draftu. Převod zatím není spuštěn automaticky. Zbývá plná integrace, obsluha více rozepsaných sérií v novém přehrávači, úplné zálohy/recovery a regresní testy celého přechodu.
