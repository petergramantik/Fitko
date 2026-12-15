# V3.3 – katalog tréninků, sdílení a jednotné aplikační dialogy

## Mapa funkcí

- Trénink: společný katalog OpenSet předpisů v IndexedDB; pravidelné/jednorázové; varianty z workoutGroup; sbalené karty, hvězdička a ikona Přidat na Dnes na kartě, aktuální varianta, rozbalení cviků a Plus, ruční start, AUTO, editace, sdílení, odstranění.
- Filtry: oblíbené, AUTO, sport na jedné řádce; náročnost, délka, zaměření, partie/svaly, vybavení, vyhledávání a orientační vhodnost na dnes pod pokročilými filtry. Řazení podle názvu, posledního provedení, četnosti, délky, náročnosti. Nastavení filtrů je lokální preference, nikoli součást předpisu ani historie.
- Klasifikace: workoutCatalog.ts odvozuje z OpenSet, variant, skutečně dostupné knihovny, cílových svalů a historie; neznámou délku nenahrazuje odhadem při filtrování. Ručně upřesnitelná metadata app_fitko_catalog (effort, minutes, focus, areas), sport a typ v editoru; skutečná RPE zůstává samostatná.
- Dnes: existující addDaily/dailySelection, stejný identifikátor předpisu, ruční volba varianty a stávající ochrana před duplicitou. Oblíbené čte stejnou databázi, varianty jsou seskupené.
- Sdílení: workoutShare.ts, .fitko.json, obálka fitko-workouts verze 1. Vybraná varianta nebo celá skupina; přenáší předpis a omezenou knihovnu použitých cviků včetně návazných deklarovaných variant. Knihovna má vlastní deterministickou identitu podle obsahu, není nutné přepisovat existující knihovnu. Standardní OpenSet import zůstává dostupný. Import sdíleného souboru kontroluje formát, předpis, knihovnu, identické předpisy s ekvivalentními použitými cviky a nabídne náhled s upozorněním na nepotvrzené vybavení. Žádné exporty osobních dat, rozpracovaných ani dokončených výsledků, kalendáře, měření, zdraví nebo interního doporučení. Zadané plánovací poznámky a předepsané zátěže jsou součástí sdíleného tréninku. Samostatné soukromé Plus balíčky nejsou automaticky přiloženy; kompatibilní vestavěný Plus je dostupný podle otisku cviku.
- Přímé sdílení souboru: pouze pokud Web Share API a canShare(files) podporuje zařízení, až po explicitním klepnutí. Alternativou je stažení souboru a ruční odeslání; kopírování textu a ruční kopie jako fallback. Žádný server ani automatické odesílání.
- Aplikační UI: AppDialogProvider, AppModal, AppSelect, AppSelectField, AppDateField, AppTimeField. Potvrzovací akce asynchronní, výchozí bezpečná volba Zpět, záměrné destruktivní potvrzení. Escape a Android Back zavírají lokální zobrazení před navigací. HTML validace je zachycena v aplikaci. Nativní alert/confirm/prompt, nativní select a date/time picker jsou zakázané; vynucuje tests/app-ui-policy.test.js. Výjimky: systémový výběr/stažení souborů, systémová nabídka sdílení, oprávnění a OS klávesnice.
- Data: žádná migrace osobních plánů do distribuce, žádná duplicita databáze; kompatibilita V3.2.1, AUTO, lokální zálohy a ochrana odložené progrese zachovány. Filtrované vhodnosti, náročnost a vybavení jsou orientační, nejsou potvrzením zdravotní způsobilosti.

## Ověření

Jednotkové testy klasifikace, sdílení a statického UI pravidla, regresní testy Chromium/WebKit: staré scénáře s novými dialogy, filtry v jedné řádce, skupiny, oblíbené, přidání na Dnes, export/import a duplicity, Back v dialogu. Produkční nasazení až po úspěšné validaci.

## V3.3.1 – mobilní rozložení odebraných tréninků

Karta Dnes: záhlaví Odebrané tréninky sjednocené s Oblíbenými (ikona, název, počet, šipka). Řádky používají grid s pružným názvem a tlačítkem Obnovit s vlastní automatickou šířkou a minimální výškou 44 px; globální 100% šířka sekundárního tlačítka se zde neuplatní. Funkce obnovy, datum a uložená data beze změny. Regrese kontroluje šířku, zalamování, dotykovou plochu a nepřetékání při 320, 360 a 412 px v Chromium i WebKit.

## V3.3.2 – naplánované aktivity a AUTO rozložení

Naplánovaná aktivita bez OpenSet předpisu má modrý (#60A5FA) rámeček, nadpis, ikonu a akci. OpenSet trénink zůstává zelený. AUTO používá dynamickou výšku viewportu, bezpečné okraje, nesmršťující se prvky a kompaktní společný řádek ukončení/zrušení; při nedostatku výšky lze obsah posunout, žádné překrývání. Modal techniky a nastavení je ukotven k viewportu. Akce a jejich datová sémantika beze změny. Testy: skutečné barvy a geometrie/klikatelnost AUTO na 320×568, 360×640, 412×700 a 640×360. Další schválené bloky (V3.4 lokalizace, V3.5 nezávislé Plus moduly, V3.6 obsah) nejsou součástí tohoto vydání.
